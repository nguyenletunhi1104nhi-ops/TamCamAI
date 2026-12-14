export const SOURCE_LABELS = Object.freeze({
  llm: "AI phân tích", database_query: "Dựa trên dữ liệu công việc",
  document_retrieval: "Dựa trên tài liệu", local_rule: "Tra cứu nhanh",
  hybrid: "AI kết hợp dữ liệu cá nhân", fallback: "Chế độ hỗ trợ cơ bản",
  unknown: "Nguồn chưa được ghi nhận",
});
export const newChatRequestId = () => globalThis.crypto?.randomUUID?.() || `chat-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const clip = (value, size = 160) => String(value || "").slice(0, size);
export const unverifiedWriteClaim = content => /(?:tôi|mình|tamcam|tấm cám)\s+(?:đã|vừa)\s+(?:tạo|lưu|cập nhật|xóa|hoàn thành)(?!\s+(?:bản nháp|đề xuất|kế hoạch nháp))|\bI(?:'ve| have)?\s+(?:created|saved|updated|deleted|completed)\b/i.test(String(content || ""));

// Only call with evidence that the current handler actually retrieved/read.
export function evidenceSources(evidence = []) {
  return evidence.filter(item => item && (item.text || item.content) && item.fileName)
    .slice(0, 6).map(item => ({ fileName: clip(item.fileName), citationId: clip(item.citationId, 40),
      ...Object.fromEntries(["documentId", "chunkId", "sourceHash", "documentType", "heading"].filter(key => item[key]).map(key => [key, clip(item[key], key === "chunkId" ? 200 : 160)])),
      excerpt: clip(item.text || item.content, 1000),
      ...(Number.isInteger(item.page) && item.page > 0 ? { page: item.page } : {}),
      ...(Number.isInteger(item.lineStart) && item.lineStart > 0 ? { lineStart: item.lineStart } : {}),
      retrievalSource: clip(item.retrievalSource || "local-document", 40) }));
}

export function responseMetadata({ mode = "unknown", sources = [], dataRead = false, llmCall = null,
  personalContext = false, fallbackReason = "", upstream = null, requestId = "", conversationId = "",
  messageId = "", startedAt, createdAt = new Date().toISOString(), actions = [] } = {}) {
  if (!Object.hasOwn(SOURCE_LABELS, mode)) mode = "unknown";
  const generated = llmCall?.succeeded === true && Boolean(llmCall.provider && llmCall.model);
  if (["llm", "hybrid"].includes(mode) && !generated) mode = "unknown";
  if (mode === "hybrid" && !personalContext) mode = "llm";
  if (mode === "database_query" && !dataRead) mode = "unknown";
  if (mode === "document_retrieval" && !sources.length) mode = "local_rule";
  return { provenanceVersion: 1, processingMode: mode, responseType: actions.length ? "action_proposal" : "answer",
    provider: ["llm", "hybrid"].includes(mode) ? llmCall.provider : "",
    model: ["llm", "hybrid"].includes(mode) ? llmCall.model : "", llmCalled: generated || upstream?.llmCalled === true,
    answerGeneratedByLlm: generated && ["llm", "hybrid"].includes(mode),
    sources, actions: actions.map(item => ({ type: clip(item.type || item.actionType, 60), status: clip(item.status || "proposed", 40) })),
    requestId, conversationId, messageId, createdAt,
    latencyMs: Number.isFinite(startedAt) ? Math.max(0, Date.now() - startedAt) : null,
    fallbackReason: clip(fallbackReason, 120), ...(upstream ? { upstream } : {}) };
}

export function replaceResponseOrigin(metadata = {}, details = {}) {
  // Preserve the previous call only as developer trace, never as the final answer's model.
  return responseMetadata({ ...details, requestId: metadata.requestId || details.requestId,
    conversationId: metadata.conversationId || details.conversationId,
    upstream: { processingMode: metadata.processingMode || "unknown", provider: metadata.provenanceVersion === 1 && metadata.llmCalled ? metadata.provider || "" : "", model: metadata.provenanceVersion === 1 && metadata.llmCalled ? metadata.model || "" : "", llmCalled: metadata.provenanceVersion === 1 && metadata.llmCalled === true } });
}

export function sourceLabel(message) {
  const metadata = message?.metadata;
  if (metadata?.provenanceVersion !== 1) return SOURCE_LABELS.unknown;
  const mode = metadata.processingMode;
  if (["llm", "hybrid"].includes(mode) && (!metadata.answerGeneratedByLlm || !metadata.llmCalled || !metadata.provider || !metadata.model)) return SOURCE_LABELS.unknown;
  return SOURCE_LABELS[mode] || SOURCE_LABELS.unknown;
}

const SUCCESS_STATUSES = new Set(["completed", "created", "updated", "deleted", "duplicate", "execution_succeeded_audit_failed"]);
export const isVerifiedActionResult = result => result?.verified === true && SUCCESS_STATUSES.has(result.status);
export const effectiveActionStatus = result => SUCCESS_STATUSES.has(result?.status) && !isVerifiedActionResult(result) ? "verification_failed" : result?.status;
export function actionResultMetadata(result, actionType) {
  const verified = isVerifiedActionResult(result);
  return { ...responseMetadata({ mode: verified ? "database_query" : "fallback", dataRead: verified,
    fallbackReason: verified ? "" : effectiveActionStatus(result) || "execution_unknown",
    requestId: result?.requestId || "", actions: [{ type: actionType, status: effectiveActionStatus(result) || "unknown" }] }),
    responseType: "action_result", executionVerified: verified };
}

export function visibleAssistantContent(content) {
  // Legacy chat bodies can contain uncalibrated confidence annotations.
  return String(content || "").split("\n").filter(line => !/^\s*(?:độ tin cậy|do tin cay|confidence)(?:\s*(?:level|score))?\s*[:：]\s*(?:\d+(?:[.,]\d+)?\s*%|cao|trung bình|thấp|high|medium|low)/i.test(line)).join("\n")
    .replace(/(?:độ tin cậy|confidence)(?:\s*(?:là|:|score))?\s*\d+(?:[.,]\d+)?\s*%/gi, "chưa có đánh giá độ tin cậy đã kiểm chứng").trim();
}

export function developerTrace(message) {
  const meta = message?.metadata || {};
  return { messageId: meta.messageId || message?.id || "", conversationId: meta.conversationId || "",
    requestId: meta.requestId || "", processingMode: meta.processingMode || "unknown",
    provider: meta.provenanceVersion === 1 ? meta.provider || "" : "",
    model: meta.provenanceVersion === 1 ? meta.model || "" : "",
    llmCalled: meta.llmCalled === true, latencyMs: meta.latencyMs ?? null,
    fallbackReason: meta.fallbackReason || "", upstream: meta.upstream || null,
    performance: meta.performance || null, tokenUsage: meta.tokenUsage || null, providerCallCount: meta.providerCallCount ?? null,
    providerCalls: (Array.isArray(meta.providerCalls) ? meta.providerCalls : []).map(call => ({ provider: call.provider, model: call.model || "", requestedModel: call.requestedModel || "", status: call.status, latencyMs: call.latencyMs, usage: call.usage || null })) };
}
