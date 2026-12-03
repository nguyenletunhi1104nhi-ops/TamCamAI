// API integration against real AI, embeddings and Firestore. No mock fallback passes.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { buildActionRequestHash } from "../src/services/aiActionRuntimeCore.js";

for (const file of [".env.integration.local", "server/.env"]) {
  if (existsSync(file)) process.loadEnvFile(file);
}

const required = ["API_BASE_URL", "AI_SERVICE_BASE_URL", "FIREBASE_ID_TOKEN", "FIREBASE_TEST_UID"];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  console.error(`BLOCKED: missing ${missing.join(", ")}. See docs/REAL_SERVICE_TEST.md.`);
  process.exit(1);
}

const token = process.env.FIREBASE_ID_TOKEN;
const uid = process.env.FIREBASE_TEST_UID;
const nodeUrl = process.env.API_BASE_URL.replace(/\/+$/, "");
const aiUrl = process.env.AI_SERVICE_BASE_URL.replace(/\/+$/, "");
const runId = `tamcam-integration-${randomUUID()}`;
const marker = `TC${randomUUID().replaceAll("-", "").slice(0, 12)}`;
const documentId = runId;
let db;
let vectorStore;
let documentCreated = false;
let createdEventId = "";
const steps = [];
const report = { checkedAt: new Date().toISOString(), runId, primaryLanguage: "vi", steps };

async function request(url, { body, method = body ? "POST" : "GET", form, expected = 200 } = {}) {
  const response = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: form || (body ? JSON.stringify(body) : undefined),
    signal: AbortSignal.timeout(90000),
  });
  const data = await response.json();
  if (response.status !== expected) console.error(JSON.stringify({ diagnostic: "unexpected-http-status", endpoint: new URL(url).pathname,
    status: data.status, error: data.error, message: data.message, details: data.details }));
  assert.equal(response.status, expected, `Unexpected HTTP status at ${new URL(url).pathname}`);
  return data;
}

function pass(step) { steps.push(step); console.log(`PASS ${step}`); }

try {
  const anonymous = await fetch(`${aiUrl}/skills`, { signal: AbortSignal.timeout(15000) });
  assert.equal(anonymous.status, 401, "Deploy authenticated FastAPI before running integration tests");
  // The service verifies the signature before any Firestore write below.
  await request(`${aiUrl}/skills`);
  const claims = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
  assert.equal(claims.sub, uid, "Use an ID token for FIREBASE_TEST_UID");
  assert.equal(claims.aud, process.env.FIREBASE_PROJECT_ID || "tamcam---ai", "Firebase projects must match");
  const health = await request(`${nodeUrl}/api/health`);
  const rag = health.services?.semanticRag;
  assert.ok(rag?.embedding?.semantic && rag.embedding.configured, "Real semantic embedding provider required");
  assert.ok(rag?.vectorStore?.productionIndex, "Firestore native vector index required");
  report.embedding = { provider: rag.embedding.provider, model: rag.embedding.model, dimensions: rag.embedding.dimensions };
  report.vectorSearch = rag.vectorStore.searchMode;
  const probe = await request(`${aiUrl}/health?probe=ai`);
  assert.ok(probe.ai?.ok && probe.ai?.probe === "completed", "Real AI provider probe must succeed");
  const { getAdminFirestore, getFirebaseAdminApp } = await import("../server/utils/serverFirebase.js");
  const { createVectorStore } = await import("../server/utils/vectorStore.js");
  await getFirebaseAdminApp().options.credential.getAccessToken();
  db = getAdminFirestore();
  vectorStore = createVectorStore({ db });
  pass("real service prerequisites and authentication");

  const date = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  const text = `Báo cáo cuối cùng của dự án. Mã xác minh riêng của báo cáo cuối cùng là ${marker}. Nộp báo cáo ngày ${date} lúc 09:00. Rà soát báo cáo từ 09:00 đến 10:00 cùng ngày.`;
  const form = new FormData();
  form.append("file", new Blob([text], { type: "text/plain" }), `${runId}.txt`);
  const upload = await request(`${nodeUrl}/api/analyze-document`, { method: "POST", form });
  assert.equal(upload.success, true);
  assert.equal(upload.analysisSource, "ai-service", "Upload must reach FastAPI");
  assert.ok((upload.text || upload.documentText || upload.textPreview || "").includes(marker));
  await db.collection("documents").doc(documentId).set({
    userId: uid, fileName: `${runId}.txt`, text, textPreview: text,
    documentType: upload.documentType || "PROJECT_PLAN_DOCUMENT",
    documentChunks: upload.documentChunks || [],
    sourceHash: upload.sourceHash || runId,
    createdAt: new Date().toISOString(),
  });
  documentCreated = true;
  pass("upload and persisted document");

  const index = await request(`${nodeUrl}/api/documents/reindex`, { body: { documentId } });
  assert.equal(index.retrievalMode, "semantic", `Reindex must use real embeddings: ${index.status}`);
  pass("document reindex with real embeddings");
  const question = "Mã xác minh riêng của báo cáo cuối cùng là gì?";
  const search = await request(`${nodeUrl}/api/documents/search`, { body: { query: question, documentIds: [documentId] } });
  assert.equal(search.retrieval?.retrievalMode, "semantic", `Native vector retrieval failed: ${search.retrieval?.failure || "no failure details"}`);
  if (!search.retrieval?.evidenceSufficient) {
    const { createEmbeddingProvider } = await import("../server/utils/embeddingProvider.js");
    const queryVector = await createEmbeddingProvider().embedText(question);
    const raw = await vectorStore.search({ userId: uid, documentIds: [documentId], queryVector, topK: 3 });
    console.error(JSON.stringify({ diagnostic: "insufficient-semantic-evidence", candidates: search.retrieval?.vectorCandidatesLoaded,
      rawScores: raw.map((item) => ({ semanticScore: item.semanticScore, distance: item.vectorDistance })) }));
  }
  assert.ok(search.retrieval?.evidenceSufficient);
  assert.ok(search.chunks.some((chunk) => chunk.documentId === documentId && chunk.text.includes(marker)));
  const answer = await request(`${aiUrl}/chat`, { body: {
    message: question, userId: uid, conversationId: runId,
    tasks: [], documents: [{ id: documentId, fileName: `${runId}.txt`, textPreview: text }],
    relevantContext: search.chunks,
    retrievalStatus: search.retrieval,
  } });
  assert.ok(["openai", "groq", "gemini"].includes(answer.metadata?.provider), "Q&A must use a real AI provider");
  assert.ok(answer.metadata?.model && !answer.metadata.model.includes("local-fallback"));
  assert.ok(String(answer.answer || answer.reply || "").includes(marker), "Chat must answer from uploaded evidence");
  report.ai = { provider: answer.metadata.provider, model: answer.metadata.model };
  report.retrieval = { mode: search.retrieval.retrievalMode, evidenceSufficient: search.retrieval.evidenceSufficient,
    topScore: search.retrieval.chunks?.[0]?.score, topSemanticScore: search.retrieval.chunks?.[0]?.semanticScore };
  pass("real semantic retrieval and document Q&A");
  const noAnswer = await request(`${nodeUrl}/api/documents/search`, { body: {
    query: "Ai đã đoạt giải Nobel Vật lý năm 1901?", documentIds: [documentId],
  } });
  assert.equal(noAnswer.retrieval?.evidenceSufficient, false, "Unrelated questions must not pass the evidence gate");
  pass("real embedding no-answer evidence gate");

  const plan = await request(`${aiUrl}/chat`, { body: {
    message: `Tạo lịch ôn tập báo cáo ${marker} ngày ${date} từ 09:00 đến 10:00. Hãy đề xuất bản nháp để tôi duyệt.`,
    userId: uid, conversationId: runId, tasks: [], documents: [],
  } });
  const candidates = [
    ...(plan.calendarDrafts || []), ...(plan.suggestedTasks || []),
    ...(plan.calendarPlan?.events || []),
    ...(plan.structuredActions || []).flatMap((action) => action.arguments?.events || action.payload?.events || []),
    ...(plan.actionPlan?.actions || []).flatMap((action) => action.arguments?.events || action.payload?.events || []),
  ].map((item) => ({ ...item,
    startDate: item.startDate || item.start?.slice(0, 10),
    startTime: item.startTime || item.start?.slice(11, 16),
    endTime: item.endTime || item.end?.slice(11, 16),
  }));
  const draft = candidates.find((item) => item.startDate === date && item.startTime === "09:00" && item.endTime === "10:00");
  if (!draft) console.error(JSON.stringify({ diagnostic: "calendar-draft-mismatch", intent: plan.intent,
    candidateTimes: candidates.map((item) => ({ date: item.startDate, start: item.startTime, end: item.endTime })),
    reply: String(plan.answer || plan.reply || "").slice(0, 250) }));
  assert.ok(draft, "AI must propose a dated calendar/task draft; do not substitute a fabricated draft");
  const event = { ...draft, title: `${runId}: ${draft.title}`, startDate: date, endDate: date,
    startTime: "09:00", endTime: "10:00", timezone: "Asia/Ho_Chi_Minh" };
  const action = { actionId: `${runId}:create`, actionType: "createCalendarEvent",
    arguments: { event }, idempotencyKey: `${runId}:create` };
  const requestHash = buildActionRequestHash({ userId: uid, ...action });
  const pending = await request(`${nodeUrl}/api/ai-actions/execute`, { expected: 409, body: action });
  assert.equal(pending.status, "confirmation_required");
  assert.ok((await db.collection("calendarEvents").where("userId", "==", uid)
    .where("aiIdempotencyKey", "==", action.idempotencyKey).get()).empty, "No calendar write before approval");
  const approved = { ...action, confirmation: { confirmed: true, actionId: action.actionId, actionType: action.actionType, requestHash } };
  const created = await request(`${nodeUrl}/api/ai-actions/execute`, { body: approved });
  createdEventId = created.resourceId || "";
  assert.ok(created.ok && created.verified && createdEventId);
  assert.equal((await db.collection("calendarEvents").doc(createdEventId).get()).data()?.userId, uid);
  const repeated = await request(`${nodeUrl}/api/ai-actions/execute`, { body: approved });
  assert.equal(repeated.resourceId, createdEventId, "Retry must not create another calendar event");
  report.calendar = { verified: created.verified, retryReusesResource: repeated.resourceId === createdEventId };
  pass("review gate, confirmed calendar creation, readback and duplicate prevention");
  const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${claims.aud}/databases/(default)/documents/calendarEvents`;
  const ownEvent = await request(`${firestoreUrl}/${createdEventId}`);
  assert.equal(ownEvent.fields?.userId?.stringValue, uid, "Owner can read the created calendar event under live rules");
  const foreignProbe = db.collection("calendarEvents").doc(`${runId}-foreign-probe`);
  await foreignProbe.set({ userId: `${uid}-foreign-probe`, title: "Synthetic rule isolation probe" });
  try {
    await request(`${firestoreUrl}/${foreignProbe.id}`, { expected: 403 });
  } finally {
    await foreignProbe.delete();
  }
  report.calendar.ownerReadAllowed = true;
  report.calendar.otherOwnerReadDenied = true;
  pass("live Firestore rules allow owner reads and deny cross-user reads");
} catch (error) {
  console.error(`FAIL ${error.code || error.name}: ${String(error.message).replaceAll(token, "[redacted]").slice(0, 240)}`);
  process.exitCode = 1;
} finally {
  if (db) {
    try {
      // Only resources named by this run are removed; audit logs remain intact.
      const events = await db.collection("calendarEvents").where("userId", "==", uid)
        .where("aiIdempotencyKey", "==", `${runId}:create`).get();
      for (const event of events.docs) await event.ref.delete();
      if (documentCreated) {
        await vectorStore.deleteDocument({ userId: uid, documentId });
        await db.collection("documents").doc(documentId).delete();
      }
      pass("test document, vectors and calendar cleanup");
    } catch {
      console.error(`FAIL cleanup: inspect resources with run ID ${runId}`);
      process.exitCode = 1;
    }
  }
}
report.success = !process.exitCode;
mkdirSync("artifacts/integration.local", { recursive: true });
writeFileSync("artifacts/integration.local/api-result.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify({ runId, passedSteps: steps, success: report.success }));
