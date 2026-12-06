export const API_TIMEOUTS = {
  FAST: 5000,
  STANDARD: 15000,
  AI: 45000,
  DOCUMENT: 90000,
  MUTATION: 30000,
};

export const API_ERROR_CODES = {
  AUTH_REQUIRED: "AUTH_REQUIRED",
  AUTH_INVALID: "AUTH_INVALID",
  PERMISSION_DENIED: "PERMISSION_DENIED",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  NOT_FOUND: "NOT_FOUND",
  CONFLICT: "CONFLICT",
  RATE_LIMITED: "RATE_LIMITED",
  REQUEST_TIMEOUT: "REQUEST_TIMEOUT",
  REQUEST_ABORTED: "REQUEST_ABORTED",
  NETWORK_ERROR: "NETWORK_ERROR",
  AI_PROVIDER_ERROR: "AI_PROVIDER_ERROR",
  AI_PROVIDER_UNAVAILABLE: "AI_PROVIDER_UNAVAILABLE",
  SERVER_ERROR: "SERVER_ERROR",
  RETRIEVAL_UNAVAILABLE: "RETRIEVAL_UNAVAILABLE",
  INVALID_RESPONSE: "INVALID_RESPONSE",
  UNKNOWN_ERROR: "UNKNOWN_ERROR",
};

const RETRYABLE_STATUS_CODES = new Set([408, 429, 502, 503, 504]);

function toKebabCase(value) {
  return String(value || "")
    .replace(/_/g, "-")
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase();
}

export function createRequestId(source = "api") {
  const prefix = toKebabCase(source).replace(/[^a-z0-9-]/g, "") || "api";
  const random =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

  return `${prefix}-${random}`;
}

function createApiError({
  code,
  message,
  status = 0,
  retryable = false,
  source = "api",
  details = null,
  requestId = "",
  errorKind = "",
  rawBody = "",
}) {
  const error = new Error(message || "API request failed.");
  error.name = "ApiRequestError";
  error.code = code || API_ERROR_CODES.UNKNOWN_ERROR;
  error.errorKind = errorKind || toKebabCase(error.code);
  error.status = status;
  error.retryable = Boolean(retryable);
  error.source = source;
  error.details = details;
  error.requestId = requestId;
  error.rawBody = rawBody;
  return error;
}

function isAbortError(error) {
  return error?.name === "AbortError" || error?.code === API_ERROR_CODES.REQUEST_ABORTED;
}

function statusToErrorCode(status, { source = "", errorKind = "" } = {}) {
  const normalizedKind = toKebabCase(errorKind);
  const normalizedSource = toKebabCase(source);

  if (normalizedKind.includes("auth-token-invalid")) return API_ERROR_CODES.AUTH_INVALID;
  if (status === 400) return API_ERROR_CODES.VALIDATION_ERROR;
  if (status === 401) return API_ERROR_CODES.AUTH_REQUIRED;
  if (status === 403) return API_ERROR_CODES.PERMISSION_DENIED;
  if (status === 404) return API_ERROR_CODES.NOT_FOUND;
  if (status === 408) return API_ERROR_CODES.REQUEST_TIMEOUT;
  if (status === 409) return API_ERROR_CODES.CONFLICT;
  if (status === 429) return API_ERROR_CODES.RATE_LIMITED;

  if (status === 502 || status === 503 || status === 504) {
    if (normalizedSource.includes("rag") || normalizedSource.includes("document")) {
      return API_ERROR_CODES.RETRIEVAL_UNAVAILABLE;
    }

    if (normalizedSource.includes("ai") || normalizedSource.includes("chat")) {
      return API_ERROR_CODES.AI_PROVIDER_UNAVAILABLE;
    }

    return API_ERROR_CODES.SERVER_ERROR;
  }

  if (status >= 500) return API_ERROR_CODES.SERVER_ERROR;

  if (normalizedKind.includes("provider")) return API_ERROR_CODES.AI_PROVIDER_ERROR;
  if (normalizedKind.includes("retrieval")) return API_ERROR_CODES.RETRIEVAL_UNAVAILABLE;

  return API_ERROR_CODES.UNKNOWN_ERROR;
}

function getErrorMessage(data, fallback) {
  if (typeof data === "string") return data || fallback;

  return (
    data?.message ||
    data?.error?.message ||
    data?.error ||
    data?.answer ||
    data?.reply ||
    data?.documentPurpose ||
    fallback
  );
}

async function parseResponseBody(response) {
  const rawBody = await response.text();

  if (!rawBody) {
    return {
      data: {},
      rawBody,
    };
  }

  const contentType = response.headers?.get?.("content-type") || "";
  const looksJson =
    contentType.toLowerCase().includes("application/json") ||
    rawBody.trim().startsWith("{") ||
    rawBody.trim().startsWith("[");

  if (!looksJson) {
    return {
      data: rawBody,
      rawBody,
    };
  }

  try {
    return {
      data: JSON.parse(rawBody),
      rawBody,
    };
  } catch (error) {
    throw createApiError({
      code: API_ERROR_CODES.INVALID_RESPONSE,
      message: "Server returned an invalid JSON response.",
      status: response.status,
      retryable: false,
      details: error.message,
      rawBody,
    });
  }
}

function mergeSignals({ signal, timeoutMs }) {
  const controller = new AbortController();
  let timedOut = false;
  let timeoutId = null;

  const abort = () => {
    if (!controller.signal.aborted) {
      controller.abort();
    }
  };

  if (signal) {
    if (signal.aborted) {
      abort();
    } else {
      signal.addEventListener("abort", abort, { once: true });
    }
  }

  if (Number(timeoutMs) > 0) {
    timeoutId = setTimeout(() => {
      timedOut = true;
      abort();
    }, Number(timeoutMs));
  }

  return {
    signal: controller.signal,
    didTimeout: () => timedOut,
    cleanup: () => {
      if (timeoutId) clearTimeout(timeoutId);
      if (signal) signal.removeEventListener("abort", abort);
    },
  };
}

function shouldRetryError(error, attempt, maxAttempts) {
  if (attempt >= maxAttempts) return false;
  if (error?.code === API_ERROR_CODES.REQUEST_ABORTED) return false;
  if (error?.code === API_ERROR_CODES.AUTH_REQUIRED) return false;
  if (error?.code === API_ERROR_CODES.AUTH_INVALID) return false;
  if (error?.code === API_ERROR_CODES.PERMISSION_DENIED) return false;
  if (error?.code === API_ERROR_CODES.VALIDATION_ERROR) return false;
  if (error?.code === API_ERROR_CODES.NOT_FOUND) return false;
  if (error?.code === API_ERROR_CODES.CONFLICT) return false;

  return Boolean(error?.retryable);
}

function delay(ms, signal) {
  return new Promise((resolve, reject) => {
    const abort = () => { clearTimeout(timer); signal?.removeEventListener("abort", abort); reject(createApiError({ code: API_ERROR_CODES.REQUEST_ABORTED, message: "Request was cancelled." })); };
    const timer = setTimeout(() => { signal?.removeEventListener("abort", abort); resolve(); }, ms);
    if (signal?.aborted) abort(); else signal?.addEventListener("abort", abort, { once: true });
  });
}

export function normalizeApiError(error, context = {}) {
  if (error?.name === "ApiRequestError") {
    if (!error.source && context.source) {
      error.source = context.source;
    }
    if (!error.requestId && context.requestId) {
      error.requestId = context.requestId;
    }
    return error;
  }

  const source = context.source || "api";
  const requestId = context.requestId || "";
  const message = String(error?.message || "");

  if (context.didTimeout || error?.code === API_ERROR_CODES.REQUEST_TIMEOUT) {
    return createApiError({
      code: API_ERROR_CODES.REQUEST_TIMEOUT,
      message: "Request timed out.",
      retryable: true,
      source,
      requestId,
      details: message,
    });
  }

  if (isAbortError(error) || context.signal?.aborted) {
    return createApiError({
      code: API_ERROR_CODES.REQUEST_ABORTED,
      message: "Request was cancelled.",
      retryable: false,
      source,
      requestId,
      details: message,
    });
  }

  if (/failed to fetch|fetch failed|networkerror|load failed|econnrefused/i.test(message)) {
    return createApiError({
      code: API_ERROR_CODES.NETWORK_ERROR,
      message: "Network request failed.",
      retryable: true,
      source,
      requestId,
      details: message,
    });
  }

  return createApiError({
    code: API_ERROR_CODES.UNKNOWN_ERROR,
    message: message || "Unknown API error.",
    retryable: false,
    source,
    requestId,
    details: error?.details || null,
  });
}

export async function apiRequest(url, options = {}) {
  const {
    method = "GET",
    headers = {},
    body,
    signal,
    timeoutMs = API_TIMEOUTS.STANDARD,
    retryPolicy = {},
    source = "api",
    requestId = createRequestId(source),
    fetchImpl = fetch,
    ...fetchOptions
  } = options;
  const maxAttempts = Math.max(1, Number(retryPolicy.maxAttempts || 1));
  const baseDelayMs = Math.max(0, Number(retryPolicy.baseDelayMs || 250));
  let attempt = 0;

  while (attempt < maxAttempts) {
    if (signal?.aborted) throw createApiError({ code: API_ERROR_CODES.REQUEST_ABORTED, message: "Request was cancelled.", source, requestId });
    attempt += 1;
    const timeoutSignal = mergeSignals({ signal, timeoutMs });

    try {
      const response = await fetchImpl(url, {
        ...fetchOptions,
        method,
        headers: {
          ...headers,
          "X-TamCam-Request-Id": requestId,
        },
        body,
        signal: timeoutSignal.signal,
      });
      const { data, rawBody } = await parseResponseBody(response);

      if (!response.ok || data?.success === false || data?.ok === false) {
        const errorKind = data?.errorKind || data?.aiErrorKind || data?.error?.code || "";
        const code = statusToErrorCode(response.status, { source, errorKind });
        throw createApiError({
          code,
          message: getErrorMessage(data, `HTTP error: ${response.status}`),
          status: response.status,
          retryable: RETRYABLE_STATUS_CODES.has(response.status),
          source,
          details: data?.details || data?.error?.details || null,
          requestId,
          errorKind,
          rawBody,
        });
      }

      return {
        data,
        status: response.status,
        requestId,
      };
    } catch (error) {
      const normalized = normalizeApiError(error, {
        source,
        requestId,
        signal,
        didTimeout: timeoutSignal.didTimeout(),
      });

      if (shouldRetryError(normalized, attempt, maxAttempts)) {
        await delay(baseDelayMs * 2 ** (attempt - 1), signal);
        continue;
      }

      throw normalized;
    } finally {
      timeoutSignal.cleanup();
    }
  }

  throw createApiError({
    code: API_ERROR_CODES.UNKNOWN_ERROR,
    message: "API request failed after retries.",
    source,
    requestId,
  });
}
