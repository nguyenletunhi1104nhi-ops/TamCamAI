// Actual hooks and React layout effects: observe the first commit before passive
// cleanup, not only the settled UI after act() has flushed all effects.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import * as React from 'react';
import { act, create } from 'react-test-renderer';
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let user = { uid: 'alice' }, latest;
const subscriptions = [], commits = [], modules = new Map();
const mocks = {
  react: React,
  'firebase/firestore': {
    collection: (_db, name) => ({ name }), where: (_field, _op, uid) => ({ uid }), query: (ref, clause) => ({ ...ref, ...clause }),
    onSnapshot: (ref, _options, next, error) => { const sub = { ref, next, error, closed: false }; subscriptions.push(sub); return () => { sub.closed = true; }; },
  },
};
function synthetic(name, values) {
  if (!modules.has(name)) modules.set(name, new vm.SyntheticModule(Object.keys(values), function () { for (const [key, value] of Object.entries(values)) this.setExport(key, value); }));
  return modules.get(name);
}
async function load(file) {
  file = path.resolve(file); if (modules.has(file)) return modules.get(file);
  const module = new vm.SourceTextModule(await fs.readFile(file, 'utf8'), { identifier: file }); modules.set(file, module);
  await module.link(specifier => {
    if (mocks[specifier]) return synthetic(specifier, mocks[specifier]);
    if (specifier.endsWith('/firebase/firebase')) return synthetic('firebase', { db: {} });
    if (specifier.endsWith('/useAuthUser')) return synthetic('auth', { useAuthUser: () => user });
    throw Error(`Unexpected hook dependency ${specifier}`);
  }); return module;
}
const taskModule = await load('src/hooks/useUserTasks.js'); await taskModule.evaluate();
const eventModule = await load('src/hooks/useUserCalendarEvents.js'); await eventModule.evaluate();
function Probe() {
  const tasks = taskModule.namespace.useUserTasks(), events = eventModule.namespace.useUserCalendarEvents();
  latest = { tasks, events };
  React.useLayoutEffect(() => { commits.push({ uid: user?.uid || '', tasks: tasks.tasks.map(x => x.title), events: events.events.map(x => x.title), taskLoading: tasks.loading, eventLoading: events.loading }); });
  return React.createElement('div');
}
const emit = (sub, title) => sub.next({ docs: [{ id: `${sub.ref.uid}-${sub.ref.name}`, data: () => ({ userId: sub.ref.uid, title }) }], metadata: { fromCache: false } });
let renderer;
try {
  await act(async () => { renderer = create(React.createElement(Probe)); });
  const alice = subscriptions.filter(s => s.ref.uid === 'alice');
  await act(async () => { for (const sub of alice) emit(sub, 'ALICE_PRIVATE'); });
  const staleSetTasks = latest.tasks.setTasks;
  user = { uid: 'bob' }; await act(async () => renderer.update(React.createElement(Probe)));
  const firstBob = commits.find(c => c.uid === 'bob');
  assert.deepEqual(firstBob.tasks, [], 'First Bob layout commit must not expose Alice tasks before effect cleanup');
  assert.deepEqual(firstBob.events, [], 'First Bob layout commit must not expose Alice calendar before effect cleanup');
  assert.equal(firstBob.taskLoading, true); assert.equal(firstBob.eventLoading, true);
  assert.ok(alice.every(sub => sub.closed));
  const bob = subscriptions.filter(s => s.ref.uid === 'bob');
  await act(async () => { for (const sub of bob) emit(sub, 'BOB_CURRENT'); });
  await act(async () => { for (const sub of alice) emit(sub, 'ALICE_LATE'); staleSetTasks([{ title: 'ALICE_LATE_ACTION' }]); });
  assert.deepEqual(latest.tasks.tasks.map(x => x.title), ['BOB_CURRENT']);
  assert.deepEqual(latest.events.events.map(x => x.title), ['BOB_CURRENT']);
  assert.ok(commits.filter(c => c.uid === 'bob').every(c => [...c.tasks, ...c.events].every(t => !t.startsWith('ALICE'))));
  user = null; await act(async () => renderer.update(React.createElement(Probe)));
  const signedOut = commits.find(c => c.uid === ''); assert.deepEqual(signedOut.tasks, []); assert.deepEqual(signedOut.events, []);
  await act(async () => renderer.unmount()); assert.ok(subscriptions.every(sub => sub.closed)); renderer = null;
  console.log('PASS actual personal hooks: first layout hides previous account; stale callbacks/actions ignored; logout and unsubscribe scope preserved');
} finally { if (renderer) await act(async () => renderer.unmount()); }
