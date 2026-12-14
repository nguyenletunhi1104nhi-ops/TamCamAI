import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { readConversationPage } from '../src/services/conversationHistory.js';
if (!/^127\.0\.0\.1:\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST || '')) throw Error('Loopback required');
const projectId = 'demo-tamcam-history-pagination', [host, port] = process.env.FIRESTORE_EMULATOR_HOST.split(':');
const app = initializeApp({ projectId }, randomUUID()), admin = getFirestore(app);
const env = await initializeTestEnvironment({ projectId, firestore: { host, port: Number(port), rules: await fs.readFile('firestore.rules', 'utf8') } });
const db = env.authenticatedContext('owner').firestore();
const out = path.resolve(`artifacts/stabilization/2026-12-14/history-pagination-${Date.now()}`); await fs.mkdir(out, { recursive: true });
const report = { scope: 'Actual Firebase web SDK cursor reads + current Rules on local emulator; synthetic history only', checks: [] };
async function check(name, fn) { await fn(); report.checks.push(name); console.log(`PASS ${name}`); }
try {
  const batch = admin.batch();
  for (let i = 0; i < 75; i++) batch.set(admin.collection('chatConversations').doc(`c${String(i).padStart(3, '0')}`), { userId: 'owner', title: `Synthetic ${i}`, messages: [{ role: 'user', content: `Turn ${i}` }], ...(i % 2 ? { updatedAtLocal: i } : {}) });
  batch.set(admin.doc('chatConversations/foreign'), { userId: 'foreign', messages: [{ content: 'FOREIGN_CANARY' }] });
  await batch.commit();
  await check('Thirty-record pages cover all 75 legacy/current conversations once and exclude foreign data', async () => {
    let cursor = null, hasMore = true; const ids = [], sizes = [];
    while (hasMore) { const page = await readConversationPage({ db, userId: 'owner', cursor }); ids.push(...page.items.map(i => i.id)); sizes.push(page.items.length); cursor = page.cursor; hasMore = page.hasMore; }
    assert.deepEqual(sizes, [30, 30, 15]); assert.equal(new Set(ids).size, 75); assert.ok(!ids.includes('foreign'));
  });
  await check('Restoration fetches one active conversation outside first page without hiding missing timestamps', async () => {
    const page = await readConversationPage({ db, userId: 'owner', activeId: 'c074' });
    assert.equal(page.items.length, 31); assert.equal(page.hasMore, true); assert.ok(page.items.some(i => i.id === 'c074'));
    assert.ok(page.items.some(i => i.id === 'c000' && !i.updatedAtLocal));
  });
  await check('Foreign active ID, spoofed UID and stale account scope cannot return conversation content', async () => {
    await assert.rejects(() => readConversationPage({ db, userId: 'owner', activeId: 'foreign' }));
    await assert.rejects(() => readConversationPage({ db, userId: 'foreign' }));
    let currentChecks = 0;
    await assert.rejects(() => readConversationPage({ db, userId: 'owner', isCurrent: () => ++currentChecks === 1 }), e => e.name === 'AbortError');
    await assert.rejects(() => readConversationPage({ db, userId: 'owner', activeId: 'a/b' }), TypeError);
  });
  await check('Long legacy histories use smaller byte-bounded pages without dropping or modifying stored conversations', async () => {
    const huge = admin.batch(); for (let i = 0; i < 10; i++) huge.set(admin.collection('chatConversations').doc(`large-${i}`), { userId: 'large-owner', messages: [{ content: 'x'.repeat(900000) }] }); await huge.commit();
    const largeDb = env.authenticatedContext('large-owner').firestore();
    const first = await readConversationPage({ db: largeDb, userId: 'large-owner' });
    assert.equal(first.hasMore, true); assert.ok(first.items.length > 0 && first.items.length < 10);
    assert.ok(Buffer.byteLength(JSON.stringify(first.items), 'utf8') < 8 * 1024 * 1024);
    const second = await readConversationPage({ db: largeDb, userId: 'large-owner', cursor: first.cursor });
    assert.equal(second.hasMore, false); assert.equal(new Set([...first.items, ...second.items].map(i => i.id)).size, 10);
    assert.equal((await admin.collection('chatConversations').where('userId', '==', 'large-owner').get()).size, 10);
  });
  report.status = 'Passed';
} catch (error) { report.status = 'Failed'; report.failure = error.stack; process.exitCode = 1; }
finally { await fs.writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2)); await env.clearFirestore(); await env.cleanup(); await admin.terminate(); await deleteApp(app); console.log(JSON.stringify({ status: report.status, report: path.join(out, 'report.json') })); }
