// Real local Firestore transactions + actual Rules. Identity lookup is a fixture,
// not a claim that Firebase Auth delivery/IAM or public staging has been tested.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc, collection, getDocs, collectionGroup, query, where } from "firebase/firestore";
import { createWorkspaceService } from "../server/utils/workspaceService.js";
import { hasUnsupportedWorkspaceScope } from "../server/utils/workspaceBoundary.js";
import { isWorkspaceInvitationEntry } from "../src/utils/workspacePrivacy.js";

const host = process.env.FIRESTORE_EMULATOR_HOST;
if (!/^(127\.0\.0\.1|localhost):\d+$/.test(host || "")) { console.log("BLOCKED: explicit loopback FIRESTORE_EMULATOR_HOST required"); process.exit(2); }
const projectId = "demo-tamcam-phase13b";
const app = initializeApp({ projectId }, `phase13b-${randomUUID()}`), db = getFirestore(app);
const [hostname, port] = host.split(":");
const env = await initializeTestEnvironment({ projectId, firestore: { host: hostname, port: Number(port), rules: await fs.readFile("firestore.rules", "utf8") } });
const users = Object.fromEntries(["A", "B", "C", "D"].map(uid => [uid, { uid, name: uid, email: `${uid}@example.test`, email_verified: true }]));
const accounts = Object.fromEntries(Object.values(users).map(u => [u.uid, { email: u.email, emailVerified: true, displayName: u.name, disabled: false }]));
let clock = Date.now();
const service = createWorkspaceService({ db, timestamp: () => FieldValue.serverTimestamp(), lookupUser: async uid => accounts[uid], now: () => clock });
const op = () => randomUUID();
const checks = [];
async function check(name, fn) { await fn(); checks.push(name); console.log(`PASS ${name}`); }
async function rejects(fn, code) { await assert.rejects(fn, e => code.includes(e.code)); }
async function member(wid, uid) { return (await db.doc(`workspaces/${wid}/members/${uid}`).get()).data(); }
async function task(wid, tid) { return (await db.doc(`workspaces/${wid}/tasks/${tid}`).get()).data(); }
const invite = async (owner, wid, user) => service.invite(users[owner], wid, { operationId: op(), email: users[user].email });
const join = async (owner, wid, user) => { const i = await invite(owner, wid, user); await service.accept(users[user], wid, i.id, { operationId: op(), token: i.token }); return i; };
const taskBody = extra => ({ operationId: op(), title: "Synthetic group task", checklist: ["Step one", "Step two"], ...extra });
let ga, gb, gc, tid, acceptedC;
try {
  await env.clearFirestore();
  await db.doc("tasks/legacy-personal").set({ userId: "A", title: "Private synthetic personal" });
  await check("P01/P08 personal remains separate; workspace creation retry atomic", async () => {
    const body = { operationId: op(), name: "GA" };
    [ga] = await Promise.all([service.create(users.A, body), service.create(users.A, body)]);
    assert.equal((await service.list(users.A)).length, 1);
    assert.equal((await db.doc(`workspaces/${ga.id}`).get()).data().ownerId, "A");
    assert.equal((await member(ga.id, "A")).state, "active");
    gb = await service.create(users.C, { operationId: op(), name: "GB" });
    gc = await service.create(users.A, { operationId: op(), name: "GC" });
  });
  await check("R07 accept once; issuer Leader; per-workspace role", async () => {
    await join("A", ga.id, "B"); await db.doc(`workspaces/${ga.id}/members/B`).update({ role: "leader", revision: 2 });
    acceptedC = await join("B", ga.id, "C"); await join("C", gb.id, "A");
    assert.equal((await service.read(users.A, ga.id)).workspace.role, "owner");
    assert.equal((await service.read(users.A, gb.id)).workspace.role, "member");
    assert.equal((await service.read(users.B, ga.id)).workspace.role, "leader");
  });
  await check("W02/W03/W04 no role escalation or foreign resource access", async () => {
    await rejects(() => service.read(users.B, gb.id), ["RESOURCE_NOT_FOUND"]);
    await rejects(() => service.read(users.D, ga.id), ["RESOURCE_NOT_FOUND"]);
    await rejects(() => service.invite(users.A, gb.id, { operationId: op(), email: users.D.email }), ["FORBIDDEN"]);
    await rejects(() => service.createTask(users.A, gb.id, taskBody()), ["FORBIDDEN"]);
    await rejects(() => service.invite(users.B, ga.id, { operationId: op(), email: users.D.email, role: "owner" }), ["VALIDATION_ERROR"]);
  });
  await check("R08 recipient proof, disabled account, expiry and no membership writes", async () => {
    const i = await invite("B", ga.id, "D");
    await rejects(() => service.accept(users.C, ga.id, i.id, { operationId: op(), token: i.token }), ["INVITATION_INVALID"]);
    await rejects(() => service.accept({ ...users.D, email_verified: false }, ga.id, i.id, { operationId: op(), token: i.token }), ["RECIPIENT_NOT_VERIFIED"]);
    accounts.D.disabled = true;
    await rejects(() => service.accept(users.D, ga.id, i.id, { operationId: op(), token: i.token }), ["RECIPIENT_NOT_VERIFIED"]);
    accounts.D.disabled = false; clock += 48 * 60 * 60 * 1000;
    await rejects(() => service.accept(users.D, ga.id, i.id, { operationId: op(), token: i.token }), ["INVITATION_INVALID"]);
    assert.equal((await db.doc(`workspaces/${ga.id}/members/D`).get()).exists, false); clock = Date.now();
  });
  await check("R09 current inviter authority, not permission at issue time", async () => {
    const i = await invite("B", ga.id, "D");
    await db.doc(`workspaces/${ga.id}/members/B`).update({ role: "member", revision: 3 });
    await rejects(() => service.accept(users.D, ga.id, i.id, { operationId: op(), token: i.token }), ["INVITATION_INVALID"]);
    await db.doc(`workspaces/${ga.id}/members/B`).update({ role: "leader", revision: 4 });
  });
  await check("R07 concurrent accept with different operation IDs grants one membership", async () => {
    const i = await invite("A", ga.id, "D");
    const results = await Promise.all([service.accept(users.D, ga.id, i.id, { operationId: op(), token: i.token }), service.accept(users.D, ga.id, i.id, { operationId: op(), token: i.token })]);
    assert.equal(results.length, 2); assert.equal((await member(ga.id, "D")).revision, 1);
    assert.equal((await db.doc(`workspaces/${ga.id}`).get()).data().memberCount, 4);
  });
  await check("R05 create task once and R06 reject cross-workspace key replay", async () => {
    const body = taskBody({ assigneeId: "C" });
    const results = await Promise.all([service.createTask(users.B, ga.id, body), service.createTask(users.B, ga.id, body)]);
    tid = results[0].id; assert.equal(results[0].id, results[1].id);
    assert.equal((await db.collection(`workspaces/${ga.id}/tasks`).get()).size, 1);
    const replay = taskBody(); await service.createTask(users.A, ga.id, replay);
    await rejects(() => service.createTask(users.A, gc.id, replay), ["DUPLICATE_REQUEST"]);
    await rejects(() => service.createTask(users.A, ga.id, { ...replay, title: "Changed" }), ["DUPLICATE_REQUEST"]);
  });
  await check("W07 invalid assignee and malformed dates fail before persistence", async () => {
    await rejects(() => service.createTask(users.B, ga.id, taskBody({ assigneeId: "outsider" })), ["INVALID_ASSIGNEE"]);
    for (const deadline of ["2026-02-30", "2026-99-99", "not-a-date"]) await rejects(() => service.createTask(users.B, ga.id, taskBody({ deadline })), ["VALIDATION_ERROR"]);
  });
  await check("W05/W06/W15 protected field injection cannot change scope, ownership or role, and Member cannot cancel", async () => {
    const before = await task(ga.id, tid), membership = await member(ga.id, "C");
    for (const patch of [{ workspaceId: gb.id }, { ownerId: "B" }, { role: "owner" }]) {
      await rejects(() => service.assign(users.B, ga.id, tid, { operationId: op(), expectedRevision: before.revision, assigneeId: "C", ...patch }), ["VALIDATION_ERROR"]);
      await rejects(() => service.createTask(users.B, ga.id, taskBody(patch)), ["VALIDATION_ERROR"]);
    }
    await rejects(() => service.invite(users.C, ga.id, { operationId: op(), email: users.D.email, role: "leader" }), ["VALIDATION_ERROR", "FORBIDDEN"]);
    await rejects(() => service.progress(users.C, ga.id, tid, { operationId: op(), expectedRevision: before.revision, status: "cancelled" }), ["VALIDATION_ERROR"]);
    assert.deepEqual(await task(ga.id, tid), before); assert.deepEqual(await member(ga.id, "C"), membership);
  });
  await check("W08/W11 nested/derived/unknown field injection and W12 unassigned deny", async () => {
    const before = await task(ga.id, tid);
    for (const patch of [{ deadline: "2027-01-01" }, { priority: "Cao" }, { assigneeId: "D" }, { workspaceId: gb.id }, { ownerId: "C" }, { completedAt: "fake" }, { progress: 100 }, { status: "cancelled" }, { checklist: [{ id: "k1", title: "FORGED", completed: true }] }]) {
      await rejects(() => service.progress(users.C, ga.id, tid, { operationId: op(), expectedRevision: 1, ...patch }), ["VALIDATION_ERROR"]);
    }
    await rejects(() => service.progress(users.D, ga.id, tid, { operationId: op(), expectedRevision: 1, status: "completed" }), ["FORBIDDEN"]);
    assert.deepEqual(await task(ga.id, tid), before);
  });
  await check("W09 checklist toggles independently; no-op/status lifecycle and revision", async () => {
    const toggle = { operationId: op(), expectedRevision: 1, itemId: "k1", completed: true };
    await service.progress(users.C, ga.id, tid, toggle);
    assert.equal((await task(ga.id, tid)).status, "todo");
    await service.progress(users.C, ga.id, tid, toggle); assert.equal((await task(ga.id, tid)).revision, 2);
    await rejects(() => service.progress(users.C, ga.id, tid, { operationId: op(), expectedRevision: 1, status: "completed" }), ["REVISION_CONFLICT"]);
    await service.progress(users.C, ga.id, tid, { operationId: op(), expectedRevision: 2, status: "completed" });
    assert.ok((await task(ga.id, tid)).completedAt?.toMillis());
    await service.progress(users.C, ga.id, tid, { operationId: op(), expectedRevision: 3, status: "in_progress" });
    assert.equal((await task(ga.id, tid)).completedAt, null);
    await service.progress(users.C, ga.id, tid, { operationId: op(), expectedRevision: 4, status: "in_progress" });
    assert.equal((await task(ga.id, tid)).revision, 4);
  });
  await check("R04 concurrent same-revision edits produce exactly one success", async () => {
    const results = await Promise.allSettled([service.progress(users.C, ga.id, tid, { operationId: op(), expectedRevision: 4, itemId: "k2", completed: true }), service.progress(users.C, ga.id, tid, { operationId: op(), expectedRevision: 4, status: "completed" })]);
    assert.equal(results.filter(r => r.status === "fulfilled").length, 1);
    assert.equal(results.find(r => r.status === "rejected").reason.code, "REVISION_CONFLICT");
  });
  await check("W14/W18 actual Rules active-member read, outsider/read/write/secret denies", async () => {
    const c = env.authenticatedContext("C").firestore(), b = env.authenticatedContext("B").firestore();
    const d = env.unauthenticatedContext().firestore(), owner = env.authenticatedContext("A").firestore();
    await assertSucceeds(getDoc(doc(c, "workspaces", ga.id, "tasks", tid)));
    await assertSucceeds(getDocs(query(collection(c, "workspaces", ga.id, "tasks"), where("workspaceId", "==", ga.id))));
    await assertFails(getDoc(doc(b, "workspaces", gb.id)));
    await assertFails(getDoc(doc(d, "workspaces", ga.id)));
    await assertFails(updateDoc(doc(owner, "workspaces", ga.id, "tasks", tid), { title: "FORGED" }));
    await assertFails(setDoc(doc(c, "workspaces", ga.id, "members", "C"), { role: "owner", state: "active" }));
    await assertFails(getDocs(collection(c, "workspaces", ga.id, "invitations")));
    await assertFails(getDoc(doc(c, "workspaces", ga.id, "memberSecrets", "C")));
    await assertFails(getDocs(collectionGroup(c, "tasks")));
    await assertSucceeds(getDoc(doc(owner, "tasks", "legacy-personal")));
    await db.doc(`workspaces/${ga.id}/members/B`).update({ role: "unknown-admin" });
    await assertFails(getDoc(doc(b, "workspaces", ga.id)));
    await rejects(() => service.read(users.B, ga.id), ["RESOURCE_NOT_FOUND"]);
    await db.doc(`workspaces/${ga.id}/members/B`).update({ role: "leader" });
  });
  await check("W17 scope-qualified pagination preserves all 51 records without foreign IDs", async () => {
    const batch = db.batch();
    for (let i = 0; i < 51; i++) batch.set(db.doc(`workspaces/${gc.id}/tasks/p${String(i).padStart(3, "0")}`), { workspaceId: gc.id, title: `Synthetic page ${i}`, revision: 1, checklist: [], status: "todo" });
    await batch.commit();
    const first = await service.read(users.A, gc.id), second = await service.read(users.A, gc.id, { after: first.nextCursor });
    assert.equal(first.tasks.length, 50); assert.equal(second.tasks.length, 1);
    assert.equal(new Set([...first.tasks, ...second.tasks].map(t => t.id)).size, 51);
    assert.ok([...first.tasks, ...second.tasks].every(t => t.workspaceId === gc.id));
    await rejects(() => service.read(users.B, gc.id, { after: tid }), ["RESOURCE_NOT_FOUND"]);
  });
  await check("R02 downgrade competes with assignment; no stale-role commit after downgrade", async () => {
    const before = await task(ga.id, tid), bRef = db.doc(`workspaces/${ga.id}/members/B`);
    const results = await Promise.allSettled([service.assign(users.B, ga.id, tid, { operationId: op(), expectedRevision: before.revision, assigneeId: "D" }),
      db.runTransaction(async tx => { const m = (await tx.get(bRef)).data(); tx.update(bRef, { role: "member", revision: m.revision + 1, roleChangedAt: FieldValue.serverTimestamp() }); })]);
    assert.equal(results[1].status, "fulfilled");
    if (results[0].status === "fulfilled") {
      const taskCommit = await db.doc(`workspaces/${ga.id}/tasks/${tid}`).get(), roleCommit = await bRef.get();
      // A serverTimestamp transform may use the request's timestamp while a
      // transaction waits on locks. Document updateTime is commit metadata.
      console.log(JSON.stringify({ check: "R02-commit-order", taskField: taskCommit.data().updatedAt.toMillis(), roleField: roleCommit.data().roleChangedAt.toMillis(), taskCommit: taskCommit.updateTime.toMillis(), roleCommit: roleCommit.updateTime.toMillis() }));
      assert.ok(taskCommit.updateTime.toMillis() <= roleCommit.updateTime.toMillis(), "no assignment commit after downgrade commit");
    }
    else assert.equal(results[0].reason.code, "FORBIDDEN");
    await rejects(() => service.assign(users.B, ga.id, tid, { operationId: op(), expectedRevision: (before.revision), assigneeId: "C" }), ["FORBIDDEN"]);
    await bRef.update({ role: "leader" });
    await service.assign(users.A, ga.id, tid, { operationId: op(), expectedRevision: (await task(ga.id, tid)).revision, assigneeId: "C" });
  });
  await check("R15 authority read failure aborts without mutation or cached permission", async () => {
    const before = await task(ga.id, tid);
    const faulty = createWorkspaceService({ db: { doc: db.doc.bind(db), collection: db.collection.bind(db), runTransaction: fn => db.runTransaction(tx => fn(new Proxy(tx, { get(target, key) {
      if (key === "get") return reference => { if (reference.path === `workspaces/${ga.id}/members/B`) throw new Error("SyntheticAuthorityOutage"); return target.get(reference); };
      const value = target[key]; return typeof value === "function" ? value.bind(target) : value;
    } }))) }, timestamp: () => FieldValue.serverTimestamp(), lookupUser: async uid => accounts[uid] });
    await assert.rejects(() => faulty.assign(users.B, ga.id, tid, { operationId: op(), expectedRevision: before.revision, assigneeId: "D" }), /SyntheticAuthorityOutage/);
    assert.deepEqual(await task(ga.id, tid), before);
  });
  await check("R01 concurrent revoke/progress, then revoked fresh writes and reads deny", async () => {
    const current = await task(ga.id, tid), m = await member(ga.id, "C");
    await Promise.allSettled([service.progress(users.C, ga.id, tid, { operationId: op(), expectedRevision: current.revision, status: current.status === "completed" ? "in_progress" : "completed" }), service.revoke(users.A, ga.id, "C", { operationId: op(), expectedRevision: m.revision })]);
    assert.equal((await member(ga.id, "C")).state, "revoked");
    const taskCommit = await db.doc(`workspaces/${ga.id}/tasks/${tid}`).get(), memberCommit = await db.doc(`workspaces/${ga.id}/members/C`).get();
    const after = taskCommit.data();
    assert.ok(taskCommit.updateTime.toMillis() <= memberCommit.updateTime.toMillis(), "any progress commit must precede revoke commit");
    await rejects(() => service.progress(users.C, ga.id, tid, { operationId: op(), expectedRevision: after.revision, status: "todo" }), ["RESOURCE_NOT_FOUND"]);
    await rejects(() => service.read(users.C, ga.id), ["RESOURCE_NOT_FOUND"]);
    await assertFails(getDoc(doc(env.authenticatedContext("C").firestore(), "workspaces", ga.id, "tasks", tid)));
    assert.ok((await service.read(users.B, ga.id)).tasks.find(t => t.id === tid).needsReassignment);
  });
  await check("R10 old invites cannot resurrect membership; rejoin cannot restore old assignment", async () => {
    await rejects(() => service.accept(users.C, ga.id, acceptedC.id, { operationId: op(), token: acceptedC.token }), ["INVITATION_INVALID"]);
    const pending = await invite("B", ga.id, "D"), d = await member(ga.id, "D");
    await service.revoke(users.A, ga.id, "D", { operationId: op(), expectedRevision: d.revision });
    await rejects(() => service.accept(users.D, ga.id, pending.id, { operationId: op(), token: pending.token }), ["INVITATION_INVALID"]);
    await join("A", ga.id, "C");
    const currentRevision = (await task(ga.id, tid)).revision;
    await rejects(() => service.progress(users.C, ga.id, tid, { operationId: op(), expectedRevision: currentRevision, status: "todo" }), ["FORBIDDEN"]);
    await service.assign(users.B, ga.id, tid, { operationId: op(), expectedRevision: (await task(ga.id, tid)).revision, assigneeId: "C" });
  });
  await check("R11 owner-target revoke deny; R03 archived fixture denies task/invite writes", async () => {
    await rejects(() => service.revoke(users.A, ga.id, "A", { operationId: op(), expectedRevision: 1 }), ["FORBIDDEN"]);
    const raceBody = taskBody();
    const race = await Promise.allSettled([service.createTask(users.B, ga.id, raceBody), db.doc(`workspaces/${ga.id}`).update({ state: "archived", archivedAt: FieldValue.serverTimestamp() })]);
    assert.equal(race[1].status, "fulfilled");
    if (race[0].status === "fulfilled") assert.ok((await db.doc(`workspaces/${ga.id}/tasks/${race[0].value.id}`).get()).updateTime.toMillis() <= (await db.doc(`workspaces/${ga.id}`).get()).updateTime.toMillis());
    else assert.equal(race[0].reason.code, "WORKSPACE_ARCHIVED");
    await rejects(() => service.createTask(users.B, ga.id, taskBody()), ["WORKSPACE_ARCHIVED"]);
    await rejects(() => invite("B", ga.id, "D"), ["WORKSPACE_ARCHIVED"]);
    assert.equal((await service.read(users.C, ga.id)).workspace.state, "archived");
  });
  await check("A01 boundary rejects explicit/nested groups without parsing human text", async () => {
    for (const value of [{ workspaceId: ga.id }, { contextBundle: { scope: { type: "group" } } }, { arguments: { task: { workspaceId: ga.id } } }, { tasks: [{ resourcePath: `workspaces/${ga.id}/tasks/${tid}` }] }]) assert.ok(hasUnsupportedWorkspaceScope(value));
    assert.equal(hasUnsupportedWorkspaceScope({ message: 'Explain workspaceId="group"', scope: "personal" }), false);
    assert.equal(isWorkspaceInvitationEntry({ pathname: `/workspaces/${ga.id}/invitations/synthetic` }), true);
    assert.equal(isWorkspaceInvitationEntry({ pathname: "/dashboard" }), false);
    assert.equal((await db.collection("tasks").get()).size, 1);
    assert.equal((await db.doc("tasks/legacy-personal").get()).data().title, "Private synthetic personal");
  });
  const out = `artifacts/phase13b.local/emulator-${Date.now()}`;
  await fs.mkdir(out, { recursive: true });
  await fs.writeFile(`${out}/report.json`, JSON.stringify({ status: "Passed", projectId, groups: checks, scope: "Local real Firestore transactions/Rules; fixture identities/Auth lookup; not staging/Auth delivery" }, null, 2));
  console.log(`PASS ${checks.length} integration groups; report ${out}/report.json`);
} finally { await env.clearFirestore(); await env.cleanup(); await db.terminate(); await deleteApp(app); }
