// Explicit staging only. No production default, no admin SDK, no user-data sweep.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { buildActionRequestHash } from "../src/services/aiActionRuntimeCore.js";

const runId = `phase12-${randomUUID()}`;
const out = `artifacts/phase12.local/${runId}`;
await fs.mkdir(out, { recursive: true });
const report = { runId, status: "Blocked", scope: "Staging API smoke only; UI synchronization and full benchmark require separate execution", steps: [], cleanup: [] };
const required = ["PHASE12_STAGING_PROJECT_ID", "PHASE12_NODE_URL", "PHASE12_AI_URL", "PHASE12_TEST_UID", "PHASE12_ID_TOKEN", "PHASE12_OTHER_TEST_UID", "PHASE12_OTHER_ID_TOKEN"];
const missing = required.filter(key => !process.env[key]);
const save = () => fs.writeFile(`${out}/staging-report.json`, JSON.stringify(report, null, 2));
process.on("uncaughtException", async error => {
  report.status = "Failed"; report.errorType = error.name;
  await save(); console.error("Staging guard failed; inspect the sanitized report. No raw credential is logged."); process.exitCode = 1;
});
if (missing.length || !process.argv.includes("--run")) {
  report.reason = missing.length ? `Missing: ${missing.join(", ")}` : "Explicit --run required";
  await save(); console.log(`BLOCKED: ${report.reason}`); process.exit(2);
}
const project = process.env.PHASE12_STAGING_PROJECT_ID;
const node = new URL(process.env.PHASE12_NODE_URL), ai = new URL(process.env.PHASE12_AI_URL);
assert.notEqual(project, "tamcam---ai", "Production Firebase project is forbidden");
assert.match(project, /^[a-z][a-z0-9-]{4,61}[a-z0-9]$/);
for (const url of [node, ai]) {
  assert.ok(url.protocol === "https:" || ["localhost", "127.0.0.1"].includes(url.hostname));
  assert.ok(!["tamcamai.onrender.com", "tamcamai-1.onrender.com"].includes(url.hostname), "Production backend is forbidden");
  assert.ok(!url.username && !url.password && !url.search && !url.hash);
}
const token = process.env.PHASE12_ID_TOKEN, uid = process.env.PHASE12_TEST_UID;
const otherToken = process.env.PHASE12_OTHER_ID_TOKEN, otherUid = process.env.PHASE12_OTHER_TEST_UID;
assert.notEqual(uid, otherUid);
// Claim decoding is a guard only. Both backend services must verify the signatures.
for (const [value, owner] of [[token, uid], [otherToken, otherUid]]) {
  const claims = JSON.parse(Buffer.from(value.split(".")[1], "base64url"));
  assert.equal(claims.aud, project); assert.equal(claims.sub, owner);
  assert.equal(claims.iss, `https://securetoken.google.com/${project}`);
  assert.ok(claims.exp > Date.now() / 1000 + 120);
}
const db = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents`;
const created = [];
async function request(url, { body, form, method = body || form ? "POST" : "GET", status = 200, auth = token } = {}) {
  const response = await fetch(url, { method, headers: { ...(auth ? { Authorization: `Bearer ${auth}` } : {}), ...(body ? { "Content-Type": "application/json" } : {}) },
    body: form || (body ? JSON.stringify(body) : undefined), signal: AbortSignal.timeout(60000) });
  const data = response.status === 204 ? {} : await response.json();
  (report.requests ||= []).push({ endpoint: new URL(url).pathname, status: response.status,
    responseKind: data.errorKind || data.status, retrievalMode: data.retrievalMode || data.retrieval?.retrievalMode });
  assert.equal(response.status, status, `Unexpected status at ${new URL(url).pathname}`);
  return data;
}
const pass = name => report.steps.push({ name, status: "Passed" });
async function execute(actionType, args, key, confirmation = true) {
  const body = { actionId: `${runId}:${key}`, actionType, arguments: args, idempotencyKey: `${runId}:${key}` };
  body.confirmation = { confirmed: confirmation, actionId: body.actionId, actionType,
    requestHash: buildActionRequestHash({ userId: uid, ...body }) };
  return request(new URL("/api/ai-actions/execute", node), { body, status: confirmation ? 200 : 409 });
}
try {
  // Verify tokens on BOTH backends before the first test write.
  for (const auth of [token, otherToken]) {
    await request(new URL("/skills", ai), { auth });
    await request(new URL("/api/context/build", node), { auth, body: { message: "Tôi có bao nhiêu công việc?" } });
  }
  pass("Both services accept only isolated staging identities before writes");
  const file = await fs.readFile("scripts/fixtures/phase12-documents/assignment-v1.txt");
  const form = new FormData(); form.append("file", new Blob([file], { type: "text/plain" }), `${runId}.txt`);
  const upload = await request(new URL("/api/analyze-document?mode=extract", node), { form });
  assert.ok(upload.success && upload.documentChunks?.length);
  const documentId = `${runId}-doc`;
  const fields = { userId: { stringValue: uid }, fileName: { stringValue: `${runId}.txt` },
    text: { stringValue: file.toString("utf8") }, sourceHash: { stringValue: upload.sourceHash || runId },
    documentChunks: { arrayValue: { values: upload.documentChunks.map(chunk => ({ mapValue: { fields: {
      id: { stringValue: chunk.id }, text: { stringValue: chunk.text || chunk.content || "" },
    } } })) } } };
  await request(`${db}/documents/${documentId}`, { method: "PATCH", body: { fields } });
  created.push({ collection: "documents", id: documentId, auth: token, owner: uid });
  pass("Real upload, extraction and owner-scoped document persistence");
  const index = await request(new URL("/api/documents/reindex", node), { body: { documentId } });
  assert.equal(index.retrievalMode, "semantic");
  const search = await request(new URL("/api/documents/search", node), { body: { query: "Hạn nộp báo cáo cuối kỳ là ngày nào?", documentIds: [documentId], topK: 6 } });
  assert.equal(search.retrieval?.retrievalMode, "semantic");
  assert.ok(search.chunks?.some(chunk => chunk.documentId === documentId && /15\/12\/2026/.test(chunk.text)));
  pass("Real embedding and semantic retrieval, no lexical fallback accepted");
  const evidence = search.chunks.map((chunk, i) => ({ documentId: chunk.documentId, chunkId: chunk.id,
    sourceHash: chunk.metadata?.sourceHash, citationId: `S${i+1}`, text: chunk.text, fileName: chunk.fileName }));
  const answer = await request(new URL("/chat", ai), { body: { message: "Theo tài liệu, hạn nộp báo cáo cuối kỳ là ngày nào?", userId: uid,
    conversationId: runId, relevantContext: evidence } });
  assert.ok(answer.metadata?.providerCalls?.some(call => call.provider === "openai" && call.status === "succeeded"));
  assert.match(answer.answer || answer.reply, /15\/12\/2026/);
  assert.ok(answer.sources?.some(source => source.documentId === documentId));
  report.documentAnswer = { answer: answer.answer || answer.reply, metadata: answer.metadata, humanReview: "pending" };
  pass("Actual GPT-4o answer grounded in ingested source");
  const source = answer.sources.find(source => source.documentId === documentId);
  const preview = await request(new URL('/api/documents/source',node), {body:{documentId,chunkId:source.chunkId,sourceHash:source.sourceHash}});
  assert.match(preview.source.excerpt,/15\/12\/2026/);
  assert.equal(preview.source.originalAvailable,false);
  await request(new URL('/api/documents/source',node), {body:{documentId,chunkId:source.chunkId,sourceHash:source.sourceHash},auth:otherToken,status:404});
  pass('Real canonical source preview and cross-user preview denial');
  await request(`${db}/documents/${documentId}`, { status: 403, auth: otherToken });
  pass("Firestore Rules deny cross-user source read");
  const taskArgs = { task: { title: runId, description: "Synthetic staging-only task" } };
  const pending = await execute("createTask", taskArgs, "task", false);
  assert.equal(pending.status, "confirmation_required");
  const result = await execute("createTask", taskArgs, "task");
  assert.ok(result.ok && result.verified && result.resourceId);
  created.push({ collection: "tasks", id: result.resourceId, auth: token, owner: uid });
  const repeat = await execute("createTask", taskArgs, "task");
  assert.equal(repeat.resourceId, result.resourceId);
  const record = await request(`${db}/tasks/${result.resourceId}`);
  assert.equal(record.fields.userId.stringValue, uid);
  await request(`${db}/tasks/${result.resourceId}`, { status: 403, auth: otherToken });
  pass("Confirmation, real task write/readback, repeated confirmation and cross-user isolation");
  const newDeadline = new Date(Date.now()+86400000).toISOString().slice(0,10);
  const updated = await execute('updateTask',{taskId:result.resourceId,updatedFields:{deadline:newDeadline}},'deadline');
  assert.ok(updated.verified);
  assert.equal((await request(`${db}/tasks/${result.resourceId}`)).fields.deadline.stringValue,newDeadline);
  const completed = await execute('updateTask',{taskId:result.resourceId,updatedFields:{status:'Completed',completed:true}},'complete');
  assert.ok(completed.verified);
  assert.ok((await request(`${db}/tasks/${result.resourceId}`)).fields.completedAt);
  pass('Real task deadline and completion updates store an actual completion timestamp');
  const eventArgs={event:{title:runId,startDate:'2030-01-02',endDate:'2030-01-02',startTime:'10:00',endTime:'11:00',timezone:'Asia/Ho_Chi_Minh'}};
  const event=await execute('createCalendarEvent',eventArgs,'event');
  assert.ok(event.ok&&event.verified&&event.resourceId);
  created.push({collection:'calendarEvents',id:event.resourceId,auth:token,owner:uid});
  const repeatedEvent=await execute('createCalendarEvent',eventArgs,'event');
  assert.equal(repeatedEvent.resourceId,event.resourceId);
  assert.equal((await request(`${db}/calendarEvents/${event.resourceId}`)).fields.userId.stringValue,uid);
  await request(`${db}/calendarEvents/${event.resourceId}`,{status:403,auth:otherToken});
  pass('Real calendar creation, readback, duplicate prevention and cross-user denial');
  if(process.env.PHASE12_RETAIN_TEST_DOCUMENTS==='1')created.splice(created.findIndex(item=>item.collection==='documents'),1);
  report.status = "Partially Completed";
  report.remaining = ["Original file storage is not implemented; full storage pipeline is Blocked", "Source preview UI", "Calendar/action fault injection and five-screen sync", "Retrieval metrics across annotated multi-document corpus", "Human review"];
} catch (error) {
  report.status = "Failed"; report.errorType = error.name; process.exitCode = 1;
  report.assertion = { actual: typeof error.actual === 'number' || typeof error.actual === 'string' ? String(error.actual).slice(0,80) : undefined,
    expected: typeof error.expected === 'number' || typeof error.expected === 'string' ? String(error.expected).slice(0,80) : undefined };
} finally {
  for (const resource of created.reverse()) {
    try {
      const record = await request(`${db}/${resource.collection}/${resource.id}`, { auth: resource.auth });
      assert.equal(record.fields.userId.stringValue, resource.owner);
      if (resource.collection === 'documents') assert.ok(record.fields.fileName.stringValue.startsWith(runId));
      else assert.equal(record.fields.title.stringValue, runId);
      await request(`${db}/${resource.collection}/${resource.id}`, { method: "DELETE", auth: resource.auth });
      report.cleanup.push({ collection: resource.collection, id: resource.id, status: "Passed" });
    } catch { report.cleanup.push({ collection: resource.collection, id: resource.id, status: "Failed" }); process.exitCode = 1; }
  }
  report.vectorCleanup = "No admin sweep. Inspect staging vectors by run-scoped documentId; document removal makes stale sources inaccessible.";
  await save(); console.log(JSON.stringify({ status: report.status, steps: report.steps.length, output: out }));
}
