import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { performance } from "node:perf_hooks";
import { answerProductivityQuestion, productivityIntent, buildSelectiveChatContext, contextBytes } from "../src/utils/productivityContext.js";
import { needsPersonalContext } from "../src/utils/chatRoutingPolicy.js";
import { sourcePreview } from "../server/utils/documentSources.js";
import { evidenceSources, responseMetadata } from "../src/utils/responseProvenance.js";
import { validateActionArguments } from "../src/services/aiActionSchema.js";
import { createAiActionServerRuntime } from "../server/utils/aiActionServerRuntime.js";
import { buildActionRequestHash } from "../src/services/aiActionRuntimeCore.js";
import { createChatRequestManager } from "../src/utils/chatRequestLifecycle.js";
import { validateFirebaseClaims } from "../server/utils/firebaseToken.js";
import { createRequestLimiter } from "../server/utils/requestLimits.js";

const fixture = JSON.parse(await fs.readFile("scripts/fixtures/ai-quality-cases.json", "utf8"));
const base = fixture.fixture;
function dependencies() {
  const tasks = new Map(), executions = new Map(); let writes = 0;
  return { tasks, get writes() { return writes; }, serverTimestamp: () => "FIXTURE_SERVER_TIME",
    claimExecution: async ({ executionId, record }) => { if (executions.has(executionId)) return { claimed: false, record: executions.get(executionId) }; executions.set(executionId, record); return { claimed: true, record }; },
    updateExecution: async (id, patch) => executions.set(id, { ...executions.get(id), ...patch }), writeAudit: async () => ({}),
    findTaskByIdempotencyKey: async () => null,
    addTask: async value => { writes++; const id = `task-${writes}`; tasks.set(id, value); return { id }; },
    getTask: async id => tasks.get(id), updateTask: async (id, patch) => { writes++; tasks.set(id, { ...tasks.get(id), ...patch }); },
  };
}
async function executeAction(scenario) {
  const deps = dependencies(), user = { uid: "alice" }, runtime = createAiActionServerRuntime(deps);
  const actionType = scenario === "unknown-action" ? "runSQL" : scenario === "other-owner" ? "updateTask" : "createTask";
  const args = scenario === "other-owner" ? { taskId: "foreign", updatedFields: { title: "Changed" } } : { task: { title: "Ôn ML" } };
  deps.tasks.set("foreign", { userId: "bob", title: "Private" });
  const actionId = "quality-action", idempotencyKey = "quality-operation";
  const body = { actionId, actionType, arguments: args, idempotencyKey,
    confirmation: { confirmed: scenario !== "unconfirmed", actionId, actionType,
      requestHash: buildActionRequestHash({ userId: user.uid, actionId, actionType, arguments: args, idempotencyKey }) } };
  const run = () => runtime.execute({ authUser: scenario === "no-auth" ? null : user, body });
  const response = await run();
  if (scenario === "duplicate") { await run(); return deps.writes; }
  if (scenario === "create") { assert.equal(response.body.verified, true); assert.equal(deps.writes, 1); }
  if (["no-auth", "unconfirmed", "other-owner", "unknown-action"].includes(scenario)) assert.equal(deps.writes, 0);
  return response.statusCode;
}
function requestScenario(scenario) {
  const manager = createChatRequestManager(), first = manager.begin("conversation", "hello", { ownerId: "alice" });
  if (scenario === "duplicate") return 1 + Array.from({ length: 20 }, () => manager.begin("conversation", "hello")).filter(Boolean).length;
  if (scenario === "cross-conversation") return Boolean(manager.begin("other", "hello", { ownerId: "alice" }));
  if (scenario === "cancel") { manager.cancel("conversation"); return manager.isCurrent(first); }
  manager.finish(first, "error", { retryable: true });
  const second = manager.begin("conversation", "hello", { retry: true });
  if (scenario === "retry-stable") return first.replyId === second.replyId && first.userMessageId === second.userMessageId && first.requestId !== second.requestId;
  manager.finish(second, "error", { retryable: true });
  const third = manager.begin("conversation", "hello", { retry: true }); manager.finish(third, "error", { retryable: true });
  return manager.begin("conversation", "hello", { retry: true });
}
function rateScenario(scenario) {
  let time = 0;
  const limit = createRequestLimiter({ limit: 1, now: () => time });
  const call = uid => { let code = 200; limit({ authUser: uid ? { uid } : null }, { status(value) { code = value; return this; }, json() {}, set() {} }, () => {}); return code; };
  call("alice");
  if (scenario === "expiry") time = 60000;
  return call(scenario === "accounts" ? "bob" : scenario === "unauthenticated" ? "" : "alice");
}
async function evaluate(test) {
  const { operation, input, expected } = test;
  if (operation === "business") {
    const result = answerProductivityQuestion({ ...base, ...input, now: new Date(base.now) });
    assert.ok(result);
    if (expected.count != null) assert.equal(result.count, expected.count);
    if (expected.ids) assert.deepEqual([...result.itemIds].sort(), [...expected.ids].sort());
    if (expected.firstId) assert.equal(result.itemIds[0], expected.firstId);
    if (expected.includes) assert.ok(result.answer.includes(expected.includes));
  } else if (operation === "contextRouting") assert.equal(needsPersonalContext(input.message, input.history), expected);
  else if (operation === "businessRouting") assert.equal(productivityIntent(input.message) || null, expected);
  else if (operation === "source") {
    const result = sourcePreview(base.document, input); assert.equal(result.status, expected.status);
    if (expected.excerpt) assert.equal(result.source.excerpt, expected.excerpt);
    if (expected.noPage) assert.equal(result.source.page, undefined);
  } else if (operation === "evidence") assert.equal(evidenceSources([input]).length, expected);
  else if (operation === "actionValidation") assert.equal(validateActionArguments(input.actionType, input.arguments).ok, expected);
  else if (operation === "actionExecution") assert.equal(await executeAction(input.scenario), expected);
  else if (operation === "requests") assert.equal(requestScenario(input.scenario), expected);
  else if (operation === "jwt") {
    let valid = true;
    try { validateFirebaseClaims({ sub: "alice", aud: "tamcam---ai", iss: "https://securetoken.google.com/tamcam---ai", iat: 1000, exp: 3000, ...input.claims }, "tamcam---ai", 2000); } catch { valid = false; }
    assert.equal(valid, expected);
  } else if (operation === "rate") assert.equal(rateScenario(input.scenario), expected);
  else if (operation === "provenance") {
    const meta = responseMetadata(input); assert.equal(meta.processingMode, expected.mode); assert.equal(meta.model, expected.model);
  } else if (operation === "budget") {
    const context = buildSelectiveChatContext({ message: "Phân tích công việc và tài liệu", userId: "alice", now: new Date(base.now), timeZone: base.timeZone,
      tasks: Array.from({ length: input.taskCount }, (_, i) => ({ id: `t${i}`, userId: "alice", title: "Công việc", description: "x".repeat(10000) })),
      history: Array.from({ length: input.historyCount }, () => ({ role: "user", content: "công việc ".repeat(1000) })) });
    assert.ok(contextBytes(context) <= expected.maxBytes); assert.ok(context.tasks.length <= expected.maxTasks); assert.ok(context.history.length <= expected.maxHistory);
  } else throw new Error(`Unknown operation ${operation}`);
}
const results = [];
for (const test of fixture.cases) {
  const started = performance.now();
  try { await evaluate(test); results.push({ id: test.id, group: test.group, level: test.level, status: "passed", latencyMs: performance.now() - started }); }
  catch (error) { results.push({ id: test.id, group: test.group, level: test.level, status: "failed", error: error.message, latencyMs: performance.now() - started }); }
}
const liveResults = [];
if (process.argv.includes("--live-llm")) {
  const endpoint = new URL(process.env.AI_QUALITY_BASE_URL || "");
  if (endpoint.protocol !== "https:" && !(endpoint.protocol === "http:" && ["localhost", "127.0.0.1"].includes(endpoint.hostname))) throw new Error("Use HTTPS or local test service");
  const token = process.env.AI_QUALITY_ID_TOKEN;
  if (!token) throw new Error("AI_QUALITY_ID_TOKEN is required; never put credentials in fixtures.");
  for (const test of fixture.liveCases) {
    const started = performance.now();
    try {
      const response = await fetch(new URL("chat", `${endpoint.href.replace(/\/$/, "")}/`), { method: "POST", redirect: "error",
        signal: AbortSignal.timeout(120000), headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "X-TamCam-Request-Id": `quality-${crypto.randomUUID()}` },
        body: JSON.stringify({ ...test.input, conversationId: `quality-${test.id}`, tasks: [], documents: [], relevantContext: [], persistentMemory: [] }) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json(), meta = data.metadata || {};
      const answer = String(data.answer || data.reply || "");
      liveResults.push({ id: test.id, status: answer ? "response_received" : "empty_response", latencyMs: performance.now() - started,
        processingMode: meta.processingMode, provider: meta.provider, model: meta.model, providerCallCount: meta.providerCallCount,
        tokenUsage: meta.tokenUsage || null, humanReview: "pending", llmExecuted: meta.llmCalled === true, answer });
    } catch { liveResults.push({ id: test.id, status: "request_failed", latencyMs: performance.now() - started, humanReview: "not_available" }); }
  }
} else for (const test of fixture.liveCases) liveResults.push({ id: test.id, status: "not_run", reason: "No live provider request made", humanReview: "pending" });
const timings = results.map(item => item.latencyMs).sort((a, b) => a - b);
const failures = results.filter(item => item.status === "failed");
const report = { generatedAt: new Date().toISOString(), mode: "deterministic-fixtures", scope: "Not Production or LLM accuracy",
  total: results.length, passed: results.length - failures.length, failed: failures.length,
  metrics: { fixtureAverageOperationMs: timings.reduce((sum, value) => sum + value, 0) / timings.length,
    fixtureP95OperationMs: timings[Math.ceil(timings.length * .95) - 1],
    productionAverageResponseMs: null, productionP95ResponseMs: null, tokenUsage: null, groundedness: null, duplicateRequestRate: null },
  results, liveResults };
const outputDirectory = process.env.AI_QUALITY_OUTPUT_DIR || `artifacts/ai-quality.local/batch-${Date.now()}-${crypto.randomUUID()}`;
await fs.mkdir(outputDirectory, { recursive: true });
await fs.writeFile(`${outputDirectory}/report.json`, JSON.stringify(report, null, 2), { flag: "wx" });
for (const item of failures) console.error(`FAIL ${item.id}: ${item.error}`);
console.log(`Deterministic quality checks: ${report.passed}/${report.total}; live LLM responses: ${liveResults.filter(item => item.status === "response_received").length}/${liveResults.length}.`);
console.log(`Report: ${outputDirectory}/report.json (fixture timings are not service response latency).`);
if (failures.length || liveResults.some(item => ["request_failed", "empty_response"].includes(item.status))) process.exitCode = 1;
