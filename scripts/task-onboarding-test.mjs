import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import * as React from "react";
import * as jsxRuntime from "react/jsx-runtime";
import * as icons from "lucide-react";
import { act, create } from "react-test-renderer";
import { transformWithOxc } from "vite";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
globalThis.window = new EventTarget();
globalThis.document = new EventTarget();
globalThis.Notification = { permission: "granted" };
window.Notification = globalThis.Notification;
const storage = new Map();
globalThis.localStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
};
const permissionStatus = new EventTarget();
Object.defineProperty(globalThis, "navigator", {
  configurable: true,
  value: { permissions: { query: async () => permissionStatus } },
});
const originalSetInterval = globalThis.setInterval;
const originalClearInterval = globalThis.clearInterval;
const intervals = new Set();
globalThis.setInterval = (callback) => { intervals.add(callback); return callback; };
globalThis.clearInterval = (callback) => intervals.delete(callback);

const authListeners = new Set();
const subscriptions = [];
const notifications = [];
let currentUser = null;
const mocks = {
  react: React,
  "react/jsx-runtime": jsxRuntime,
  "react-router-dom": {
    Link: ({ to, children, ...props }) => React.createElement("a", { href: to, ...props }, children),
    useNavigate: () => () => {},
    useLocation: () => ({ pathname: "/chat" }),
  },
  "lucide-react": icons,
  "firebase/auth": {
    onAuthStateChanged: (_auth, callback) => {
      authListeners.add(callback);
      callback(currentUser);
      return () => authListeners.delete(callback);
    },
  },
  "firebase/firestore": {
    doc: (_db, collection, id) => `${collection}/${id}`,
    collection: (_db, name) => name,
    where: (field, op, value) => ({ field, op, value }),
    query: (...parts) => parts,
    onSnapshot: (query, ...args) => {
      if (typeof args[0] === "object") args.shift();
      const subscription = { query, next: args[0], error: args[1], closed: false };
      subscriptions.push(subscription);
      return () => { subscription.closed = true; };
    },
  },
  firebase: { auth: {}, db: {} },
  notifications: Object.fromEntries([
    "showDailyTaskSummaryNotification", "showScheduleConflictNotification",
    "showTaskNotification", "showUnscheduledTasksNotification",
  ].map((name) => [name, (...args) => notifications.push({ name, args })])),
};
const modules = new Map();
function synthetic(name, values) {
  if (!modules.has(name)) modules.set(name, new vm.SyntheticModule(Object.keys(values), function () {
    for (const [key, value] of Object.entries(values)) this.setExport(key, value);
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
    if (specifier.endsWith("/firebase/firebase")) return synthetic("firebase", mocks.firebase);
    if (specifier.endsWith("/services/notificationService")) return synthetic("notifications", mocks.notifications);
    const resolved = path.resolve(path.dirname(parent.identifier), specifier);
    if (path.extname(resolved)) return load(resolved);
    try { await fs.access(`${resolved}.js`); return load(`${resolved}.js`); }
    catch { return load(`${resolved}.jsx`); }
  });
  return module;
}
async function component(filename, exportName = "default") {
  const module = await load(filename);
  await module.evaluate();
  return module.namespace[exportName];
}
async function login(user) {
  await act(async () => {
    currentUser = user;
    for (const listener of authListeners) listener(user);
  });
}

try {
  const NotificationManager = await component("src/components/NotificationManager.jsx");
  let renderer;
  await act(async () => { renderer = create(React.createElement(NotificationManager)); });
  assert.equal(subscriptions.length, 0, "logged-out users have no watcher");
  await login({ uid: "alice" });
  assert.equal(subscriptions.length, 1, "login starts watcher");
  assert.equal(intervals.size, 1);
  const first = subscriptions.at(-1);
  assert.equal(first.query[1].value, "alice");
  await act(async () => first.next({ docs: [] }));
  await login(null);
  assert.ok(first.closed, "logout unsubscribes");
  assert.equal(intervals.size, 0, "logout clears timer");
  const beforeLateCallback = notifications.length;
  first.next({ docs: [{ id: "late", data: () => ({ title: "Late callback" }) }] });
  assert.equal(notifications.length, beforeLateCallback, "late callbacks ignored after logout");
  await login({ uid: "bob" });
  assert.equal(subscriptions.at(-1).query[1].value, "bob", "new account gets its own query");
  const second = subscriptions.at(-1);
  await act(async () => { Notification.permission = "denied"; permissionStatus.dispatchEvent(new Event("change")); });
  assert.ok(second.closed, "revoking permission stops watcher");
  assert.equal(intervals.size, 0);
  await act(async () => { Notification.permission = "granted"; window.dispatchEvent(new Event("tamcam-notification-permission")); });
  assert.equal(intervals.size, 1, "granting permission restarts watcher");
  await act(async () => renderer.unmount());
  assert.equal(intervals.size, 0);
  assert.equal(authListeners.size, 0);
  console.log("PASS notification lifecycle: login, logout, account switch, permission changes, cleanup");

  const useUserTasks = await component("src/hooks/useUserTasks.js", "useUserTasks");
  let state;
  function Probe() { state = useUserTasks(); return null; }
  await act(async () => { renderer = create(React.createElement(Probe)); });
  assert.ok(state.loading, "starts loading before snapshot");
  let watcher = subscriptions.at(-1);
  await act(async () => watcher.next({ docs: [], metadata: { fromCache: true } }));
  assert.ok(state.error, "empty cache does not claim account has no tasks");
  await act(async () => watcher.next({ docs: [], metadata: { fromCache: false } }));
  assert.equal(state.loading, false);
  assert.equal(state.error, "");
  assert.equal(state.tasks.length, 0, "server confirms empty state");
  await act(async () => watcher.error(new Error("permission-denied")));
  assert.ok(state.error, "sync failure is distinct from empty");
  await act(async () => state.retry());
  assert.ok(watcher.closed);
  assert.ok(state.loading);
  watcher = subscriptions.at(-1);
  await act(async () => watcher.next({ docs: [{ id: "task-1", data: () => ({ title: "Recovered" }) }], metadata: { fromCache: false } }));
  assert.equal(state.error, "");
  assert.equal(state.tasks[0].id, "task-1");
  await login({ uid: "carol" });
  assert.ok(watcher.closed);
  assert.equal(state.tasks.length, 0, "account switch clears previous data");
  await act(async () => renderer.unmount());
  console.log("PASS task sync states: loading, cache uncertainty, empty, error, retry, account isolation");

  const ChatQuickActions = await component("src/pages/Chat/components/ChatChrome.jsx", "ChatQuickActions");
  let prompt = "";
  const props = { loading: true, error: "", taskCount: 0, onPrompt: (value) => { prompt = value; } };
  await act(async () => { renderer = create(React.createElement(ChatQuickActions, props)); });
  assert.equal(renderer.toJSON(), null, "no empty-state suggestions while loading");
  await act(async () => renderer.update(React.createElement(ChatQuickActions, { ...props, loading: false, error: "offline" })));
  assert.equal(renderer.toJSON(), null, "no empty-state suggestions after sync error");
  await act(async () => renderer.update(React.createElement(ChatQuickActions, { ...props, loading: false })));
  assert.deepEqual(renderer.root.findAllByType("a").map((link) => link.props.href), ["/create-task", "/upload"]);
  await act(async () => renderer.root.findByType("button").props.onClick());
  assert.ok(prompt.includes("lập lịch học"));
  await act(async () => renderer.update(React.createElement(ChatQuickActions, { ...props, loading: false, taskCount: 2 })));
  assert.equal(renderer.root.findAllByType("a").length, 0);
  const suggestions = renderer.root.findAllByType("button");
  assert.deepEqual(suggestions.map((button) => button.props.children), ["Hôm nay cần làm gì?", "Việc quá hạn", "Ưu tiên việc nào?", "Lập kế hoạch ngày mai"]);
  for (const suggestion of suggestions) {
    prompt = "";
    await act(async () => suggestion.props.onClick());
    assert.ok(prompt.trim(), "each visible suggestion submits an actual prompt");
  }
  await act(async () => renderer.update(React.createElement(ChatQuickActions, { ...props, loading: false, taskCount: 2, documentName: "Tai_lieu_thu.txt" })));
  await act(async () => renderer.root.findAllByType("button").at(-1).props.onClick());
  assert.ok(prompt.includes("Tai_lieu_thu.txt"), "document suggestion uses the supplied document context");
  await act(async () => renderer.unmount());
  console.log("PASS context quick actions: loading/error hidden, empty navigation, existing-task prompts");

  const Header = await component("src/components/Header/Header.jsx");
  await login({ uid: "named-user", displayName: "  Linh  " });
  await act(async () => { renderer = create(React.createElement(Header)); });
  assert.ok(JSON.stringify(renderer.toJSON()).includes("Chào Linh!"));
  await login({ uid: "unnamed-user", displayName: "  " });
  assert.ok(JSON.stringify(renderer.toJSON()).includes("Chào bạn"));
  assert.ok(!JSON.stringify(renderer.toJSON()).includes("TamCam user"));
  await act(async () => renderer.unmount());
  console.log("PASS personalized greeting: displayName, account switch and friendly fallback");
} finally {
  globalThis.setInterval = originalSetInterval;
  globalThis.clearInterval = originalClearInterval;
}
