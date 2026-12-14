import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import * as React from 'react';
import * as jsx from 'react/jsx-runtime';
import * as Router from 'react-router-dom';
import { act, create } from 'react-test-renderer';
import { transformWithOxc } from 'vite';
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const auth = { currentUser: { uid: 'alice' } }, listeners = new Set(), seen = [], stopped = [];
const modules = new Map();
function synthetic(name, values) { if (!modules.has(name)) modules.set(name, new vm.SyntheticModule(Object.keys(values), function () { for (const [key, value] of Object.entries(values)) this.setExport(key, value); })); return modules.get(name); }
const mocks = { react: React, 'react/jsx-runtime': jsx, 'react-router-dom': Router,
  'firebase/auth': { onAuthStateChanged: (_auth, next) => { listeners.add(next); next(auth.currentUser); return () => listeners.delete(next); } } };
const source = (await transformWithOxc(await fs.readFile('src/routes/ProtectedRoute.jsx', 'utf8'), 'ProtectedRoute.jsx', { jsx: { runtime: 'automatic' } })).code;
const module = new vm.SourceTextModule(source);
await module.link(specifier => mocks[specifier] ? synthetic(specifier, mocks[specifier]) : synthetic('firebase', { auth })); await module.evaluate();
let mounts = 0;
function PrivatePage() {
  const [content] = React.useState(() => `${auth.currentUser.uid}_PRIVATE`); mounts++;
  React.useLayoutEffect(() => { seen.push({ uid: auth.currentUser?.uid, content }); });
  React.useEffect(() => () => stopped.push(content), [content]);
  return React.createElement('output', null, content);
}
function App() { return React.createElement(Router.MemoryRouter, null, React.createElement(module.namespace.default, null, React.createElement(PrivatePage))); }
let renderer;
try {
  await act(async () => { renderer = create(React.createElement(App)); });
  assert.equal(renderer.root.findByType('output').children[0], 'alice_PRIVATE');
  const before = mounts;
  await act(async () => { for (const next of listeners) next({ uid: 'alice' }); });
  assert.equal(stopped.length, 0, 'Same UID must not unmount private page');
  assert.ok(mounts >= before);
  await act(async () => { auth.currentUser = { uid: 'bob' }; for (const next of listeners) next(auth.currentUser); });
  assert.equal(renderer.root.findByType('output').children[0], 'bob_PRIVATE', 'Changing UID must discard all prior page state before exposing new account');
  assert.ok(seen.filter(x => x.uid === 'bob').every(x => x.content === 'bob_PRIVATE'));
  assert.deepEqual(stopped, ['alice_PRIVATE']);
  await act(async () => renderer.unmount()); renderer = null; assert.equal(listeners.size, 0);
  console.log('PASS actual ProtectedRoute: UID change remounts private content before layout, same UID preserves page, cleanup detaches auth listener');
} finally { if (renderer) await act(async () => renderer.unmount()); }
