import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { collection, collectionGroup, doc, getDoc, getDocs, limit, onSnapshot, orderBy, query, setDoc, updateDoc, where } from "firebase/firestore";
import { createWorkspaceService } from "../server/utils/workspaceService.js";
import { createGroupChatService } from "../server/utils/groupChatService.js";

const host = process.env.FIRESTORE_EMULATOR_HOST;
if (!/^(localhost|127\.0\.0\.1):\d+$/.test(host || "")) { console.log("BLOCKED: explicit loopback emulator required"); process.exit(2); }
const projectId = "demo-tamcam-phase13d-policy", app = initializeApp({ projectId }, randomUUID()), db = getFirestore(app);
const [hostname, port] = host.split(":");
const env = await initializeTestEnvironment({ projectId, firestore: { host: hostname, port: Number(port), rules: await fs.readFile("firestore.rules", "utf8") } });
const users = Object.fromEntries(["A", "B", "C"].map(uid => [uid, { uid, email: `${uid}@example.test`, email_verified: true, name: uid }]));
const deps = { db, timestamp: () => FieldValue.serverTimestamp(), lookupUser: async uid => ({ ...users[uid], emailVerified: true, displayName: uid }) };
const ws = createWorkspaceService(deps), chat = createGroupChatService(deps), op = () => randomUUID();
const claims = [], checks = [];
const base = wid => `workspaces/${wid}/channels/general`;
const message = async (wid, id) => (await db.doc(`${base(wid)}/messages/${id}`).get()).data();
async function rejects(fn, codes) { await assert.rejects(fn, e => codes.includes(e.code)); }
async function check(name, fn) { await fn(); checks.push(name); console.log(`PASS ${name}`); }
async function join(wid, uid) { const i = await ws.invite(users.A, wid, { operationId: op(), email: users[uid].email }); await ws.accept(users[uid], wid, i.id, { operationId: op(), token: i.token }); }
function observe(q) {
  const state = { snapshots: [], error: null };
  const stop = onSnapshot(q, { includeMetadataChanges: true }, snap => { if (!snap.metadata.fromCache) state.snapshots.push(snap.docs.map(d => ({ ...d.data(), id: d.id }))); }, error => { state.error = error.code; });
  claims.push(stop); return state;
}
async function until(fn) { const start = Date.now(); while (!fn()) { if (Date.now() - start > 10000) throw new Error("Listener condition timed out"); await new Promise(resolve => setTimeout(resolve, 20)); } }
let ga, gb, first, fromB, tid, observer;
try {
  await env.clearFirestore(); ga = await ws.create(users.A, { operationId: op(), name: "Synthetic GA" }); gb = await ws.create(users.C, { operationId: op(), name: "Synthetic GB" });
  await join(ga.id, "B");
  await check("Empty channel read does not fabricate business data or create documents", async () => {
    assert.equal((await chat.open(users.A, ga.id)).channel, null);
    assert.equal((await db.collection(`${base(ga.id)}/messages`).get()).size, 0);
  });
  await check("Active member real-time listener receives server-confirmed send once", async () => {
    const client = env.authenticatedContext("B").firestore();
    observer = observe(query(collection(client, ...base(ga.id).split("/"), "messages"), orderBy("sequence"), limit(120)));
    const body = { operationId: op(), content: "First synthetic message" };
    const result = await Promise.all([chat.send(users.A, ga.id, body), chat.send(users.A, ga.id, body)]);
    first = result[0]; assert.equal(first.id, result[1].id);
    await until(() => observer.snapshots.at(-1)?.length === 1);
    assert.equal(observer.snapshots.at(-1)[0].senderId, "A");
    assert.ok(observer.snapshots.at(-1)[0].createdAt.toMillis());
  });
  await check("Two concurrent senders get distinct consecutive sequence positions", async () => {
    const sent = await Promise.all([chat.send(users.A, ga.id, { operationId: op(), content: "Concurrent A" }), chat.send(users.B, ga.id, { operationId: op(), content: "Concurrent B" })]);
    fromB = sent[1]; assert.deepEqual(sent.map(m => m.sequence).sort(), [2, 3]);
    await until(() => observer.snapshots.at(-1)?.length === 3);
  });
  await check("Sender/scope/metadata injection and empty/oversize content are denied", async () => {
    for (const extra of [{ senderId: "C" }, { workspaceId: gb.id }, { channelId: "other" }, { type: "admin" }, { createdAt: "forged" }, { revision: 99 }]) await rejects(() => chat.send(users.B, ga.id, { operationId: op(), content: "forged", ...extra }), ["VALIDATION_ERROR"]);
    await rejects(() => chat.send(users.B, ga.id, { operationId: op(), content: " " }), ["VALIDATION_ERROR"]);
    await rejects(() => chat.send(users.B, ga.id, { operationId: op(), content: "x".repeat(4001) }), ["VALIDATION_ERROR"]);
  });
  await check("Anonymous/outsider/cross-workspace message access and mutation deny", async () => {
    await rejects(() => chat.open({}, ga.id), ["UNAUTHENTICATED"]);
    await rejects(() => chat.open(users.C, ga.id), ["RESOURCE_NOT_FOUND"]);
    await rejects(() => chat.send(users.C, ga.id, { operationId: op(), content: "no" }), ["RESOURCE_NOT_FOUND"]);
    await rejects(() => chat.edit(users.C, gb.id, first.id, { operationId: op(), expectedRevision: 1, content: "no" }), ["RESOURCE_NOT_FOUND"]);
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), ...base(ga.id).split("/"), "messages", first.id)));
    await assertFails(getDoc(doc(env.authenticatedContext("C").firestore(), ...base(ga.id).split("/"), "messages", first.id)));
  });
  await check("No moderator bypass: Owner cannot edit/delete another member's message", async () => {
    await rejects(() => chat.edit(users.A, ga.id, fromB.id, { operationId: op(), expectedRevision: 1, content: "no" }), ["FORBIDDEN"]);
    await rejects(() => chat.remove(users.A, ga.id, fromB.id, { operationId: op(), expectedRevision: 1 }), ["FORBIDDEN"]);
    await rejects(() => chat.edit(users.B, ga.id, first.id, { operationId: op(), expectedRevision: 1, content: "no" }), ["FORBIDDEN"]);
  });
  await check("Own concurrent edit respects revision and updates real-time readers", async () => {
    const results = await Promise.allSettled([chat.edit(users.B, ga.id, fromB.id, { operationId: op(), expectedRevision: 1, content: "Edited one" }), chat.edit(users.B, ga.id, fromB.id, { operationId: op(), expectedRevision: 1, content: "Edited two" })]);
    assert.equal(results.filter(r => r.status === "fulfilled").length, 1);
    assert.equal(results.find(r => r.status === "rejected").reason.code, "REVISION_CONFLICT");
    await until(() => observer.snapshots.at(-1)?.find(m => m.id === fromB.id)?.revision === 2);
    assert.ok((await message(ga.id, fromB.id)).editedAt.toMillis());
  });
  await check("Reply validates same-channel existing source, not copied content", async () => {
    const reply = await chat.send(users.B, ga.id, { operationId: op(), content: "A reply", replyTo: first.id });
    assert.equal((await message(ga.id, reply.id)).replyTo, first.id);
    assert.equal((await message(ga.id, reply.id)).replyContent, undefined);
    const foreign = await chat.send(users.C, gb.id, { operationId: op(), content: "Foreign" });
    await rejects(() => chat.send(users.B, ga.id, { operationId: op(), content: "no", replyTo: foreign.id }), ["RESOURCE_NOT_FOUND"]);
  });
  await check("Task share references canonical task without copies; personal/foreign refs deny", async () => {
    tid = (await ws.createTask(users.A, ga.id, { operationId: op(), title: "Shared actual task", assigneeId: "B" })).id;
    const before = (await db.collection(`workspaces/${ga.id}/tasks`).get()).size;
    const shared = await chat.send(users.B, ga.id, { operationId: op(), content: "", taskId: tid });
    assert.equal((await message(ga.id, shared.id)).taskId, tid);
    assert.equal((await db.collection(`workspaces/${ga.id}/tasks`).get()).size, before);
    const foreignTask = await ws.createTask(users.C, gb.id, { operationId: op(), title: "Foreign task" });
    await db.doc("tasks/personal-only").set({ userId: "B", title: "Personal" });
    for (const taskId of [foreignTask.id, "personal-only"]) await rejects(() => chat.send(users.B, ga.id, { operationId: op(), content: "", taskId }), ["RESOURCE_NOT_FOUND"]);
    assert.equal((await ws.getTask(users.B, ga.id, tid)).title, "Shared actual task");
  });
  await check("Delete purges public content, retains indefinitely only in private backend vault", async () => {
    const old = await message(ga.id, fromB.id), body = { operationId: op(), expectedRevision: old.revision };
    await chat.remove(users.B, ga.id, fromB.id, body); await chat.remove(users.B, ga.id, fromB.id, body);
    await until(() => Boolean(observer.snapshots.at(-1)?.find(m => m.id === fromB.id)?.deletedAt));
    const deleted = await message(ga.id, fromB.id), saved = (await db.doc(`workspaces/${ga.id}/chatRetention/${fromB.id}`).get()).data();
    assert.equal(deleted.content, ""); assert.equal(deleted.taskId, null); assert.equal(saved.content, old.content); assert.equal(saved.retention, "indefinite");
    for (const uid of ["A", "B"]) await assertFails(getDoc(doc(env.authenticatedContext(uid).firestore(), "workspaces", ga.id, "chatRetention", fromB.id)));
    await rejects(() => chat.edit(users.B, ga.id, fromB.id, { operationId: op(), expectedRevision: deleted.revision, content: "restore" }), ["MESSAGE_DELETED"]);
  });
  await check("Read cursor is private, monotonic, generation-bound and timestamped", async () => {
    const all = await db.collection(`${base(ga.id)}/messages`).orderBy("sequence").get(), last = all.docs.at(-1);
    await Promise.all([chat.markRead(users.B, ga.id, { operationId: op(), messageId: first.id }), chat.markRead(users.B, ga.id, { operationId: op(), messageId: last.id })]);
    const cursor = (await chat.open(users.B, ga.id)).readState;
    assert.equal(cursor.lastReadSequence, last.data().sequence); assert.ok(cursor.lastReadAt.toMillis());
    await assertFails(getDoc(doc(env.authenticatedContext("A").firestore(), ...base(ga.id).split("/"), "readStates", "B")));
    await rejects(() => chat.markRead(users.B, ga.id, { operationId: op(), messageId: first.id, userId: "A" }), ["VALIDATION_ERROR"]);
  });
  await check("Actual Rules deny client writes, unbounded queries and collection-group scans", async () => {
    const client = env.authenticatedContext("A").firestore();
    await assertFails(setDoc(doc(client, ...base(ga.id).split("/"), "messages", "forged"), { content: "forged", senderId: "A" }));
    await assertFails(updateDoc(doc(client, ...base(ga.id).split("/"), "messages", first.id), { content: "forged" }));
    await assertFails(getDocs(collection(client, ...base(ga.id).split("/"), "messages")));
    await assertFails(getDocs(query(collection(client, ...base(ga.id).split("/"), "messages"), limit(121))));
    await assertFails(getDocs(query(collectionGroup(client, "messages"), limit(30))));
    await assertFails(setDoc(doc(client, ...base(ga.id).split("/"), "readStates", "A"), { lastReadSequence: 999 }));
    await assertFails(getDoc(doc(client, "workspaces", ga.id, "channels", "other", "messages", first.id)));
  });
  await check("History pagination yields contiguous slots and no cross-workspace results", async () => {
    for (let i = 0; i < 36; i++) await chat.send(users.A, ga.id, { operationId: op(), content: `History ${i}` });
    const client = env.authenticatedContext("B").firestore(), latest = (await chat.open(users.B, ga.id)).channel.lastSequence;
    const newer = await getDocs(query(collection(client, ...base(ga.id).split("/"), "messages"), where("sequence", ">", latest - 30), orderBy("sequence"), limit(30)));
    const older = await getDocs(query(collection(client, ...base(ga.id).split("/"), "messages"), where("sequence", "<=", latest - 30), orderBy("sequence"), limit(120)));
    assert.equal(newer.size, 30); assert.equal(new Set([...older.docs, ...newer.docs].map(d => d.id)).size, latest);
    assert.ok([...older.docs, ...newer.docs].every(d => d.data().workspaceId === ga.id));
  });
  await check("Revoke races with send; existing listener denied; all subsequent mutations deny", async () => {
    const b = (await db.doc(`workspaces/${ga.id}/members/B`).get()).data();
    const race = await Promise.allSettled([chat.send(users.B, ga.id, { operationId: op(), content: "Race revoke" }), ws.revoke(users.A, ga.id, "B", { operationId: op(), expectedRevision: b.revision })]);
    assert.equal(race[1].status, "fulfilled");
    if (race[0].status === "fulfilled") assert.ok((await db.doc(`${base(ga.id)}/messages/${race[0].value.id}`).get()).updateTime.toMillis() <= (await db.doc(`workspaces/${ga.id}/members/B`).get()).updateTime.toMillis());
    else assert.equal(race[0].reason.code, "RESOURCE_NOT_FOUND");
    // The emulator may not re-evaluate a dependent Rules get() until the query
    // changes. The UI separately watches its own membership for immediate
    // invalidation. Trigger a real message change to verify stream authority.
    await chat.send(users.A, ga.id, { operationId: op(), content: "Post-revocation authority check" });
    await until(() => observer.error === "permission-denied");
    await rejects(() => chat.open(users.B, ga.id), ["RESOURCE_NOT_FOUND"]);
    await rejects(() => chat.send(users.B, ga.id, { operationId: op(), content: "no" }), ["RESOURCE_NOT_FOUND"]);
    await rejects(() => chat.edit(users.B, ga.id, fromB.id, { operationId: op(), expectedRevision: 3, content: "no" }), ["RESOURCE_NOT_FOUND"]);
    await rejects(() => chat.remove(users.B, ga.id, fromB.id, { operationId: op(), expectedRevision: 3 }), ["RESOURCE_NOT_FOUND"]);
  });
  await check("Rejoin and newly joined members see full history by explicit product policy", async () => {
    await join(ga.id, "B"); await join(ga.id, "C");
    assert.equal((await chat.open(users.B, ga.id)).readState, null);
    for (const uid of ["B", "C"]) await assertSucceeds(getDoc(doc(env.authenticatedContext(uid).firestore(), ...base(ga.id).split("/"), "messages", first.id)));
  });
  await check("Cross-workspace operation replay and payload mutation do not duplicate", async () => {
    const payload = { operationId: op(), content: "Bound operation" }; await chat.send(users.C, ga.id, payload);
    await rejects(() => chat.send(users.C, gb.id, payload), ["DUPLICATE_REQUEST"]);
    await rejects(() => chat.send(users.C, ga.id, { ...payload, content: "Changed" }), ["DUPLICATE_REQUEST"]);
  });
  await check("Archive competes with send; active members retain read-only history", async () => {
    const race = await Promise.allSettled([chat.send(users.B, ga.id, { operationId: op(), content: "Archive race" }), db.doc(`workspaces/${ga.id}`).update({ state: "archived", archivedAt: FieldValue.serverTimestamp() })]);
    assert.equal(race[1].status, "fulfilled");
    if (race[0].status === "fulfilled") assert.ok((await db.doc(`${base(ga.id)}/messages/${race[0].value.id}`).get()).updateTime.toMillis() <= (await db.doc(`workspaces/${ga.id}`).get()).updateTime.toMillis());
    else assert.equal(race[0].reason.code, "WORKSPACE_ARCHIVED");
    assert.equal((await chat.open(users.B, ga.id)).workspace.state, "archived");
    await rejects(() => chat.send(users.B, ga.id, { operationId: op(), content: "no" }), ["WORKSPACE_ARCHIVED"]);
    await rejects(() => chat.edit(users.A, ga.id, first.id, { operationId: op(), expectedRevision: 1, content: "no" }), ["WORKSPACE_ARCHIVED"]);
  });
  const out = `artifacts/phase13d.local/emulator-${Date.now()}`; await fs.mkdir(out, { recursive: true });
  await fs.writeFile(`${out}/report.json`, JSON.stringify({ status: "Passed", projectId, scope: "Real Firestore transactions, client Rules and live SDK listener; identity directory fixture; NOT staging", checks }, null, 2));
  console.log(`PASS ${checks.length} Group Chat integration groups; ${out}/report.json`);
} finally { claims.forEach(stop => stop()); await env.clearFirestore(); await env.cleanup(); await db.terminate(); await deleteApp(app); }
