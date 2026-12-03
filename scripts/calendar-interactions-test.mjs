import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import * as React from "react";
import * as jsxRuntime from "react/jsx-runtime";
import { act, create } from "react-test-renderer";
import { transformWithOxc } from "vite";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const calls = [];
let nextResult = () => Promise.resolve({ ok: true, verified: true });
const mocks = {
  react: React,
  "react/jsx-runtime": jsxRuntime,
  "react-router-dom": { Link: ({ to, children, ...props }) => React.createElement("a", { href: to, ...props }, children) },
  firebase: { auth: { currentUser: { uid: "calendar-owner" } } },
  actions: Object.fromEntries(["create", "update", "delete"].map((type) => [
    `${type}AiCalendarEventWithVerification`, async (args) => { calls.push({ type, args }); return nextResult(); },
  ])),
};
const modules = new Map();
function synthetic(name, exports) {
  if (!modules.has(name)) modules.set(name, new vm.SyntheticModule(Object.keys(exports), function () {
    for (const [key, value] of Object.entries(exports)) this.setExport(key, value);
  }));
  return modules.get(name);
}
async function load(filename) {
  filename = path.resolve(filename);
  if (modules.has(filename)) return modules.get(filename);
  let source = await fs.readFile(filename, "utf8");
  if (filename.endsWith(".jsx")) source = (await transformWithOxc(source, filename, { jsx: { runtime: "automatic" } })).code;
  const module = new vm.SourceTextModule(source, { identifier: filename });
  modules.set(filename, module);
  await module.link(async (specifier, parent) => {
    if (mocks[specifier]) return synthetic(specifier, mocks[specifier]);
    if (specifier.endsWith("/firebase/firebase")) return synthetic("firebase", mocks.firebase);
    if (specifier.endsWith("/services/aiActionExecutor")) return synthetic("actions", mocks.actions);
    const resolved = path.resolve(path.dirname(parent.identifier), specifier);
    if (path.extname(resolved)) return load(resolved);
    try { await fs.access(`${resolved}.js`); return load(`${resolved}.js`); }
    catch { return load(`${resolved}.jsx`); }
  });
  return module;
}
async function mount(name, props) {
  const module = await load(`src/components/calendar/${name}.jsx`);
  await module.evaluate();
  let renderer;
  await act(async () => {
    renderer = create(React.createElement(module.namespace.default, props), {
      createNodeMock: (element) => element.type === "dialog" ? { showModal() {}, close() {} } : null,
    });
  });
  return renderer;
}
const button = (renderer, name) => renderer.root.findAllByType("button").find((node) => node.props["aria-label"] === name || node.children.join("") === name);
const text = (renderer) => JSON.stringify(renderer.toJSON());

let chosen;
let renderer = await mount("MiniCalendar", { selectedDate: new Date(2028, 1, 10), onSelectDate: (date) => { chosen = date; } });
assert.equal(renderer.root.findAllByType("button").filter((node) => node.props["aria-label"]?.startsWith("Chọn ngày")).length, 29);
await act(async () => button(renderer, "Tháng trước").props.onClick());
await act(async () => button(renderer, "Chọn ngày 2028-01-31").props.onClick());
assert.equal(chosen.getMonth(), 0);
assert.equal(chosen.getDate(), 31);
await act(async () => renderer.unmount());
console.log("PASS month navigation, leap year and date selection");

renderer = await mount("GridLines", { currentWeek: new Date(2026, 10, 29), onCreate: (...args) => { chosen = args; } });
await act(async () => button(renderer, "Tạo lịch 2026-12-03 09:00").props.onClick());
assert.deepEqual(chosen, ["2026-12-03", "09:00"]);
await act(async () => renderer.unmount());
console.log("PASS empty time slot sends the exact date and time");

const event = { id: "event-1", title: "Multi-day", startDate: "2026-12-30", endDate: "2027-01-02", startTime: "09:00", endTime: "10:00" };
renderer = await mount("TaskLayer", { currentWeek: new Date(2026, 11, 27), events: [event], onOpenEvent: (value) => { chosen = value; } });
assert.equal(renderer.root.findAllByType("button").length, 4, "multi-day events remain visible on every included day");
await act(async () => button(renderer, "Mở lịch Multi-day").props.onClick());
assert.equal(chosen, event);
assert.ok(renderer.root.findAllByType("button").every((node) => node.props.className.includes("pointer-events-auto")));
await act(async () => renderer.unmount());
console.log("PASS standalone event opens original record and spans year boundary");

const tasks = [
  { id: "a", title: "Actual task", startDate: "2026-12-03", status: "To do" },
  { id: "b", title: "Done task", startDate: "2026-12-03", completed: true },
  { id: "c", title: "Other date", startDate: "2026-12-04", completed: true },
];
renderer = await mount("PriorityCard", { tasks, selectedDate: new Date(2026, 11, 3) });
assert.ok(text(renderer).includes("Actual task"));
assert.ok(!text(renderer).includes("Done task") && !text(renderer).includes("Other date"));
assert.equal(renderer.root.findAllByType("a")[0].props.href, "/task/a");
await act(async () => renderer.unmount());
renderer = await mount("ProgressCard", { tasks, selectedDate: new Date(2026, 11, 3) });
assert.equal(renderer.root.findByProps({ role: "progressbar" }).props["aria-valuenow"], 50);
await act(async () => renderer.unmount());
console.log("PASS priorities, navigation and progress use actual selected-day tasks");

const draft = { title: "Review calendar", startDate: "2026-12-03", startTime: "09:00", endTime: "10:00" };
let closed = 0;
renderer = await mount("CalendarEventDialog", { event: draft, onClose: () => closed++ });
assert.equal(calls.length, 0, "opening review must not write");
let resolve;
nextResult = () => new Promise((done) => { resolve = done; });
await act(async () => {
  const form = renderer.root.findByType("form");
  form.props.onSubmit({ preventDefault() {} });
  form.props.onSubmit({ preventDefault() {} });
});
assert.equal(calls.length, 1, "double submit is guarded synchronously");
assert.equal(calls[0].args.confirmed, true);
assert.equal(calls[0].args.user.uid, "calendar-owner");
await act(async () => resolve({ ok: true, verified: true }));
assert.equal(closed, 1);
await act(async () => renderer.unmount());
nextResult = () => Promise.resolve({ ok: true, verified: true });
renderer = await mount("CalendarEventDialog", { event: { ...draft, id: "existing" }, onClose: () => closed++ });
await act(async () => button(renderer, "Xóa lịch").props.onClick());
assert.equal(calls.length, 1, "delete prompt must not write");
await act(async () => button(renderer, "Giữ lại").props.onClick());
assert.equal(calls.length, 1);
await act(async () => button(renderer, "Xóa lịch").props.onClick());
await act(async () => button(renderer, "Xác nhận xóa").props.onClick());
assert.equal(calls.at(-1).type, "delete");
assert.equal(calls.at(-1).args.eventId, "existing");
await act(async () => renderer.unmount());
renderer = await mount("CalendarEventDialog", { event: { ...draft, endTime: "08:00" }, onClose() {} });
const before = calls.length;
await act(async () => renderer.root.findByType("form").props.onSubmit({ preventDefault() {} }));
assert.equal(calls.length, before);
assert.ok(renderer.root.findByProps({ role: "alert" }));
await act(async () => renderer.unmount());
console.log("PASS calendar review, duplicate guard, explicit delete confirmation and invalid time rejection");
