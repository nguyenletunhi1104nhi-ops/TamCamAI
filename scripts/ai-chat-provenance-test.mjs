import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { transformWithOxc } from "vite";
import { responseMetadata, replaceResponseOrigin, sourceLabel, evidenceSources, visibleAssistantContent,
  developerTrace, isVerifiedActionResult, effectiveActionStatus, actionResultMetadata, unverifiedWriteClaim } from "../src/utils/responseProvenance.js";
import { normalizeChatResponse } from "../src/utils/normalizeChatResponse.js";
import { getServerResultMessage } from "../src/services/aiActionReviewState.js";

const llm = responseMetadata({ mode: "llm", llmCall: { succeeded: true, provider: "openai", model: "gpt-4o-actual" }, requestId: "request-a", conversationId: "chat-a", messageId: "message-a", startedAt: Date.now() - 10 });
assert.equal(sourceLabel({ metadata: llm }), "AI phân tích");
assert.ok(llm.latencyMs >= 0);
assert.equal(sourceLabel({ model: "gpt-4o", intent: "GENERAL_CONVERSATION" }), "Nguồn chưa được ghi nhận");
assert.equal(responseMetadata({ mode: "llm" }).processingMode, "unknown");
assert.equal(responseMetadata({ mode: "database_query" }).processingMode, "unknown");
assert.equal(responseMetadata({ mode: "document_retrieval" }).processingMode, "local_rule");
const fallback = replaceResponseOrigin(llm, { mode: "fallback", fallbackReason: "weak_answer_replaced" });
assert.equal(fallback.model, ""); assert.equal(fallback.provider, "");
assert.equal(fallback.upstream.model, "gpt-4o-actual"); assert.equal(fallback.llmCalled, true);
assert.equal(fallback.answerGeneratedByLlm, false);
assert.equal(sourceLabel({ metadata: fallback }), "Chế độ hỗ trợ cơ bản");
const legacy = { id: "old", content: "Doanh thu tăng 20%.\nĐộ tin cậy: 95%", metadata: { provider: "openai", model: "gpt-4o" }, sources: [{ fileName: "unverified.pdf" }] };
const snapshot = JSON.stringify(legacy);
assert.equal(developerTrace(legacy).model, "");
assert.equal(visibleAssistantContent(legacy.content), "Doanh thu tăng 20%.");
assert.equal(JSON.stringify(legacy), snapshot);
const normalized = normalizeChatResponse({ reply: "draft", taskId: "task-a", updatedFields: { status: "Completed" }, metadata: llm });
assert.equal(normalized.taskId, "task-a");
assert.equal(normalized.updatedFields.status, "Completed");
assert.equal(normalized.metadata.messageId, "message-a");
assert.equal(normalizeChatResponse({ reply: "legacy" }).confidenceLevel, "");
assert.ok(unverifiedWriteClaim("Tôi đã tạo công việc cho bạn."));
assert.ok(unverifiedWriteClaim("I have created the task."));
assert.ok(!unverifiedWriteClaim("Mình đã chuẩn bị bản nháp để bạn duyệt."));
console.log("PASS provenance modes, actual-call requirement, origin replacement and legacy compatibility");

for (const status of ["created", "updated", "deleted", "completed", "duplicate", "execution_succeeded_audit_failed"]) {
  assert.equal(isVerifiedActionResult({ status, verified: false }), false);
  assert.equal(effectiveActionStatus({ status }), "verification_failed");
  assert.equal(isVerifiedActionResult({ status, verified: true }), true);
  assert.equal(actionResultMetadata({ status }, "createTask").processingMode, "fallback");
  assert.match(getServerResultMessage({ result: { status }, taskTitle: "Work" }), /chưa xác minh/);
}
assert.match(getServerResultMessage({ result: { status: "created", verified: true }, taskTitle: "Work" }), /thành công/);
assert.equal(isVerifiedActionResult({ status: "unknown_execution_state", verified: true }), false);
console.log("PASS persistence messages require verified execution/readback, including duplicate and audit-failure statuses");

async function loadSource(filename, jsx = false, urlOnly = false) {
  filename = path.resolve(filename);
  let source = await fs.readFile(filename, "utf8");
  if (jsx) source = (await transformWithOxc(source, filename, { jsx: { runtime: "automatic" } })).code;
  for (const match of [...source.matchAll(/from\s+["']([^"']+)["']/g)]) {
    const specifier = match[1];
    let url;
    if (specifier.endsWith("/firebase/firebase")) url = "data:text/javascript,export const auth = { currentUser: null }";
    else if (specifier.endsWith("/hooks/useAuthUser")) url = "data:text/javascript,export const useAuthUser = () => null";
    else if (specifier.endsWith("/services/documentRagApi")) url = "data:text/javascript,export const previewDocumentSource = () => { throw new Error('not expected in static rendering') }";
    else if (specifier.endsWith(".jsx")) {
      const componentPath = path.resolve(path.dirname(filename), specifier);
      const component = await loadSource(componentPath, true, true);
      url = component;
    } else url = specifier.startsWith(".") ? new URL(path.extname(specifier) ? specifier : `${specifier}.js`, pathToFileURL(filename)).href : import.meta.resolve(specifier);
    source = source.replace(match[0], `from ${JSON.stringify(url)}`);
  }
  const url = `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
  return urlOnly ? url : import(url);
}
const { ChatMessages } = await loadSource("src/pages/Chat/components/ChatMessages.jsx", true);
const sources = evidenceSources([{ fileName: "real.pdf", text: "real excerpt", page: 3, citationId: "S1" }]);
assert.deepEqual(evidenceSources([{ fileName: "empty.pdf" }]), []);
const modes = [llm, responseMetadata({ mode: "database_query", dataRead: true }), responseMetadata({ mode: "document_retrieval", sources }),
  responseMetadata({ mode: "local_rule" }), responseMetadata({ mode: "hybrid", personalContext: true, llmCall: { succeeded: true, provider: "openai", model: "gpt-4o-actual" } }), fallback];
const messages = [...modes.map((metadata, index) => ({ id: index, role: "assistant", content: "Nội dung đã xử lý", metadata })), { ...legacy, role: "assistant" }];
const props = { messages, messagesEndRef: { current: null }, feedbackByMessageId: {}, renderFormattedMessage: content => content, renderCalendarPlanPreview: () => null, onAssistantFeedback() {} };
const normalHtml = renderToStaticMarkup(React.createElement(ChatMessages, props));
for (const label of ["AI phân tích", "Dựa trên dữ liệu công việc", "Dựa trên tài liệu", "Tra cứu nhanh", "AI kết hợp dữ liệu cá nhân", "Chế độ hỗ trợ cơ bản", "Nguồn chưa được ghi nhận"]) assert.ok(normalHtml.includes(label));
for (const technical of ["gpt-4o", "openai", "GENERAL_CONVERSATION", "weak_answer_replaced", "95%", "unverified.pdf"]) assert.ok(!normalHtml.includes(technical), technical);
assert.ok(normalHtml.includes("real.pdf") && normalHtml.includes("trang 3"));
assert.ok(renderToStaticMarkup(React.createElement(ChatMessages, { ...props, developerMode: true })).includes("gpt-4o-actual"));
console.log("PASS actual ChatMessages rendering: human labels, verified sources, hidden technical fields and opt-in Developer Mode");

const { sendChatMessage } = await loadSource("src/services/chatApi.js");
const originalFetch = globalThis.fetch;
try {
  globalThis.fetch = async (_url, options) => {
    assert.equal(options.headers["X-TamCam-Request-Id"], "root-request-id");
    return new Response(JSON.stringify({ success: true, reply: "ok", metadata: { ...llm, requestId: "root-request-id" } }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  const result = await sendChatMessage({ aiServiceBaseUrl: "https://not-contacted.invalid", requestId: "root-request-id", conversationId: "chat-a", message: "hi" });
  assert.equal(result.metadata.requestId, "root-request-id");
} finally { globalThis.fetch = originalFetch; }
console.log("PASS request ID propagation through the real chat API client with mocked transport");
