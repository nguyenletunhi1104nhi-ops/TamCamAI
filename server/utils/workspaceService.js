import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { taskLifecycleFields } from "../../src/utils/taskState.js";

export class WorkspaceError extends Error {
  constructor(code, status = 400) { super(code); this.code = code; this.status = status; }
}
const fail = (code, status) => { throw new WorkspaceError(code, status); };
const hash = value => createHash("sha256").update(value).digest("hex");
const id = value => typeof value === "string" && /^[a-zA-Z0-9_-]{1,128}$/.test(value);
const operation = value => typeof value === "string" && /^[a-zA-Z0-9_-]{8,128}$/.test(value);
const ordered = value => Array.isArray(value) ? value.map(ordered) : value && typeof value === "object"
  ? Object.fromEntries(Object.keys(value).sort().map(key => [key, ordered(value[key])])) : value;
function only(value, keys) {
  if (!value || typeof value !== "object" || Array.isArray(value) || Object.keys(value).some(key => !keys.includes(key))) fail("VALIDATION_ERROR", 400);
}
function text(value, limit, required = false) {
  if (typeof value !== "string" || value.length > limit || (required && !value.trim())) fail("VALIDATION_ERROR", 400);
  return value.trim();
}
export function normalizeInviteEmail(value) {
  const email = text(value, 254, true); const parts = email.split("@");
  if (parts.length !== 2 || !parts[0] || !parts[1] || /\s/.test(email)) fail("VALIDATION_ERROR", 400);
  return `${parts[0]}@${parts[1].toLowerCase()}`;
}
const data = snapshot => snapshot.exists ? { ...snapshot.data(), id: snapshot.id } : null;
const safeMember = (member, workspace) => ({ uid: member.id, displayName: member.displayName || "Thành viên", state: member.state,
  role: member.id === workspace.ownerId ? "owner" : member.role, generation: member.generation, revision: member.revision });

// All writes, including receipts, go through one Firestore transaction. No network
// or email side effects inside retryable callbacks. This service never uses personal collections.
export function createWorkspaceTransactions({ db, timestamp }) {
  const workspaceRef = wid => db.doc(`workspaces/${wid}`);
  const memberRef = (wid, uid) => db.doc(`workspaces/${wid}/members/${uid}`);
  function actor(user) { if (!user?.uid || !id(user.uid)) fail("UNAUTHENTICATED", 401); return user.uid; }
  async function authority(tx, wid, uid) {
    if (!id(wid)) fail("RESOURCE_NOT_FOUND", 404);
    const workspace = data(await tx.get(workspaceRef(wid)));
    const membership = data(await tx.get(memberRef(wid, uid)));
    if (!workspace || !membership || membership.state !== "active") fail("RESOURCE_NOT_FOUND", 404);
    if (!["active", "archived"].includes(workspace.state)) fail("AUTHORITY_UNAVAILABLE", 503);
    const role = workspace.ownerId === uid ? "owner" : membership.role;
    if (!["owner", "leader", "member"].includes(role)) fail("RESOURCE_NOT_FOUND", 404);
    return { workspace, membership, role };
  }
  async function write(user, wid, kind, body, work, { create = false, allowArchived = false } = {}) {
    const uid = actor(user); if (!operation(body.operationId)) fail("VALIDATION_ERROR", 400);
    // Global actor+operation binding rejects replay of the same operation in another workspace.
    const claim = db.doc(`workspaceOperationClaims/${hash(`${uid}:${body.operationId}`)}`);
    const fingerprint = hash(JSON.stringify(ordered({ wid, kind, body })));
    return db.runTransaction(async tx => {
      const a = create ? null : await authority(tx, wid, uid);
      if (a && a.workspace.state !== "active" && !allowArchived) fail("WORKSPACE_ARCHIVED", 409);
      const receipt = data(await tx.get(claim));
      if (receipt && (receipt.fingerprint !== fingerprint || receipt.workspaceId !== wid || receipt.kind !== kind)) fail("DUPLICATE_REQUEST", 409);
      const save = result => {
        tx.set(claim, { userId: uid, workspaceId: wid, kind, fingerprint, result, createdAt: timestamp() });
        return result;
      };
      return work({ tx, uid, a, receipt, save });
    });
  }
  return { actor, authority, write };
}

export function createWorkspaceService({ db, timestamp, lookupUser, now = Date.now, token = () => randomBytes(32).toString("hex") }) {
  const workspaceRef = wid => db.doc(`workspaces/${wid}`);
  const memberRef = (wid, uid) => db.doc(`workspaces/${wid}/members/${uid}`);
  const ref = (wid, type, key) => db.doc(`workspaces/${wid}/${type}/${key}`);
  const { actor, authority, write } = createWorkspaceTransactions({ db, timestamp });
  const manage = a => { if (!["owner", "leader"].includes(a.role)) fail("FORBIDDEN", 403); };
  const revision = (resource, expected) => { if (!Number.isSafeInteger(expected) || expected !== resource.revision) fail("REVISION_CONFLICT", 409); };
  const taskRef = (wid, tid) => { if (!id(tid)) fail("RESOURCE_NOT_FOUND", 404); return ref(wid, "tasks", tid); };
  async function target(tx, wid, uid) {
    if (uid == null || uid === "") return null;
    if (!id(uid)) fail("VALIDATION_ERROR", 400);
    const m = data(await tx.get(memberRef(wid, uid)));
    if (!m || m.state !== "active" || !["leader", "member"].includes(m.role)) fail("INVALID_ASSIGNEE", 400);
    return m;
  }
  async function taskRead(tx, wid, tid) {
    const task = data(await tx.get(taskRef(wid, tid)));
    if (!task || task.workspaceId !== wid) fail("RESOURCE_NOT_FOUND", 404);
    return task;
  }
  return {
    async getTask(user, wid, tid) {
      const uid = actor(user);
      return db.runTransaction(async tx => { await authority(tx, wid, uid); return taskRead(tx, wid, tid); });
    },
    async create(user, body) {
      only(body, ["operationId", "name", "description"]); const uid = actor(user);
      const name = text(body.name, 100, true), description = text(body.description ?? "", 1000);
      const wid = hash(`${uid}:${body.operationId}`).slice(0, 32);
      const generation = randomUUID();
      return write(user, wid, "createWorkspace", body, async ({ tx, receipt, save }) => {
        if (receipt) { await authority(tx, wid, uid); return receipt.result; }
        if ((await tx.get(workspaceRef(wid))).exists) fail("DUPLICATE_REQUEST", 409);
        if ((await tx.get(db.collection(`users/${uid}/workspaceRefs`).limit(100))).size >= 100) fail("WORKSPACE_CAPACITY", 409);
        tx.set(workspaceRef(wid), { name, description, ownerId: uid, createdBy: uid, state: "active", memberCount: 1, revision: 1, schemaVersion: 1, createdAt: timestamp(), updatedAt: timestamp() });
        tx.set(memberRef(wid, uid), { role: "member", state: "active", displayName: String(user.name || user.claims?.name || "Chủ nhóm").slice(0, 100), generation, revision: 1, joinedAt: timestamp() });
        tx.set(db.doc(`users/${uid}/workspaceRefs/${wid}`), { workspaceId: wid });
        return save({ id: wid });
      }, { create: true });
    },
    async list(user) {
      const uid = actor(user);
      const refs = await db.collection(`users/${uid}/workspaceRefs`).limit(100).get();
      const result = [];
      for (const entry of refs.docs) {
        try { result.push(await db.runTransaction(async tx => { const a = await authority(tx, entry.id, uid); return { ...a.workspace, role: a.role }; })); }
        catch (error) { if (error.code !== "RESOURCE_NOT_FOUND") throw error; }
      }
      return result;
    },
    async read(user, wid, { after = "" } = {}) {
      const uid = actor(user); if (after && !id(after)) fail("VALIDATION_ERROR", 400);
      return db.runTransaction(async tx => {
        const a = await authority(tx, wid, uid);
        let tasksQuery = db.collection(`workspaces/${wid}/tasks`).where("workspaceId", "==", wid).orderBy("__name__").limit(50);
        if (after) tasksQuery = tasksQuery.startAfter(after);
        const tasks = await tx.get(tasksQuery);
        const members = await tx.get(db.collection(`workspaces/${wid}/members`).where("state", "==", "active").limit(100));
        const invitations = a.role !== "member" ? await tx.get(db.collection(`workspaces/${wid}/invitations`).where("state", "==", "pending").limit(50)) : null;
        const taskItems = tasks.docs.map(data);
        const memberItems = members.docs.map(data);
        return { workspace: { ...a.workspace, role: a.role }, membership: safeMember(a.membership, a.workspace),
          members: memberItems.map(m => safeMember(m, a.workspace)), tasks: taskItems.map(t => ({ ...t,
            needsReassignment: Boolean(t.assigneeId && !memberItems.some(m => m.id === t.assigneeId && m.state === "active" && m.generation === t.assigneeGeneration)) })),
          invitations: invitations ? invitations.docs.map(data).map(i => ({ id: i.id, state: now() >= i.expiresAtMs ? "expired" : "pending", expiresAtMs: i.expiresAtMs })) : [],
          nextCursor: taskItems.length === 50 ? taskItems.at(-1).id : null };
      });
    },
    async invite(user, wid, body) {
      only(body, ["operationId", "email"]); const email = normalizeInviteEmail(body.email), emailHash = hash(email);
      const rawToken = token(), iid = hash(`${actor(user)}:${body.operationId}`).slice(0, 32);
      const result = await write(user, wid, "inviteMember", body, async ({ tx, uid, a, receipt, save }) => {
        manage(a); if (receipt) return { ...receipt.result, replay: true };
        const epoch = data(await tx.get(ref(wid, "inviteEpochs", emailHash)));
        tx.set(ref(wid, "invitations", iid), { tokenHash: hash(rawToken), recipientHash: emailHash, epoch: epoch?.value || 0,
          invitedBy: uid, role: "member", state: "pending", expiresAtMs: now() + 48 * 60 * 60 * 1000, createdAt: timestamp(), revision: 1 });
        return save({ id: iid, workspaceId: wid });
      });
      // The raw token is never persisted in the receipt, logs, or a public member document.
      return result.replay ? result : { ...result, token: rawToken };
    },
    async accept(user, wid, iid, body) {
      only(body, ["operationId", "token"]); const uid = actor(user);
      if (!id(iid) || typeof body.token !== "string" || !/^[a-f0-9]{64}$/.test(body.token)) fail("INVITATION_INVALID", 400);
      // Firebase Auth lookup is outside the retryable DB transaction; failures close access.
      let account; try { account = await lookupUser(uid); } catch { fail("IDENTITY_UNAVAILABLE", 503); }
      if (!account || account.disabled || !account.emailVerified || (user.claims || user).email_verified !== true || !user.email || !account.email ||
          normalizeInviteEmail(account.email) !== normalizeInviteEmail(user.email)) fail("RECIPIENT_NOT_VERIFIED", 403);
      const recipientHash = hash(normalizeInviteEmail(account.email)), generation = randomUUID();
      // Accept cannot require an already-active membership; invitation is the authority to join.
      return write(user, wid, `acceptInvitation:${iid}`, body, async ({ tx, receipt, save }) => {
        if (!id(wid)) fail("INVITATION_INVALID", 400);
        const workspace = data(await tx.get(workspaceRef(wid)));
        const invitation = data(await tx.get(ref(wid, "invitations", iid)));
        if (!workspace || workspace.state !== "active" || !invitation || !/^[a-f0-9]{64}$/.test(invitation.tokenHash || "") || invitation.recipientHash !== recipientHash ||
            !timingSafeEqual(Buffer.from(invitation.tokenHash || ""), Buffer.from(hash(body.token)))) fail("INVITATION_INVALID", 400);
        const member = data(await tx.get(memberRef(wid, uid)));
        if (invitation.state === "accepted") {
          if (invitation.acceptedByUid === uid && member?.state === "active" && member.generation === invitation.acceptedGeneration)
            return { id: wid, alreadyAccepted: true };
          fail("INVITATION_INVALID", 400);
        }
        if (invitation.state !== "pending" || now() >= invitation.expiresAtMs) fail("INVITATION_INVALID", 400);
        const inviter = data(await tx.get(memberRef(wid, invitation.invitedBy)));
        const epoch = data(await tx.get(ref(wid, "inviteEpochs", recipientHash)));
        if (!inviter || inviter.state !== "active" || !(workspace.ownerId === inviter.id || inviter.role === "leader") ||
            invitation.role !== "member" || (epoch?.value || 0) !== invitation.epoch) fail("INVITATION_INVALID", 400);
        if (member?.state === "active") fail("ALREADY_MEMBER", 409);
        if (!Number.isSafeInteger(workspace.memberCount) || workspace.memberCount >= 100) fail("WORKSPACE_CAPACITY", 409);
        if ((await tx.get(db.collection(`users/${uid}/workspaceRefs`).limit(100))).size >= 100) fail("WORKSPACE_CAPACITY", 409);
        if (receipt) fail("INVITATION_INVALID", 400);
        tx.set(memberRef(wid, uid), { role: "member", state: "active", displayName: String(account.displayName || "Thành viên").slice(0, 100),
          generation, revision: (member?.revision || 0) + 1, invitedBy: invitation.invitedBy, joinedAt: timestamp() });
        tx.set(ref(wid, "memberSecrets", uid), { recipientHash });
        tx.update(workspaceRef(wid), { memberCount: workspace.memberCount + 1, revision: workspace.revision + 1, updatedAt: timestamp() });
        tx.update(ref(wid, "invitations", iid), { state: "accepted", acceptedByUid: uid, acceptedGeneration: generation, revision: invitation.revision + 1, acceptedAt: timestamp() });
        tx.set(db.doc(`users/${uid}/workspaceRefs/${wid}`), { workspaceId: wid });
        return save({ id: wid });
      }, { create: true });
    },
    async createTask(user, wid, body) {
      only(body, ["operationId", "title", "description", "deadline", "priority", "checklist", "assigneeId"]);
      const title = text(body.title, 90, true), description = text(body.description ?? "", 5000);
      const deadline = body.deadline || "", priority = body.priority || "Trung bình";
      if (deadline && (!/^\d{4}-\d{2}-\d{2}$/.test(deadline) || !Number.isFinite(new Date(deadline).getTime()) || new Date(deadline).toISOString().slice(0, 10) !== deadline)) fail("VALIDATION_ERROR", 400);
      if (!["Thấp", "Trung bình", "Cao"].includes(priority)) fail("VALIDATION_ERROR", 400);
      if (body.checklist != null && (!Array.isArray(body.checklist) || body.checklist.length > 20)) fail("VALIDATION_ERROR", 400);
      const checklist = (body.checklist || []).map((item, i) => ({ id: `k${i + 1}`, title: text(item, 160, true), completed: false }));
      const tid = hash(`${actor(user)}:${body.operationId}`).slice(0, 32);
      return write(user, wid, "createTask", body, async ({ tx, uid, a, receipt, save }) => {
        manage(a); if (receipt) return receipt.result;
        const assigned = await target(tx, wid, body.assigneeId);
        tx.set(taskRef(wid, tid), { workspaceId: wid, title, description, deadline, priority, checklist,
          assigneeId: assigned?.id || null, assigneeGeneration: assigned?.generation || null,
          status: "todo", completed: false, completedAt: null, createdBy: uid, updatedBy: uid,
          revision: 1, schemaVersion: 1, createdAt: timestamp(), updatedAt: timestamp() });
        return save({ id: tid, revision: 1 });
      });
    },
    async assign(user, wid, tid, body) {
      only(body, ["operationId", "expectedRevision", "assigneeId"]);
      return write(user, wid, `assignTask:${tid}`, body, async ({ tx, uid, a, receipt, save }) => {
        manage(a); const task = await taskRead(tx, wid, tid);
        if (receipt) return receipt.result;
        const assigned = await target(tx, wid, body.assigneeId); revision(task, body.expectedRevision);
        tx.update(taskRef(wid, tid), { assigneeId: assigned?.id || null, assigneeGeneration: assigned?.generation || null,
          revision: task.revision + 1, updatedAt: timestamp(), updatedBy: uid });
        return save({ id: tid, revision: task.revision + 1 });
      });
    },
    async progress(user, wid, tid, body) {
      only(body, ["operationId", "expectedRevision", "status", "itemId", "completed"]);
      const statusOp = Object.hasOwn(body, "status");
      if (statusOp ? (!(["todo", "in_progress", "completed"].includes(body.status)) || Object.hasOwn(body, "itemId") || Object.hasOwn(body, "completed"))
        : (!id(body.itemId) || typeof body.completed !== "boolean")) fail("VALIDATION_ERROR", 400);
      return write(user, wid, `updateProgress:${tid}`, body, async ({ tx, uid, a, receipt, save }) => {
        const task = await taskRead(tx, wid, tid);
        if (a.role === "member" && (task.assigneeId !== uid || task.assigneeGeneration !== a.membership.generation)) fail("FORBIDDEN", 403);
        if (task.status === "cancelled") fail("FORBIDDEN", 403);
        if (receipt) return receipt.result;
        revision(task, body.expectedRevision);
        let changes;
        if (statusOp) changes = { ...taskLifecycleFields(task, { status: body.status }, timestamp()) };
        else {
          if (!task.checklist?.some(item => item.id === body.itemId)) fail("VALIDATION_ERROR", 400);
          changes = { checklist: task.checklist.map(item => item.id === body.itemId ? { ...item, completed: body.completed } : item) };
        }
        const unchanged = statusOp ? task.status === body.status : task.checklist.find(item => item.id === body.itemId).completed === body.completed;
        if (!unchanged) tx.update(taskRef(wid, tid), { ...changes, revision: task.revision + 1, updatedAt: timestamp(), updatedBy: uid });
        return save({ id: tid, revision: task.revision + (unchanged ? 0 : 1) });
      });
    },
    async revoke(user, wid, targetUid, body) {
      only(body, ["operationId", "expectedRevision"]);
      if (!id(targetUid)) fail("VALIDATION_ERROR", 400);
      return write(user, wid, `revokeMember:${targetUid}`, body, async ({ tx, a, receipt, save }) => {
        if (a.role !== "owner" || targetUid === a.workspace.ownerId) fail("FORBIDDEN", 403);
        const member = data(await tx.get(memberRef(wid, targetUid)));
        if (!member) fail("RESOURCE_NOT_FOUND", 404);
        if (receipt) return receipt.result;
        revision(member, body.expectedRevision);
        if (member.state !== "active") fail("REVISION_CONFLICT", 409);
        const secret = data(await tx.get(ref(wid, "memberSecrets", targetUid)));
        const epochRef = secret?.recipientHash ? ref(wid, "inviteEpochs", secret.recipientHash) : null;
        const epoch = epochRef ? data(await tx.get(epochRef)) : null;
        tx.update(memberRef(wid, targetUid), { state: "revoked", revokedAt: timestamp(), revision: member.revision + 1 });
        if (epochRef) tx.set(epochRef, { value: (epoch?.value || 0) + 1 });
        tx.update(workspaceRef(wid), { memberCount: a.workspace.memberCount - 1, revision: a.workspace.revision + 1, updatedAt: timestamp() });
        tx.delete(db.doc(`users/${targetUid}/workspaceRefs/${wid}`));
        return save({ id: targetUid, revision: member.revision + 1 });
      }, { allowArchived: true });
    },
  };
}
