import { createHash } from "node:crypto";
import { WorkspaceError, createWorkspaceTransactions } from "./workspaceService.js";

const fail = (code, status = 400) => { throw new WorkspaceError(code, status); };
const id = value => typeof value === "string" && /^[a-zA-Z0-9_-]{1,128}$/.test(value);
const row = snapshot => snapshot.exists ? { ...snapshot.data(), id: snapshot.id } : null;
function fields(body, allowed) {
  if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).some(k => !allowed.includes(k))) fail("VALIDATION_ERROR");
}
function content(value, required) {
  if (typeof value !== "string" || value.length > 4000 || required && !value.trim()) fail("VALIDATION_ERROR");
  return value.trim();
}
function revision(message, expected) {
  if (!Number.isSafeInteger(expected) || expected !== message.revision) fail("REVISION_CONFLICT", 409);
}

// Human-to-human messaging only. Uses the same authority/receipt transaction
// implementation as group tasks. No AI client, prompts or conversations access.
export function createGroupChatService({ db, timestamp }) {
  const { actor, authority, write } = createWorkspaceTransactions({ db, timestamp });
  const channel = wid => db.doc(`workspaces/${wid}/channels/general`);
  const messageRef = (wid, mid) => {
    if (!id(mid)) fail("RESOURCE_NOT_FOUND", 404);
    return db.doc(`workspaces/${wid}/channels/general/messages/${mid}`);
  };
  const readRef = (wid, uid) => db.doc(`workspaces/${wid}/channels/general/readStates/${uid}`);
  async function currentMessage(tx, wid, mid) {
    const m = row(await tx.get(messageRef(wid, mid)));
    if (!m || m.workspaceId !== wid || m.channelId !== "general") fail("RESOURCE_NOT_FOUND", 404);
    if (!Number.isSafeInteger(m.sequence) || m.sequence < 1) fail("MESSAGE_UNAVAILABLE", 503);
    return m;
  }
  async function channelData(tx, wid) {
    const c = row(await tx.get(channel(wid)));
    if (c && (c.workspaceId !== wid || c.type !== "general" || c.state !== "active")) fail("CHANNEL_UNAVAILABLE", 409);
    return c;
  }
  return {
    async open(user, wid) {
      const uid = actor(user);
      return db.runTransaction(async tx => {
        const a = await authority(tx, wid, uid), c = await channelData(tx, wid);
        const state = row(await tx.get(readRef(wid, uid)));
        return { workspace: { id: wid, name: a.workspace.name, state: a.workspace.state }, membership: { generation: a.membership.generation, role: a.role },
          channel: c, readState: state?.generation === a.membership.generation ? state : null };
      });
    },
    async send(user, wid, body) {
      fields(body, ["operationId", "content", "replyTo", "taskId"]);
      const text = content(body.content ?? "", !body.taskId);
      if (body.replyTo != null && !id(body.replyTo) || body.taskId != null && !id(body.taskId)) fail("VALIDATION_ERROR");
      const mid = createHash("sha256").update(`${actor(user)}:${body.operationId}`).digest("hex");
      return write(user, wid, "sendGroupMessage", body, async ({ tx, uid, a, receipt, save }) => {
        const c = await channelData(tx, wid);
        if (receipt) { await currentMessage(tx, wid, receipt.result.id); return receipt.result; }
        if (body.replyTo) await currentMessage(tx, wid, body.replyTo);
        if (body.taskId) {
          const task = row(await tx.get(db.doc(`workspaces/${wid}/tasks/${body.taskId}`)));
          if (!task || task.workspaceId !== wid) fail("RESOURCE_NOT_FOUND", 404);
        }
        const sequence = (c?.lastSequence || 0) + 1;
        if (!Number.isSafeInteger(sequence)) fail("CHANNEL_UNAVAILABLE", 409);
        tx.set(messageRef(wid, mid), { workspaceId: wid, channelId: "general", senderId: uid,
          senderName: String(a.membership.displayName || "Thành viên").slice(0, 100), type: body.taskId ? "task_reference" : "text",
          content: text, taskId: body.taskId || null, replyTo: body.replyTo || null, clientRequestId: body.operationId,
          sequence, revision: 1, createdAt: timestamp(), updatedAt: timestamp(), editedAt: null, deletedAt: null });
        tx.set(channel(wid), { ...(c ? {} : { workspaceId: wid, name: "Chung", type: "general", state: "active", createdBy: uid, createdAt: timestamp(), schemaVersion: 1 }), lastSequence: sequence, updatedAt: timestamp() }, { merge: true });
        return save({ id: mid, sequence, revision: 1 });
      });
    },
    async edit(user, wid, mid, body) {
      fields(body, ["operationId", "expectedRevision", "content"]);
      if (typeof body.content !== "string") fail("VALIDATION_ERROR");
      return write(user, wid, `editGroupMessage:${mid}`, body, async ({ tx, uid, receipt, save }) => {
        await channelData(tx, wid);
        const m = await currentMessage(tx, wid, mid);
        if (m.senderId !== uid) fail("FORBIDDEN", 403);
        if (receipt) return receipt.result;
        if (m.deletedAt) fail("MESSAGE_DELETED", 409);
        revision(m, body.expectedRevision);
        const next = content(body.content, m.type === "text");
        if (next === m.content) return save({ id: mid, revision: m.revision });
        tx.update(messageRef(wid, mid), { content: next, revision: m.revision + 1, editedAt: timestamp(), updatedAt: timestamp() });
        return save({ id: mid, revision: m.revision + 1 });
      });
    },
    async remove(user, wid, mid, body) {
      fields(body, ["operationId", "expectedRevision"]);
      return write(user, wid, `deleteGroupMessage:${mid}`, body, async ({ tx, uid, receipt, save }) => {
        await channelData(tx, wid);
        const m = await currentMessage(tx, wid, mid);
        if (m.senderId !== uid) fail("FORBIDDEN", 403);
        if (receipt) return receipt.result;
        revision(m, body.expectedRevision);
        if (m.deletedAt) return save({ id: mid, revision: m.revision });
        // Explicit user policy: retain deleted contents indefinitely in a private
        // backend-only vault. No member/Owner retrieval or restore endpoint.
        tx.set(db.doc(`workspaces/${wid}/chatRetention/${mid}`), { workspaceId: wid, channelId: "general", senderId: uid,
          content: m.content, replyTo: m.replyTo, taskId: m.taskId, revision: m.revision, retainedAt: timestamp(), retention: "indefinite" });
        tx.update(messageRef(wid, mid), { content: "", replyTo: null, taskId: null, type: "text", deletedAt: timestamp(), updatedAt: timestamp(), revision: m.revision + 1 });
        return save({ id: mid, revision: m.revision + 1 });
      });
    },
    async markRead(user, wid, body) {
      fields(body, ["operationId", "messageId"]);
      return write(user, wid, "readGroupChannel", body, async ({ tx, uid, a, receipt, save }) => {
        await channelData(tx, wid);
        const m = await currentMessage(tx, wid, body.messageId), previous = row(await tx.get(readRef(wid, uid)));
        if (receipt) return receipt.result;
        const previousSequence = previous?.generation === a.membership.generation ? previous.lastReadSequence : 0;
        if (!Number.isSafeInteger(previousSequence)) fail("READ_STATE_UNAVAILABLE", 409);
        if (m.sequence > previousSequence) tx.set(readRef(wid, uid), { userId: uid, generation: a.membership.generation,
          lastReadSequence: m.sequence, lastReadMessageId: m.id, lastReadAt: timestamp() });
        return save({ lastReadSequence: Math.max(previousSequence, m.sequence) });
      });
    },
  };
}
