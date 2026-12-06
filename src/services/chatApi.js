import { API_TIMEOUTS, apiRequest } from "./apiClient";
import { ChatRequestError } from "../utils/chatRequestErrors.js";

export async function sendChatMessage({
  aiServiceBaseUrl,
  message,
  conversationId,
  userId,
  tasks,
  documents,
  history,
  relevantContext,
  retrievalStatus,
  feedbackMemory,
  qLearningPolicy,
  conversationSummary,
  userProfile,
  contextBundle,
  persistentMemory,
  authToken = "",
  signal,
  requestId,
}) {
  const headers = {
    "Content-Type": "application/json",
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const { data } = await apiRequest(`${aiServiceBaseUrl}/chat`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      message,
      conversationId,
      userId,
      authToken: authToken ? "__provided__" : "",
      tasks,
      documents,
      history,
      relevantContext,
      retrievalStatus,
      feedbackMemory,
      qLearningPolicy,
      conversationSummary,
      userProfile,
      contextBundle,
      persistentMemory,
    }),
    signal,
    requestId,
    timeoutMs: API_TIMEOUTS.AI,
    source: "chat-api",
    retryPolicy: {
      maxAttempts: 1,
      baseDelayMs: 400,
    },
  });

  if (!data || typeof data !== "object" || Array.isArray(data)) throw new ChatRequestError("response_parsing", "Invalid chat response");
  if (!String(data.answer || data.reply || "").trim()) throw new ChatRequestError("empty_response", "Empty chat response");
  return data;
}
