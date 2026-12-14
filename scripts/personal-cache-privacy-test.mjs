import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import * as React from "react";
import * as jsx from "react/jsx-runtime";
import * as icons from "lucide-react";
import { act, create } from "react-test-renderer";
import { transformWithOxc } from "vite";
import { personalChatStorageKeys, clearPersonalChatStorage } from "../src/utils/personalChatStorage.js";

const own = Object.values(personalChatStorageKeys("alice"));
const foreign = Object.values(personalChatStorageKeys("alice:other"));
const entries = [...own, ...foreign, "tamcam-chat-conversations", "firebase:authUser:fixture", "tamcam-chat-conversations:guest"];
const memory = new Map(entries.map(key => [key, "synthetic"]));
const storage = { getItem: key => memory.get(key) ?? null, removeItem: key => memory.delete(key) };
assert.equal(clearPersonalChatStorage("alice", storage).ok, true);
for (const key of own) assert.equal(storage.getItem(key), null);
for (const key of entries.filter(key => !own.includes(key))) assert.equal(storage.getItem(key), "synthetic", key);
assert.equal(clearPersonalChatStorage("alice", storage).ok, true, "purge is idempotent");
assert.throws(() => clearPersonalChatStorage(undefined, storage), TypeError);
assert.throws(() => personalChatStorageKeys(""), TypeError);
const blocked = { removeItem() { throw new Error("browser storage denied"); }, getItem() { throw new Error("denied"); } };
assert.deepEqual(clearPersonalChatStorage("alice", blocked), { ok: false, failed: 4 });
assert.deepEqual(clearPersonalChatStorage("alice", { removeItem() {}, getItem() { return "retained"; } }), { ok: false, failed: 4 });
console.log("PASS exact UID scope, foreign/prefix/guest/auth/legacy preservation, idempotency and storage errors");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
globalThis.localStorage = storage;
let confirmed = true;
let confirmHook = () => {};
let alerts = [];
let writes = 0;
const auth = { currentUser: { uid: "alice" } };
globalThis.window = { confirm() { confirmHook(); return confirmed; } };
globalThis.alert = message => alerts.push(message);
const mocks = {
  react: React, "react/jsx-runtime": jsx, "lucide-react": icons,
  "react-router-dom": { useNavigate: () => () => {} },
  "firebase/auth": { onAuthStateChanged: (_auth, cb) => { cb(auth.currentUser); return () => {}; }, signOut: async () => {} },
  "firebase/firestore": {
    doc: (_db, name, uid) => ({ name, uid }),
    onSnapshot: (_ref, cb) => { cb({ data: () => ({ settings: {} }) }); return () => {}; },
    serverTimestamp: () => "test", setDoc: async () => { writes += 1; },
  },
};
const modules = new Map();
function synthetic(name, exports) {
  if (!modules.has(name)) modules.set(name, new vm.SyntheticModule(Object.keys(exports), function () {
    for (const [key, value] of Object.entries(exports)) this.setExport(key, value);
  }, { identifier: name }));
  return modules.get(name);
}
async function load(filename) {
  filename = path.resolve(filename);
  if (modules.has(filename)) return modules.get(filename);
  let source = await fs.readFile(filename, "utf8");
  if (filename.endsWith(".json")) return synthetic(filename, { default: JSON.parse(source) });
  if (filename.endsWith(".jsx")) source = (await transformWithOxc(source, filename, { jsx: { runtime: "automatic" } })).code;
  const module = new vm.SourceTextModule(source, { identifier: filename });
  modules.set(filename, module);
  await module.link(async (specifier, parent) => {
    if (mocks[specifier]) return synthetic(specifier, mocks[specifier]);
    if (specifier.endsWith("/firebase/firebase")) return synthetic("firebase", { auth, db: {} });
    const resolved = path.resolve(path.dirname(parent.identifier), specifier);
    if (path.extname(resolved)) return load(resolved);
    try { await fs.access(`${resolved}.js`); return load(`${resolved}.js`); }
    catch { return load(`${resolved}.jsx`); }
  });
  return module;
}
const mod = await load("src/pages/Settings/Settings.jsx");
await mod.evaluate();
let renderer;
await act(async () => { renderer = create(React.createElement(mod.namespace.default)); });
function textOf(value) {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(textOf).join("");
  return value?.props ? textOf(value.props.children) : "";
}
const button = renderer.root.findAllByType("button").find(item => textOf(item.props.children).includes("Xóa dữ liệu cục bộ"));
assert.ok(button, "actual Settings purge button exists");
function seed() { for (const key of own) memory.set(key, "synthetic"); alerts = []; }
seed(); confirmed = false;
await act(async () => button.props.onClick());
assert.ok(own.every(key => memory.has(key))); assert.equal(alerts.length, 0);
confirmed = true; confirmHook = () => { auth.currentUser = { uid: "bob" }; };
await act(async () => button.props.onClick());
assert.ok(own.every(key => memory.has(key)), "account change during confirmation prevents purge");
assert.equal(alerts.length, 0);
auth.currentUser = { uid: "alice" }; confirmHook = () => {};
await act(async () => button.props.onClick());
assert.ok(own.every(key => !memory.has(key)), "actual Settings clears all current-account chat keys");
assert.ok(foreign.every(key => memory.has(key))); assert.ok(alerts[0].includes("máy chủ vẫn được giữ nguyên"));
seed(); globalThis.localStorage = blocked;
await act(async () => button.props.onClick());
assert.ok(alerts[0].includes("Chưa thể xóa hết"));
assert.equal(writes, 0, "local purge must never write cloud data");
await act(async () => renderer.unmount());
console.log("PASS actual Settings: cancellation, auth race, exact UID purge, honest errors and no cloud writes (fixture)");
