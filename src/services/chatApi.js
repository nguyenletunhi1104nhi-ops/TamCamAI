import { API_TIMEOUTS, apiRequest } from "./apiClient";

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
    timeoutMs: API_TIMEOUTS.AI,
    source: "chat-api",
    retryPolicy: {
      maxAttempts: 2,
      baseDelayMs: 400,
    },
  });

  return data;
}
