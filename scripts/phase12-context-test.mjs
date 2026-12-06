import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { reasoningGate, selectConversationHistory, documentQuery, documentRetrievalQuery, isSingleTaskRequest } from "../src/utils/intentRouting.js";
import { buildSelectiveChatContext, contextBytes } from "../src/utils/productivityContext.js";
import { needsPersonalContext } from "../src/utils/chatRoutingPolicy.js";

const dataset = JSON.parse(await fs.readFile("scripts/fixtures/phase12-benchmark.json", "utf8"));
const labeled = dataset.cases.filter(test => test.expected.route);
const python = spawnSync(path.resolve("ai-service/.venv/Scripts/python.exe"), ["-X", "utf8", "-c",
  "import json,sys;sys.path.insert(0,'ai-service');from ai.routing_policy import requires_ai_reasoning;print(json.dumps([requires_ai_reasoning(m) for m in json.load(sys.stdin)]))"],
{ input: JSON.stringify(labeled.map(test => test.input.message)), encoding: "utf8" });
assert.equal(python.status, 0, python.stderr);
const pythonGates = JSON.parse(python.stdout);
const differences = labeled.flatMap((test, index) => reasoningGate(test.input.message) === pythonGates[index] ? [] : [{ id: test.id, message: test.input.message }]);
assert.deepEqual(differences, []);

const results = [];
assert.equal(isSingleTaskRequest('Tôi muốn tạo đúng một công việc tên Ôn thi.'), true);
assert.equal(isSingleTaskRequest('Tạo ba công việc.'), false);
for (const test of dataset.cases.filter(test => test.group === "multiturn")) {
  const selected = selectConversationHistory(test.input.message, test.input.history);
  const anchor = test.turns.includes('Bây giờ đổi chủ đề: giải thích TCP.') ? test.turns.at(-2) : test.turns[0];
  assert.ok(selected.some(item => item.content === anchor), test.id);
  assert.ok(selected.length <= 6, test.id);
  const request = buildSelectiveChatContext({ ...test.input, tasks: [{ id: "private", title: "Ôn tập", userId: "a" }],
    userId: "a", now: new Date("2026-12-06T01:00:00Z") });
  assert.ok(contextBytes(request) <= 18000);
  results.push({ id: test.id, status: "Passed", scope: "Bounded synthetic history selection; NOT LLM continuity score", inputTurns: test.turns.length, selectedMessages: selected.length });
}
const tasks = [{ id: "private", title: "Học Pomodoro", description: "PRIVATE_TASK_DESCRIPTION", userId: "a" }];
for (const message of ["Giải thích phương pháp Pomodoro.", "So sánh deadline và thời lượng công việc.", "PDF là gì?"]) {
  const request = buildSelectiveChatContext({ message, tasks, userId: "a", history: [] });
  assert.deepEqual(request.tasks, []);
  assert.equal(needsPersonalContext(message), false);
  assert.equal(documentQuery(message), false);
}
const history = [{ role: "user", content: "Tóm tắt tài liệu ML.pdf." }, { role: "assistant", content: "Một đoạn trích tổng hợp." }];
assert.equal(documentQuery("Nói rõ hơn.", history), true);
assert.match(documentRetrievalQuery("Nói rõ hơn.", history), /ML\.pdf/);
assert.equal(documentQuery("Bây giờ giải thích TCP.", history), false);
const directory = `artifacts/phase12.local/context-${Date.now()}`;
await fs.mkdir(directory, { recursive: true });
await fs.writeFile(`${directory}/report.json`, JSON.stringify({ contextCases: results, gateParityCases: labeled.length,
  documentedDifferences: differences, constraints: "No provider, database or secrets used" }, null, 2));
console.log(`PASS ${results.length} synthetic multi-turn context selections, bounded payload, independent knowledge privacy, document follow-up and ${labeled.length} browser/server gate comparisons`);
