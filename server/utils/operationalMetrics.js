import { AsyncLocalStorage } from "node:async_hooks";
import { performance } from "node:perf_hooks";

const requests = new AsyncLocalStorage();
export function recordEmbeddingAttempt() {
  const metrics = requests.getStore();
  if (metrics) metrics.embeddingApiCalls = (metrics.embeddingApiCalls || 0) + 1;
}
export function recordEmbeddingUsage(usage) {
  const metrics = requests.getStore();
  if (!metrics || !Number.isInteger(usage?.prompt_tokens) || usage.prompt_tokens < 0) return;
  metrics.embeddingReportedCalls = (metrics.embeddingReportedCalls || 0) + 1;
  metrics.embeddingInputTokens = (metrics.embeddingInputTokens || 0) + usage.prompt_tokens;
}
export async function observeDatabaseRead(operation) {
  const metrics = requests.getStore(), started = performance.now();
  if (metrics) metrics.databaseRequests += 1;
  try {
    const snapshot = await operation();
    if (metrics) metrics.documentsReturned += snapshot.docs?.length ?? (snapshot.exists ? 1 : 0);
    return snapshot;
  } finally {
    if (metrics) metrics.databaseLatencyMs += performance.now() - started;
  }
}
export async function observeRetrieval(operation) {
  const metrics = requests.getStore(), started = performance.now();
  try { return await operation(); }
  finally { if (metrics) metrics.retrievalMs += performance.now() - started; }
}
export function operationalMetrics(req, res, next) {
  const started = performance.now();
  const metrics = { scope: "node-instrumented-reads-only", databaseRequests: 0, documentsReturned: 0, databaseLatencyMs: 0, retrievalMs: 0 };
  const json = res.json;
  res.set("Cache-Control", "private, no-store");
  res.json = function (body) {
    const numeric = Object.fromEntries(Object.entries(metrics).map(([key, value]) => [key, typeof value === "number" ? Math.round(value * 1000) / 1000 : value]));
    return json.call(this, body && typeof body === "object" && !Array.isArray(body)
      ? { ...body, operationalMetrics: { ...numeric, latencyMs: Math.round((performance.now() - started) * 1000) / 1000 } } : body);
  };
  requests.run(metrics, next);
}
