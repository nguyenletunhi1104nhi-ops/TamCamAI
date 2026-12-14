import { API_TIMEOUTS, apiRequest } from "./apiClient";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

function authHeaders(authToken) {
  return {
    "Content-Type": "application/json",
    ...(authToken
      ? {
          Authorization: `Bearer ${authToken}`,
        }
      : {}),
  };
}

export async function extractMemoryFromMessage({ message, signal }, authToken = "") {
  const { data } = await apiRequest(`${API_BASE_URL}/api/memory/extract`, {
    method: "POST",
    headers: authHeaders(authToken),
    body: JSON.stringify({
      message,
    }),
    signal,
    timeoutMs: API_TIMEOUTS.STANDARD,
    source: "memory-extract",
  });

  return data;
}

export async function buildServerContext({ message, conversationId, timezone = Intl.DateTimeFormat().resolvedOptions().timeZone, signal }, authToken = "") {
  const { data } = await apiRequest(`${API_BASE_URL}/api/context/build`, {
    method: "POST",
    headers: authHeaders(authToken),
    body: JSON.stringify({
      message,
      conversationId,
      timezone,
    }),
    signal,
    timeoutMs: API_TIMEOUTS.STANDARD,
    source: "context-builder",
  });

  return data;
}

export async function listUserMemories(authToken = "", { signal } = {}) {
  const { data } = await apiRequest(`${API_BASE_URL}/api/memory`, {
    method: "GET",
    headers: authHeaders(authToken),
    signal,
    timeoutMs: API_TIMEOUTS.STANDARD,
    source: "memory-list",
  });

  return data;
}
