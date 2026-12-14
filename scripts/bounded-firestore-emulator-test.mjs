import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { readBoundedQuery, ContextReadLimitError } from '../server/utils/boundedFirestoreRead.js';
import { createContextBuilder } from '../server/utils/contextBuilder.js';
import { createMemoryService } from '../server/utils/memoryService.js';
if (!/^127\.0\.0\.1:\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST || '')) throw Error('Loopback emulator required');
const projectId = 'demo-tamcam-bounded-context';
const app = initializeApp({ projectId }, randomUUID()), db = getFirestore(app);
const out = path.resolve(`artifacts/stabilization/2026-12-14/bounded-reads-${Date.now()}`); await fs.mkdir(out, { recursive: true });
const report = { scope: 'Actual local Firestore cursor queries; synthetic owned/foreign/legacy records; no cloud/provider', checks: [], reads: [] };
function trace(query) { return {
  startAfter: snapshot => trace(query.startAfter(snapshot)),
  limit: count => ({ get: async () => { const snapshot = await query.limit(count).get(); report.reads.push({ limit: count, returned: snapshot.docs.length }); return snapshot; } }),
}; }
async function check(name, fn) { await fn(); report.checks.push(name); console.log(`PASS ${name}`); }
try {
  const batch = db.batch();
  for (let i = 0; i < 56; i++) batch.set(db.collection('tasks').doc(`task-${String(i).padStart(3, '0')}`), {
    userId: i < 55 ? 'owner' : 'foreign', id: 'stored-id-must-not-override-document-id', title: `Synthetic ${i}`, status: i % 2 ? 'Hoàn thành' : 'To do',
  });
  await batch.commit();
  const owned = () => db.collection('tasks').where('userId', '==', 'owner');
  await check('Cursor pagination includes legacy missing timestamps once, excludes other users, and preserves authoritative document IDs', async () => {
    const items = await readBoundedQuery(trace(owned()), { pageSize: 7, maxDocuments: 60 });
    assert.equal(items.length, 55); assert.equal(new Set(items.map(x => x.id)).size, 55);
    assert.ok(items.every(x => x.userId === 'owner' && x.id.startsWith('task-')));
    assert.ok(report.reads.every(r => r.returned <= 7)); assert.equal(report.reads.length, 8);
  });
  await check('Record limit probes at most one overflow record and rejects without returning partial totals', async () => {
    report.reads = [];
    await assert.rejects(() => readBoundedQuery(trace(owned()), { pageSize: 7, maxDocuments: 40 }), ContextReadLimitError);
    assert.equal(report.reads.reduce((n, r) => n + r.returned, 0), 41);
  });
  await check('Byte budget and empty collection are handled without false successful truncation', async () => {
    await assert.rejects(() => readBoundedQuery(owned(), { maxBytes: 100 }), ContextReadLimitError);
    assert.deepEqual(await readBoundedQuery(db.collection('tasks').where('userId', '==', 'missing')), []);
    await assert.rejects(() => readBoundedQuery(owned(), { pageSize: 0 }), TypeError);
  });
  await check('Context summary remains complete across page boundaries and memory stays scoped', async () => {
    await db.doc('users/owner/memories/allowed').set({ type: 'preference', key: 'hoc', summary: 'Học sáng', source: 'user_explicit', importance: 4, status: 'active' });
    await db.doc('users/foreign/memories/secret').set({ type: 'preference', key: 'hoc', summary: 'FOREIGN_MEMORY', source: 'user_explicit', importance: 4, status: 'active' });
    const memoryService = createMemoryService({ db, FieldValue });
    const context = await createContextBuilder({ db, memoryService, now: () => new Date('2026-12-14T08:00:00Z') })
      .buildUserContext({ userId: 'owner', message: 'Tuần này tôi có bao nhiêu công việc?' });
    assert.equal(context.taskContext.summary.total, 55);
    assert.equal(context.taskContext.summary.completed, 27);
    assert.ok(context.taskContext.tasks.length <= 12);
    assert.doesNotMatch(JSON.stringify(context), /FOREIGN_MEMORY/);
  });
  report.status = 'Passed';
} catch (error) { report.status = 'Failed'; report.failure = error.stack; process.exitCode = 1; }
finally { await fs.writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2)); await db.terminate(); await deleteApp(app); console.log(JSON.stringify({ status: report.status, report: path.join(out, 'report.json') })); }
