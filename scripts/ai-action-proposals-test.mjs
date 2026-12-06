import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { validateActionArguments, proposalsForMessage } from "../src/services/aiActionSchema.js";
import { buildActionRequestHash } from "../src/services/aiActionRuntimeCore.js";
import { createAiActionServerRuntime } from "../server/utils/aiActionServerRuntime.js";
import { calendarEventsOverlap } from "../src/utils/internalCalendarUtils.js";

for (const args of [{ task: [] }, { task: { title: { value: "bad" } } }, { task: { title: "A", completed: "true" } }, { task: { title: "A", checklist: [{ title: "B", completed: "false" }] } }, { task: { title: "A", timezone: "invalid/zone" } }]) assert.equal(validateActionArguments("createTask", args).ok, false);
assert.equal(validateActionArguments("updateTask", { taskId: "other/path", updatedFields: { title: "A" } }).ok, false);
assert.equal(validateActionArguments("runSQL", {}).ok, false);
const event = { title: "Học", startDate: "2027-01-05", endDate: "2027-01-05", startTime: "08:00", endTime: "09:00", timezone: "Asia/Ho_Chi_Minh" };
assert.equal(validateActionArguments("createCalendarEvent", { event }).ok, true);
const proposals = proposalsForMessage({ id: "message-a", suggestedTasks: [{ title: "Đọc sách" }, { title: "Đọc sách" }], calendarDrafts: [event], calendarPlan: { events: [event] }, metadata: { sources: [{ citationId: "S1", fileName: "book.pdf" }] } });
assert.equal(proposals.length, 2); assert.ok(proposals.every(item => item.requiresConfirmation && item.sourceMessageId === "message-a"));
assert.equal(proposals[0].sources[0].fileName, "book.pdf");
assert.equal(proposalsForMessage({ id: "legacy-plan", calendarDrafts: [{ ...event, allDay: false, priority: "Trung bình", taskId: null }], calendarPlan: { events: [event] } }).length, 1);
assert.deepEqual(proposalsForMessage({ id: "x", requestStatus: "error", suggestedTasks: [{ title: "Bad" }] }), []);
assert.deepEqual(proposalsForMessage({ id: "x", actionProposals: [{ actionId: "bad", actionType: "runSQL", payload: {} }] }), []);
assert.equal(calendarEventsOverlap({ ...event, startDate: "2027-01-04", endDate: "2027-01-06", allDay: true }, event), true);
assert.equal(calendarEventsOverlap({ ...event, startTime: "01:00", endTime: "02:00", timezone: "UTC" }, event), true);
assert.equal(calendarEventsOverlap({ ...event, status: "Đã hủy" }, event), false);
console.log("PASS shared schema, legacy proposal adaptation, deduplication, source IDs and timezone/multi-day conflicts");

function dependencies() {
  const tasks = new Map(), events = new Map(), executions = new Map(); let writes = 0;
  return { tasks, events, executions, get writes() { return writes; }, serverTimestamp: () => "SERVER_TIME",
    claimExecution: async ({ executionId, record }) => { if (executions.has(executionId)) return { claimed: false, record: executions.get(executionId) }; executions.set(executionId, record); return { claimed: true, record }; },
    updateExecution: async (id, patch) => executions.set(id, { ...executions.get(id), ...patch }), writeAudit: async () => ({}),
    findTaskByIdempotencyKey: async () => null, findCalendarEventByIdempotencyKey: async () => null,
    addTask: async value => { writes += 1; const id = `task-${writes}`; tasks.set(id, value); return { id }; }, getTask: async id => tasks.get(id),
    updateTask: async (id, patch) => { writes += 1; tasks.set(id, { ...tasks.get(id), ...patch }); }, deleteTask: async id => { writes += 1; tasks.delete(id); },
    addCalendarEvent: async value => { writes += 1; const id = `event-${writes}`; events.set(id, value); return { id }; }, getCalendarEvent: async id => events.get(id),
    updateCalendarEvent: async (id, patch) => { writes += 1; events.set(id, { ...events.get(id), ...patch }); }, deleteCalendarEvent: async id => { writes += 1; events.delete(id); },
    queryCalendarEvents: async () => [...events.entries()].map(([id, value]) => ({ ...value, id })),
  };
}
const user = { uid: "owner" };
function body(actionType, args, key = "operation-a", confirmed = true) {
  const actionId = `action-${key}`;
  return { actionId, actionType, arguments: args, idempotencyKey: key,
    confirmation: { confirmed, actionId, actionType, requestHash: buildActionRequestHash({ userId: user.uid, actionId, actionType, arguments: args, idempotencyKey: key }) } };
}
const deps = dependencies(), runtime = createAiActionServerRuntime(deps);
const run = request => runtime.execute({ authUser: user, body: request });
const create = body("createTask", { task: { title: "Đọc sách", description: "Chương 1", priority: "Cao", injectedField: "DROP_ME", userId: "attacker", createdAt: "FAKE_TIME" } });
assert.equal((await run({ ...create, confirmation: {} })).statusCode, 409); assert.equal(deps.writes, 0);
const parallel = await Promise.all([run(create), run(create)]);
assert.equal(deps.writes, 1); assert.ok(parallel.some(result => result.body.verified === true));
const saved = [...deps.tasks.values()][0]; assert.equal(saved.userId, "owner"); assert.equal(saved.injectedField, undefined); assert.notEqual(saved.createdAt, "FAKE_TIME");
assert.equal((await run(create)).body.status, "duplicate");
assert.equal((await run(body("createTask", { task: { title: "Đổi nội dung" } }))).body.status, "idempotency_conflict");
assert.equal(deps.writes, 1);
const id = [...deps.tasks.keys()][0]; deps.tasks.set(id, { ...saved, description: "Changed by user" });
assert.equal((await run(create)).body.status, "verification_failed"); assert.equal(deps.writes, 1);
deps.tasks.set("foreign", { userId: "another-user", title: "Private" });
assert.equal((await run(body("updateTask", { taskId: "foreign", updatedFields: { title: "Hacked" } }, "foreign-update"))).statusCode, 403);
assert.equal((await run(body("createCalendarEvent", { event: { ...event, taskId: "foreign" } }, "foreign-link"))).statusCode, 403);
assert.equal(deps.writes, 1);
const calendarCreate = body("createCalendarEvent", { event }, "calendar-op");
await Promise.all([run(calendarCreate), run(calendarCreate)]);
assert.equal(deps.events.size, 1); assert.equal((await run(calendarCreate)).body.status, "duplicate");
assert.equal(deps.writes, 2);
const removal = body("deleteTask", { taskId: id }, "delete-op");
assert.equal((await run(removal)).body.verified, true); assert.equal((await run(removal)).body.status, "duplicate"); assert.equal(deps.writes, 3);
console.log("PASS backend: confirmation, concurrent deduplication, changed-payload conflict, fresh replay readback, ownership, field allowlist and calendar linked-task authorization");

const file = path.resolve("src/services/aiActionExecutor.js");
let source = (await fs.readFile(file, "utf8")).replaceAll("import.meta.env.VITE_API_BASE_URL", JSON.stringify("https://fixture.invalid"));
source = source.replace(/from\s+["']([^"']+)["']/g, (_, specifier) => `from ${JSON.stringify(new URL(path.extname(specifier) ? specifier : `${specifier}.js`, pathToFileURL(file)).href)}`);
const executor = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
const fetchOriginal = globalThis.fetch, requests = [];
try {
  globalThis.fetch = async (_url, options) => {
    const request = JSON.parse(options.body); requests.push(request);
    return new Response(JSON.stringify({ ok: false, verified: true, actionId: request.actionId, status: "execution_succeeded_audit_failed", resourceId: "created" }), { status: 500 });
  };
  const first = await executor.createAiTaskWithVerification({ user: { ...user, getIdToken: async () => "fixture-token" }, task: { title: "A" }, confirmed: true, operationId: "proposal-a" });
  await executor.createAiTaskWithVerification({ user: { ...user, getIdToken: async () => "fixture-token" }, task: { title: "A" }, confirmed: true, operationId: "proposal-a" });
  assert.equal(first.verified, true); assert.equal(first.status, "execution_succeeded_audit_failed");
  assert.equal(requests[0].idempotencyKey, requests[1].idempotencyKey); assert.equal(requests.length, 2);
} finally { globalThis.fetch = fetchOriginal; }
console.log("PASS actual executor: operation ID survives retry and verified-write/audit-failure survives non-2xx transport");
