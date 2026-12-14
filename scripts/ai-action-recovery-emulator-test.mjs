import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { createFirestoreActionDeps } from '../server/utils/aiActionFirestoreDeps.js';
import { createAiActionServerRuntime } from '../server/utils/aiActionServerRuntime.js';
import { buildActionRequestHash } from '../src/services/aiActionRuntimeCore.js';
import { ACTION_LEASE_MS } from '../server/utils/aiActionMutationJournal.js';

if (!/^127\.0\.0\.1:\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST || '')) throw Error('Explicit loopback required');
const projectId = 'demo-tamcam-action-recovery';
const app = initializeApp({ projectId }, randomUUID()), db = getFirestore(app);
const out = path.resolve(`artifacts/stabilization/2026-12-14/action-recovery-${Date.now()}`); await fs.mkdir(out, { recursive: true });
const report = { scope: 'Actual Firestore transactions and real process death; synthetic local emulator; no provider/cloud', checks: [] };
const deps = createFirestoreActionDeps({ db, FieldValue });
const runtime = () => createAiActionServerRuntime(deps);
const user = { uid: 'owner' };
function body(actionType, args) {
  const actionId = randomUUID(), idempotencyKey = randomUUID();
  return { actionId, idempotencyKey, actionType, arguments: args, confirmation: { confirmed: true, actionId, actionType,
    requestHash: buildActionRequestHash({ userId: user.uid, actionId, actionType, arguments: args, idempotencyKey }) } };
}
const ledger = request => db.collection('aiActionExecutions').doc(`v2_${createHash('sha256').update(`${user.uid}:${request.idempotencyKey}`).digest('hex')}`);
const execute = request => runtime().execute({ authUser: user, body: request });
async function check(name, fn) { await fn(); report.checks.push(name); console.log(`PASS ${name}`); }
async function crash(request, boundary = 'after-mutation') {
  const input = path.join(out, `${randomUUID()}.json`); await fs.writeFile(input, JSON.stringify({ body: request, boundary, projectId }));
  const env = { FIRESTORE_EMULATOR_HOST: process.env.FIRESTORE_EMULATOR_HOST, NODE_ENV: 'test' };
  for (const key of ['SystemRoot', 'WINDIR', 'PATH', 'TEMP', 'TMP']) if (process.env[key]) env[key] = process.env[key];
  const child = spawn(process.execPath, ['scripts/fixtures/action-crash-worker.mjs', input], { env, windowsHide: true });
  const chunks = []; child.stdout.on('data', b => chunks.push(b)); child.stderr.on('data', b => chunks.push(b));
  const timer = setTimeout(() => child.kill(), 30000);
  const code = await new Promise((resolve, reject) => { child.once('error', reject); child.once('close', resolve); }); clearTimeout(timer);
  await fs.writeFile(`${input}.log`, Buffer.concat(chunks));
  assert.equal(code, boundary === 'before-mutation' ? 78 : 77, 'Actual fault boundary reached');
}
try {
  for (const type of ['createTask', 'updateTask', 'deleteTask', 'createCalendarEvent', 'updateCalendarEvent', 'deleteCalendarEvent']) {
    await check(`${type}: process dies after commit; confirmed retry reconciles without another mutation`, async () => {
      const calendar = type.includes('Calendar'), collection = calendar ? 'calendarEvents' : 'tasks';
      const id = randomUUID();
      const date = `2026-12-${type.startsWith('create') ? '20' : type.startsWith('update') ? '21' : '22'}`;
      const draft = calendar ? { title: 'Synthetic exam', startDate: date, endDate: date, startTime: '08:00', endTime: '09:00', allDay: false, timezone: 'Asia/Ho_Chi_Minh' }
        : { title: 'Synthetic study', deadline: '2026-12-20', priority: 'Trung bình', status: 'To do' };
      if (!type.startsWith('create')) await db.collection(collection).doc(id).set({ ...draft, userId: user.uid });
      const args = type.startsWith('create') ? { [calendar ? 'event' : 'task']: draft } : type.startsWith('update')
        ? { [calendar ? 'eventId' : 'taskId']: id, updatedFields: { title: 'Updated synthetic title' } } : { [calendar ? 'eventId' : 'taskId']: id };
      const request = body(type, args);
      await crash(request);
      const before = (await ledger(request).get()).data();
      assert.equal(before.status, 'executing'); assert.equal(before.mutationReceipt.resourceId, before.resourceId);
      const count = (await db.collection(collection).get()).size;
      const result = await execute(request);
      assert.equal(result.body.verified, true); assert.equal(result.body.reconciled, true); assert.equal(result.statusCode, 200);
      const replay = await execute(request); assert.equal(replay.body.status, 'duplicate');
      assert.equal((await db.collection(collection).get()).size, count);
      assert.equal((await ledger(request).get()).data().status, 'completed');
      assert.equal((await db.collection('aiActionLogs').doc(`reconciled_${ledger(request).id}`).get()).exists, true);
    });
  }
  await check('Pre-mutation process death: active lease blocks retry; expired lease recovers once with old attempt fenced', async () => {
    const request = body('createTask', { task: { title: 'Before commit fixture' } }); await crash(request, 'before-mutation');
    const previous = (await ledger(request).get()).data();
    assert.equal((await execute(request)).statusCode, 409);
    const late = createFirestoreActionDeps({ db, FieldValue, now: () => Date.now() + ACTION_LEASE_MS + 5000 });
    const results = await Promise.all([1, 2].map(() => createAiActionServerRuntime(late).execute({ authUser: user, body: request })));
    assert.equal(results.filter(r => r.body.verified).length >= 1, true);
    assert.equal((await db.collection('tasks').where('aiIdempotencyKey', '==', request.idempotencyKey).get()).size, 1);
    const old = deps.forExecution({ executionId: ledger(request).id, userId: user.uid, actionType: request.actionType, requestFingerprint: previous.requestFingerprint, attemptId: previous.attemptId });
    await assert.rejects(() => old.addTask({ title: 'Stale worker', userId: user.uid }), /ACTION_ATTEMPT_FENCED/);
    await assert.rejects(() => old.updateExecution(ledger(request).id, { status: 'failed' }), /ACTION_ATTEMPT_FENCED/);
  });
  await check('Changed readback, foreign owner and altered idempotency payload never claim recovered success', async () => {
    const request = body('createTask', { task: { title: 'Readback fixture' } }); await crash(request);
    const record = (await ledger(request).get()).data(), ref = db.collection('tasks').doc(record.resourceId);
    await ref.update({ title: 'Changed by another operation' });
    assert.equal((await execute(request)).body.error, 'REPLAY_RESULT_CHANGED');
    await ref.update({ title: 'Readback fixture', userId: 'foreign' });
    assert.equal((await execute(request)).body.verified, false);
    const changed = { ...request, arguments: { task: { title: 'Different payload' } } };
    changed.confirmation = { ...request.confirmation, requestHash: buildActionRequestHash({ userId: user.uid, ...changed }) };
    assert.equal((await execute(changed)).body.error, 'IDEMPOTENCY_PAYLOAD_MISMATCH');
    assert.equal((await runtime().execute({ authUser: { uid: 'foreign' }, body: request })).body.verified, undefined);
  });
  await check('Ownership is rechecked inside the mutation transaction, not trusted from prior readback', async () => {
    const id = randomUUID(), ref = db.collection('tasks').doc(id); await ref.set({ userId: user.uid, title: 'Before ownership change' });
    const request = body('updateTask', { taskId: id, updatedFields: { title: 'Must not write' } });
    const racing = { ...deps, forExecution: context => ({ ...deps.forExecution(context),
      getTask: async taskId => { const data = await deps.getTask(taskId); await ref.update({ userId: 'foreign' }); return data; } }) };
    const result = await createAiActionServerRuntime(racing).execute({ authUser: user, body: request });
    assert.equal(result.body.ok, false); assert.equal((await ref.get()).data().title, 'Before ownership change');
    assert.equal((await ledger(request).get()).data().mutationReceipt, undefined);
  });
  report.status = 'Passed';
} catch (error) { report.status = 'Failed'; report.failure = error.stack; process.exitCode = 1; }
finally {
  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
  await db.terminate(); await deleteApp(app);
  console.log(JSON.stringify({ status: report.status, report: path.join(out, 'report.json') }));
}
