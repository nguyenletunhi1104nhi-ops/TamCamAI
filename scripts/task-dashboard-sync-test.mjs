import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import * as React from "react";
import * as jsxRuntime from "react/jsx-runtime";
import * as icons from "lucide-react";
import * as fi from "react-icons/fi";
import { act, create } from "react-test-renderer";
import { transformWithOxc } from "vite";
import { getTaskStatus, isTaskActive, isTaskCompleted, summarizeTasks, completionDateKey, completionSeries, taskLifecycleFields, localDateKey } from "../src/utils/taskState.js";
import { dailySchedule, eventDisplayRange } from "../src/utils/dailySchedule.js";
import { validateCalendarEvent } from "../src/utils/internalCalendarUtils.js";

for (const status of ["Hoàn thành", "Completed", "completed", "done", "Đã hoàn thành"]) assert.equal(getTaskStatus({ status }), "completed");
assert.ok(isTaskCompleted({ completed: true, status: "To do" }));
assert.equal(getTaskStatus({ completed: true, status: "Đã hủy" }), "cancelled");
assert.ok(!isTaskActive({ status: "cancelled" }));
const summary = summarizeTasks([{ deadline: "2026-12-01" }, {}, { status: "Hoàn thành", deadline: "2026-12-01" }, { status: "cancelled", deadline: "2026-12-01" }], "2026-12-05");
assert.equal(summary.overdue.length, 1);
assert.equal(summary.unscheduled.length, 1);
assert.equal(summary.completionRate, 33);
assert.equal(completionDateKey({ completed: true, deadline: "2026-12-05", updatedAt: new Date() }), "");
assert.equal(completionDateKey({ completed: true, completedAt: "invalid" }), "");
const finished = { status: "Hoàn thành", deadline: "2026-12-01", completedAt: "2026-12-04T18:30:00Z" };
assert.equal(completionDateKey(finished, "Asia/Ho_Chi_Minh"), "2026-12-05");
assert.equal(completionDateKey(finished, "America/Los_Angeles"), "2026-12-04");
assert.equal(completionDateKey({ completed: true, completedAt: { seconds: Date.parse(finished.completedAt) / 1000 } }, "Asia/Ho_Chi_Minh"), "2026-12-05");
assert.equal(completionSeries([finished], { now: new Date("2026-12-05T04:00:00Z"), timeZone: "Asia/Ho_Chi_Minh" }).at(-1).tasks, 1);
assert.equal(completionSeries([finished], { now: new Date("2026-12-05T04:00:00Z"), timeZone: "Asia/Ho_Chi_Minh" })[2].tasks, 0, "deadline does not create completion statistics");
const sentinel = new Date("2026-12-05T00:00:00Z");
assert.equal(taskLifecycleFields({}, { status: "Completed" }, sentinel).completedAt, sentinel);
assert.equal(taskLifecycleFields({ completed: true }, { title: "Legacy edit" }, sentinel).completedAt, null);
assert.equal(taskLifecycleFields({ completed: true, completedAt: sentinel }, { title: "Edit" }, new Date()).completedAt, sentinel);
assert.equal(taskLifecycleFields({ completed: true, completedAt: sentinel }, { status: "todo" }, new Date()).completedAt, null);
assert.equal(taskLifecycleFields({ status: "Completed" }, { completed: false }, sentinel).status, "todo");
console.log("PASS legacy states, cancellation, overdue, completion timestamps and user timezone boundaries");

const date = "2026-12-05";
const scheduledTask = { id: "task-1", title: "Task", startDate: date, startTime: "08:00", endTime: "09:00", status: "To do" };
const allDay = { id: "all-day", title: "Cả ngày", startDate: date, allDay: true };
const linked = { id: "linked", title: "Task event", taskId: "task-1", startDate: date, startTime: "08:00", endTime: "09:00" };
const noon = { id: "noon", title: "Noon", startDate: date, startTime: "12:00", endTime: "13:00" };
const cancelled = { ...noon, id: "cancelled", status: "cancelled" };
let agenda = dailySchedule(date, [scheduledTask], [noon, allDay, linked, cancelled], { scheduledOnly: true });
assert.deepEqual(agenda.map(item => item.id), ["all-day", "linked", "noon"]);
assert.equal(agenda[1].originalEvent, linked);
assert.equal(dailySchedule(date, [scheduledTask], [{ ...linked, startDate: "2026-12-06" }], { scheduledOnly: true }).length, 0, "rescheduled linked events replace stale task slots");
assert.equal(dailySchedule(date, [{ ...scheduledTask, completed: true }], [linked])[0].completed, true);
assert.equal(dailySchedule(date, [{ ...scheduledTask, status: "cancelled" }], [linked]).length, 0);
assert.equal(dailySchedule(date, [{ ...scheduledTask, title: "Noon" }], [noon]).length, 2, "same title is not deduplicated without taskId");
assert.equal(dailySchedule(date, [{ id: "no-time", deadline: date }], [], { scheduledOnly: true }).length, 0);
const spanning = { ...noon, startDate: "2026-12-04", endDate: "2026-12-06" };
assert.equal(dailySchedule(date, [], [spanning])[0].startTime, "00:00");
assert.equal(dailySchedule("2026-12-06", [], [{ ...spanning, endTime: "00:00" }]).length, 0);
assert.equal(eventDisplayRange({ ...noon, startTime: "00:30", endTime: "01:30", timezone: "Asia/Ho_Chi_Minh" }, "America/Los_Angeles").startDate, "2026-12-04");
assert.equal(eventDisplayRange({ ...noon, startDate: "2026-03-08", startTime: "03:30", endTime: "04:30", timezone: "America/New_York" }, "UTC").startTime, "07:30");
assert.equal(validateCalendarEvent({ ...allDay, endDate: date }).ok, true);
console.log("PASS daily schedule merge, explicit-link deduplication, all-day/multi-day and timezone conversion");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
globalThis.alert = () => {};
globalThis.document = { addEventListener() {}, removeEventListener() {} };
const today = localDateKey();
const store = { tasks: [{ ...scheduledTask, startDate: today, deadline: today, userId: "owner" }], calendarEvents: [{ ...noon, startDate: today, userId: "owner" }, { ...allDay, startDate: today, userId: "owner" }] };
const listeners = new Set();
let fromCache = false;
let routeId = "task-1";
function emit(listener) {
  const { target, next } = listener;
  if (target.kind === "doc") {
    const item = store[target.collection].find(item => item.id === target.id);
    next({ exists: () => Boolean(item), id: target.id, data: () => item });
  } else next({ docs: store[target.collection].map(item => ({ id: item.id, data: () => item })), metadata: { fromCache } });
}
function publish() { for (const listener of listeners) emit(listener); }
const auth = { currentUser: { uid: "owner" } };
const adminDb = {
  collection: collection => ({
    doc: id => ({ collection, id }),
    add: async payload => { store[collection].push({ ...payload, id: "admin-created" }); return { id: "admin-created" }; },
  }),
  runTransaction: async callback => callback({
    get: async target => ({ exists: store[target.collection].some(item => item.id === target.id), data: () => store[target.collection].find(item => item.id === target.id) }),
    update: (target, patch) => { store[target.collection] = store[target.collection].map(item => item.id === target.id ? { ...item, ...patch } : item); },
  }),
};
const mocks = {
  "./serverFirebase.js": { getAdminFirestore: () => adminDb, getAdminFieldValue: () => ({ serverTimestamp: () => sentinel }) },
  react: React, "react/jsx-runtime": jsxRuntime, "lucide-react": icons, "react-icons/fi": fi,
  "react-router-dom": { Link: ({ to, children, ...props }) => React.createElement("a", { href: to, ...props }, children), useNavigate: () => () => {}, useParams: () => ({ id: routeId }), useLocation: () => ({ search: "" }) },
  "firebase/firestore": {
    collection: (_db, collection) => ({ collection }), where: () => ({}), query: target => target,
    doc: (_db, collection, id) => ({ collection, id, kind: "doc" }),
    onSnapshot: (target, options, callback) => { const next = typeof options === "function" ? options : callback; const listener = { target, next }; listeners.add(listener); emit(listener); return () => listeners.delete(listener); },
    serverTimestamp: () => sentinel,
    runTransaction: async (_db, callback) => callback({
      get: async target => ({ exists: () => store[target.collection].some(item => item.id === target.id), data: () => store[target.collection].find(item => item.id === target.id) }),
      update: (target, patch) => { store[target.collection] = store[target.collection].map(item => item.id === target.id ? { ...item, ...patch } : item); publish(); },
    }),
    deleteDoc: async () => {}, updateDoc: async () => {},
  },
  recharts: Object.fromEntries(["Bar", "BarChart", "CartesianGrid", "Cell", "Pie", "PieChart", "ResponsiveContainer", "Tooltip", "XAxis", "YAxis", "Line", "LineChart"].map(name => [name, ({ children }) => React.createElement("div", { "data-chart": name }, children)])),
};
const modules = new Map();
const linking = new Map();
function synthetic(name, exports) {
  if (!modules.has(name)) modules.set(name, new vm.SyntheticModule(Object.keys(exports), function () { for (const [key, value] of Object.entries(exports)) this.setExport(key, value); }));
  return modules.get(name);
}
async function load(filename) {
  filename = path.resolve(filename);
  if (modules.has(filename)) { if (linking.has(filename)) await linking.get(filename); return modules.get(filename); }
  let source = await fs.readFile(filename, "utf8");
  if (filename.endsWith(".jsx")) source = (await transformWithOxc(source, filename, { jsx: { runtime: "automatic" } })).code;
  const module = new vm.SourceTextModule(filename.endsWith(".json") ? `export default ${source}` : source, { identifier: filename }); modules.set(filename, module);
  const linked = module.link(async (specifier, parent) => {
    if (specifier.startsWith("node:")) return synthetic(specifier, await import(specifier));
    if (mocks[specifier]) return synthetic(specifier, mocks[specifier]);
    if (specifier.endsWith(".css")) return synthetic(specifier, {});
    if (specifier.endsWith("/firebase/firebase")) return synthetic("firebase", { auth, db: {} });
    if (specifier.endsWith("/hooks/useAuthUser") || specifier === "./useAuthUser") return synthetic("authHook", { useAuthUser: () => auth.currentUser });
    if (specifier.endsWith("/services/aiActionExecutor")) return synthetic("actions", { createAiCalendarEventWithVerification: async () => ({ ok: true, verified: true }), updateAiCalendarEventWithVerification: async () => ({ ok: true, verified: true }), deleteAiCalendarEventWithVerification: async () => ({ ok: true, verified: true }) });
    const resolved = path.resolve(path.dirname(parent.identifier), specifier);
    if (path.extname(resolved)) return load(resolved);
    try { await fs.access(`${resolved}.js`); return load(`${resolved}.js`); } catch { return load(`${resolved}.jsx`); }
  });
  linking.set(filename, linked);
  await linked;
  linking.delete(filename);
  return module;
}
async function mount(file, props = {}) {
  const module = await load(file); await module.evaluate(); let renderer;
  await act(async () => { renderer = create(React.createElement(module.namespace.default, props), { createNodeMock: node => node.type === "dialog" ? { showModal() {}, close() {} } : null }); });
  return renderer;
}
const text = renderer => JSON.stringify(renderer.toJSON());
// Prelink shared modules serially; Node's experimental VM linker cannot safely
// instantiate the same dependency concurrently through sibling JSX imports.
for (const file of ["src/utils/taskState.js", "src/utils/scheduleUtils.js", "src/utils/dailySchedule.js", "src/utils/calendarViewUtils.js", "src/hooks/useUserTasks.js", "src/hooks/useUserCalendarEvents.js", "src/components/dashboard/DashboardSection.jsx"]) {
  const module = await load(file); await module.evaluate();
}
const card = await mount("src/components/dashboard/TaskCard.jsx", { ...scheduledTask, subject: "Study" });
assert.equal(card.root.findByType("a").props.href, "/task/task-1");
const dashboardStyles = await fs.readFile("src/pages/Dashboard/Dashboard.css", "utf8");
assert.ok(dashboardStyles.includes(".dashboard-task:focus-visible"));
assert.ok(dashboardStyles.includes(".dashboard-task:active"));
assert.equal(card.root.findAllByType("button").length, 0, "no nested interactive controls inside the link");
assert.equal(card.root.findByType("a").props.tabIndex, undefined, "native anchor retains keyboard focusability");
const dashboard = await mount("src/pages/Dashboard/Dashboard.jsx");
const taskList = await mount("src/pages/Task/Task.jsx");
const analytics = await mount("src/pages/Analytics/Analytics.jsx");
const detail = await mount("src/pages/TaskDetail/TaskDetail.jsx");
const calendar = await mount("src/components/calendar/WeekView.jsx");
assert.ok(text(calendar).includes("Sự kiện cả ngày"));
const mutation = await load("src/services/taskMutations.js"); await mutation.evaluate();
await act(async () => { await mutation.namespace.updateUserTask("task-1", { title: "Updated from detail", status: "completed" }); });
assert.ok(text(taskList).includes("Updated from detail"));
assert.ok(text(detail).includes("Updated from detail"));
assert.ok(text(calendar).includes("Updated from detail"));
assert.ok(calendar.root.findAllByType("a").some(node => node.props.style?.backgroundColor === "#ECFDF5"));
assert.equal(dashboard.root.findAllByType("a").filter(node => node.props["aria-label"] === "Mở chi tiết công việc Updated from detail").length, 0, "completed tasks leave the upcoming list");
assert.ok(text(analytics).includes("100%"));
assert.equal(store.tasks[0].completedAt, sentinel);
await act(async () => { await mutation.namespace.updateUserTask("task-1", { title: "Completed edit" }); });
assert.equal(store.tasks[0].completedAt, sentinel);
await act(async () => { await mutation.namespace.updateUserTask("task-1", { status: "in_progress", title: "Reopened task" }); });
assert.equal(store.tasks[0].completedAt, null);
assert.ok(text(dashboard).includes("Reopened task"));
assert.ok(text(taskList).includes("Đang thực hiện"));
assert.ok(text(calendar).includes("Reopened task"));
const calendarLayer = await mount("src/components/calendar/TaskLayer.jsx", { tasks: store.tasks, currentWeek: new Date(`${today}T00:00:00`), dayCount: 1 });
assert.ok(text(calendarLayer).includes("Reopened task"));
assert.equal(calendarLayer.root.findByType("a").props.href, "/task/task-1");
console.log("PASS native task link and live mutation propagation to Dashboard, Task List, Analytics and Task Detail; Calendar updates its task color and text from the same snapshot");

const schedule = await mount("src/components/dashboard/ScheduleCard.jsx", { tasks: store.tasks });
assert.ok(text(schedule).includes("Cả ngày") && text(schedule).includes("Noon"));
const eventButton = schedule.root.findAllByType("button").find(node => node.props["aria-label"] === "Mở lịch Noon");
await act(async () => eventButton.props.onClick());
assert.equal(schedule.root.findAllByType("dialog").length, 1, "reuses existing event details");
const cancelButton = schedule.root.findAllByType("button").find(node => node.children.join("") === "Hủy");
await act(async () => cancelButton.props.onClick());
await act(async () => { store.calendarEvents = []; fromCache = true; publish(); });
const emptySchedule = await mount("src/components/dashboard/ScheduleCard.jsx", { tasks: [] });
assert.ok(!text(emptySchedule).includes("Hôm nay chưa có lịch."));
assert.ok(text(emptySchedule).includes("Chưa xác nhận"));
await act(async () => { fromCache = false; publish(); });
assert.ok(text(emptySchedule).includes("Hôm nay chưa có lịch."));
for (const renderer of [card, dashboard, taskList, analytics, detail, calendar, calendarLayer, schedule, emptySchedule]) await act(async () => renderer.unmount());
assert.equal(listeners.size, 0);
console.log("PASS event detail reuse, cache/error versus true empty schedule, and subscription cleanup");

const serverDepsModule = await load("server/utils/aiActionFirestoreDeps.js"); await serverDepsModule.evaluate();
const serverDeps = serverDepsModule.namespace.createFirestoreActionDeps();
await serverDeps.updateTask("task-1", { status: "Completed" }, "owner");
assert.equal(store.tasks[0].completedAt, sentinel);
assert.equal(store.tasks[0].completed, true);
assert.equal(store.tasks[0].status, "Completed", "legacy AI readback status is preserved");
await serverDeps.updateTask("task-1", { description: "AI edit" }, "owner");
assert.equal(store.tasks[0].completedAt, sentinel);
await serverDeps.updateTask("task-1", { status: "To do", completed: false }, "owner");
assert.equal(store.tasks[0].completedAt, null);
store.tasks[0] = { ...store.tasks[0], status: "Hoàn thành", completed: true, completedAt: null };
await serverDeps.updateTask("task-1", { description: "Legacy AI edit" }, "owner");
await assert.rejects(serverDeps.updateTask("task-1", { title: "Wrong owner" }, "another-owner"), /FORBIDDEN/);
assert.equal(store.tasks[0].completedAt, null);
console.log("PASS server Firestore transactions record completion, preserve timestamps on edits and avoid legacy backfill");

const suggestionsLoading = await mount("src/components/dashboard/AISuggestionCard.jsx", { loading: true, tasks: [scheduledTask] });
assert.ok(text(suggestionsLoading).includes("Đang tải dữ liệu"));
assert.ok(!text(suggestionsLoading).includes("Ưu tiên xử lý"));
let retried = false;
const suggestionsError = await mount("src/components/dashboard/AISuggestionCard.jsx", { error: "Offline", tasks: [scheduledTask], onRetry: () => { retried = true; } });
assert.ok(text(suggestionsError).includes("Chưa thể tạo gợi ý"));
assert.ok(!text(suggestionsError).includes("Xem thêm căn cứ"));
await act(async () => suggestionsError.root.findAllByType("button").find(node => node.children.join("") === "Thử lại").props.onClick());
assert.equal(retried, true);
const suggestionsEmpty = await mount("src/components/dashboard/AISuggestionCard.jsx", { tasks: [] });
assert.ok(text(suggestionsEmpty).includes("Chưa có công việc để gợi ý"));
assert.ok(!text(suggestionsEmpty).includes("Không có việc gấp"));
const suggestionsFull = await mount("src/components/dashboard/AISuggestionCard.jsx", { tasks: [{ ...scheduledTask, startDate: today, deadline: today }] });
assert.ok(text(suggestionsFull).includes("Theo quy tắc từ dữ liệu công việc"));
assert.equal(suggestionsFull.root.findAllByType("details").length, 1);
assert.ok(suggestionsFull.root.findAllByType("a").some(node => node.props.href === "/chat"));
const suggestionsOldStart = await mount("src/components/dashboard/AISuggestionCard.jsx", { tasks: [{ id: "old-start", status: "todo", startDate: "2000-01-01" }] });
assert.ok(text(suggestionsOldStart).includes("Cần rà lại kế hoạch"));
for (const renderer of [suggestionsLoading, suggestionsError, suggestionsEmpty, suggestionsFull, suggestionsOldStart]) await act(async () => renderer.unmount());
console.log("PASS truthful rule-based suggestions: loading, sync error/retry, empty, expandable rationale and active tasks with past start dates");

const { uiLabel } = await import("../src/utils/uiLabels.js");
assert.equal(uiLabel("General"), "Chung");
assert.equal(uiLabel("In Progress"), "Đang thực hiện");
assert.equal(uiLabel("Nội dung tự nhập"), "Nội dung tự nhập");
assert.equal(uiLabel("constructor"), "constructor");
assert.equal(uiLabel("toString"), "toString");
let selectedCategory;
const selectRenderer = await mount("src/components/createTask/FormSelect.jsx", { label: "Danh mục", value: "General", options: ["General", "Study"], onChange: event => { selectedCategory = event.target.value; } });
assert.deepEqual(selectRenderer.root.findAllByType("option").map(node => node.props.value), ["General", "Study"]);
assert.deepEqual(selectRenderer.root.findAllByType("option").map(node => node.children.join("")), ["Chung", "Học tập"]);
await act(async () => selectRenderer.root.findByType("select").props.onChange({ target: { value: "Study" } }));
assert.equal(selectedCategory, "Study", "translation changes the label, never the submitted value");
const badgeRenderer = await mount("src/components/taskDetail/TaskHeader.jsx", { task: { title: "Original title", status: "Completed", priority: "High" } });
assert.ok(text(badgeRenderer).includes("Đã hoàn thành"));
assert.ok(text(badgeRenderer).includes("Cao"));
const emptyBadgeRenderer = await mount("src/components/taskDetail/TaskHeader.jsx", { task: { title: "Waiting", status: "Pending" } });
assert.ok(text(emptyBadgeRenderer).includes("Đang chờ"));
for (const renderer of [selectRenderer, badgeRenderer, emptyBadgeRenderer]) await act(async () => renderer.unmount());
const tokens = await fs.readFile("src/styles/tokens.css", "utf8");
const token = name => tokens.match(new RegExp(`${name}: (#[0-9a-f]{6})`))[1];
const luminance = hex => hex.slice(1).match(/../g).map(channel => parseInt(channel, 16) / 255).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4).reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0);
for (const name of ["--app-primary", "--app-danger", "--app-success"]) assert.ok(1.05 / (luminance(token(name)) + .05) >= 4.5, `${name} must have readable white button text`);
const { UI_BREAKPOINTS } = await import("../src/utils/uiTokens.js");
const globalStyles = await fs.readFile("src/styles/global.css", "utf8");
assert.ok(globalStyles.includes(`@media (max-width: ${UI_BREAKPOINTS.navigation - 1}px)`));
assert.ok(dashboardStyles.includes(`@container dashboard (min-width: ${UI_BREAKPOINTS.dashboardColumns}px)`));
console.log("PASS translated option labels preserve stored values; shared badges, action contrast and navigation breakpoint contract");
