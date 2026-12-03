import { API_TIMEOUTS, apiRequest } from "./apiClient";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

export async function searchDocumentsForQuestion({
  query,
  documentIds = [],
  topK = 6,
  authToken = "",
  signal,
} = {}) {
  const headers = {
    "Content-Type": "application/json",
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const { data } = await apiRequest(`${API_BASE_URL}/api/documents/search`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      query,
      documentIds,
      topK,
    }),
    signal,
    timeoutMs: API_TIMEOUTS.STANDARD,
    source: "document-rag-search",
    retryPolicy: {
      maxAttempts: 2,
      baseDelayMs: 300,
    },
  });

  return data;
}

export async function reindexDocumentForRag({ documentId, authToken = "", signal } = {}) {
  const headers = {
    "Content-Type": "application/json",
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const { data } = await apiRequest(`${API_BASE_URL}/api/documents/reindex`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      documentId,
    }),
    signal,
    timeoutMs: API_TIMEOUTS.DOCUMENT,
    source: "document-rag-reindex",
  });

  return data;
}
