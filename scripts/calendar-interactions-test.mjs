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
  "lucide-react": { ChevronLeft: () => null, ChevronRight: () => null },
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
  const module = new vm.SourceTextModule(filename.endsWith(".json") ? `export default ${source}` : source, { identifier: filename });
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
async function mount(name, props, exportName = "default") {
  const module = await load(`src/components/calendar/${name}.jsx`);
  await module.evaluate();
  let renderer;
  await act(async () => {
    renderer = create(React.createElement(module.namespace[exportName], props), {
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

// New views must preserve real dates and original event records.
const util = await load("src/utils/calendarViewUtils.js");
await util.evaluate();
const { shiftCalendarDate, initialCalendarScroll, itemsForDate } = util.namespace;
const nextMonth = shiftCalendarDate(new Date(2028, 0, 31), "month", 1);
assert.equal(nextMonth.getMonth(), 1);
assert.equal(nextMonth.getDate(), 29);
assert.equal(shiftCalendarDate(new Date(2026, 11, 31), "day", 1).getFullYear(), 2027);
assert.equal(initialCalendarScroll(new Date(2026, 11, 3), 1), 420);
assert.equal(initialCalendarScroll(new Date(2026, 11, 3), 1, [{startDate:"2026-12-03", startTime:"06:30"}]), 330);
assert.equal(itemsForDate("2027-01-01", [], [event])[0].startTime, "00:00");
renderer = await mount("TaskLayer", { currentWeek: new Date(2026, 11, 30), dayCount: 1, events: [event], onOpenEvent: value => { chosen = value; } });
assert.equal(renderer.root.findAllByType("button").length, 1);
assert.ok(renderer.root.findByType("button").props.style.width.includes("100%"), "day view uses the full date column");
await act(async () => button(renderer, "Mở lịch Multi-day").props.onClick());
assert.equal(chosen, event);
await act(async () => renderer.unmount());
renderer = await mount("GridLines", {currentWeek:new Date(2026,11,30),dayCount:1,onCreate:(...value)=>{chosen=value;}});
assert.equal(renderer.root.findAllByType("button").length,24);
await act(async()=>button(renderer,"Tạo lịch 2026-12-30 08:00").props.onClick());
assert.deepEqual(chosen,["2026-12-30","08:00"]);
await act(async()=>renderer.unmount());
renderer = await mount("CalendarDateViews", {selectedDate:new Date(2028,1,10),tasks:[],events:[],onSelectDay:date=>{chosen=date;},onCreate(){},onOpenEvent(){}}, "MonthView");
assert.ok(button(renderer,"Xem ngày 2028-02-29"));
await act(async()=>button(renderer,"Xem ngày 2028-02-29").props.onClick());
assert.equal(chosen.getDate(),29);
await act(async()=>renderer.unmount());
renderer = await mount("CalendarDateViews", {currentWeek:new Date(2026,11,27),tasks:[],events:[event],onCreate(){},onOpenEvent:value=>{chosen=value;}}, "AgendaView");
assert.equal(renderer.root.findAllByType("button").filter(node=>node.props["aria-label"]==="Mở lịch Multi-day").length,4);
await act(async()=>button(renderer,"Mở lịch Multi-day").props.onClick());
assert.equal(chosen,event);
await act(async()=>renderer.unmount());
console.log("PASS day slots and full-width items, leap-month navigation, early-event scrolling, month selection and cross-year agenda events");
globalThis.document = { addEventListener() {}, removeEventListener() {} };
const clockDate = new Date();
renderer = await mount("CurrentTimeLine", {currentWeek:new Date(clockDate.getFullYear(),clockDate.getMonth(),clockDate.getDate()),dayCount:1});
assert.equal(renderer.root.findByProps({role:"img"}).props.style.left,"0%");
assert.equal(renderer.root.findByProps({role:"img"}).props.style.width,"100%");
assert.match(renderer.root.findByProps({role:"img"}).props["aria-label"],/Giờ hiện tại/);
await act(async()=>renderer.unmount());
renderer = await mount("CurrentTimeLine", {currentWeek:new Date(clockDate.getFullYear(),clockDate.getMonth(),clockDate.getDate()-1),dayCount:1});
assert.equal(renderer.toJSON(),null,"no current-time indicator on another date");
await act(async()=>renderer.unmount());
console.log("PASS current-time indicator covers today's day column only and hides on other dates");
renderer = await mount("MobileWeekStrip", {selectedDate:new Date(2027,0,1),onSelectDate:date=>{chosen=date;},onMoveWeek:direction=>{chosen=direction;}});
const stripDates = renderer.root.findAllByType("button").filter(node=>node.props["aria-label"]?.startsWith("Chọn ngày trên dải"));
assert.equal(stripDates.length,7);
assert.equal(stripDates[0].props["aria-label"],"Chọn ngày trên dải 2026-12-28");
assert.equal(stripDates[6].props["aria-label"],"Chọn ngày trên dải 2027-01-03");
await act(async()=>button(renderer,"Chọn ngày trên dải 2026-12-31").props.onClick());
assert.equal(chosen.getFullYear(),2026); assert.equal(chosen.getDate(),31);
await act(async()=>button(renderer,"Dải ngày: tuần sau").props.onClick());
assert.equal(chosen,1);
await act(async()=>renderer.unmount());
console.log("PASS mobile Monday-first strip crosses year boundary and forwards date/week actions");