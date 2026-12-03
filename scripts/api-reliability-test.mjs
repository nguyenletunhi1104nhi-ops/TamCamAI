import assert from "node:assert/strict";
import {
  API_ERROR_CODES,
  apiRequest,
  normalizeApiError,
} from "../src/services/apiClient.js";

function jsonResponse(data, { status = 200 } = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json",
    },
  });
}

function textResponse(text, { status = 200 } = {}) {
  return new Response(text, {
    status,
    headers: {
      "content-type": "text/plain",
    },
  });
}

async function expectApiError(fn, code) {
  await assert.rejects(
    fn,
    (error) => {
      assert.equal(error.name, "ApiRequestError");
      assert.equal(error.code, code);
      assert.equal(typeof error.requestId, "string");
      assert.ok(error.requestId.length > 0);
      return true;
    }
  );
}

async function run() {
  {
    const { data, status } = await apiRequest("https://tamcam.test/success", {
      source: "api-reliability-success",
      fetchImpl: async () => jsonResponse({ success: true, value: 42 }),
    });
    assert.equal(status, 200);
    assert.equal(data.value, 42);
  }

  await expectApiError(
    () =>
      apiRequest("https://tamcam.test/auth", {
        source: "api-reliability-auth",
        fetchImpl: async () => jsonResponse({ message: "Auth required" }, { status: 401 }),
      }),
    API_ERROR_CODES.AUTH_REQUIRED
  );

  await expectApiError(
    () =>
      apiRequest("https://tamcam.test/permission", {
        source: "api-reliability-permission",
        fetchImpl: async () => jsonResponse({ message: "Denied" }, { status: 403 }),
      }),
    API_ERROR_CODES.PERMISSION_DENIED
  );

  await expectApiError(
    () =>
      apiRequest("https://tamcam.test/rate-limit", {
        source: "api-reliability-rate-limit",
        fetchImpl: async () => jsonResponse({ message: "Quota" }, { status: 429 }),
      }),
    API_ERROR_CODES.RATE_LIMITED
  );

  await expectApiError(
    () =>
      apiRequest("https://tamcam.test/server", {
        source: "api-reliability-server",
        fetchImpl: async () => jsonResponse({ message: "Server failed" }, { status: 500 }),
      }),
    API_ERROR_CODES.SERVER_ERROR
  );

  await expectApiError(
    () =>
      apiRequest("https://tamcam.test/provider", {
        source: "chat-api",
        fetchImpl: async () => jsonResponse({ message: "Provider unavailable" }, { status: 503 }),
      }),
    API_ERROR_CODES.AI_PROVIDER_UNAVAILABLE
  );

  await expectApiError(
    () =>
      apiRequest("https://tamcam.test/rag", {
        source: "document-rag-search",
        fetchImpl: async () => jsonResponse({ message: "Retrieval offline" }, { status: 503 }),
      }),
    API_ERROR_CODES.RETRIEVAL_UNAVAILABLE
  );

  await expectApiError(
    () =>
      apiRequest("https://tamcam.test/timeout", {
        source: "api-reliability-timeout",
        timeoutMs: 10,
        fetchImpl: async (_url, init) =>
          new Promise((_resolve, reject) => {
            init.signal.addEventListener(
              "abort",
              () => reject(new DOMException("aborted", "AbortError")),
              { once: true }
            );
          }),
      }),
    API_ERROR_CODES.REQUEST_TIMEOUT
  );

  await expectApiError(
    () => {
      const controller = new AbortController();
      controller.abort();
      return apiRequest("https://tamcam.test/abort", {
        source: "api-reliability-abort",
        signal: controller.signal,
        fetchImpl: async (_url, init) => {
          if (init.signal.aborted) {
            throw new DOMException("aborted", "AbortError");
          }
          return jsonResponse({ success: true });
        },
      });
    },
    API_ERROR_CODES.REQUEST_ABORTED
  );

  await expectApiError(
    () =>
      apiRequest("https://tamcam.test/invalid-json", {
        source: "api-reliability-invalid-json",
        fetchImpl: async () =>
          new Response("{invalid", {
            status: 200,
            headers: { "content-type": "application/json" },
          }),
      }),
    API_ERROR_CODES.INVALID_RESPONSE
  );

  {
    let calls = 0;
    const { data } = await apiRequest("https://tamcam.test/retry", {
      source: "api-reliability-retry",
      retryPolicy: {
        maxAttempts: 2,
        baseDelayMs: 1,
      },
      fetchImpl: async () => {
        calls += 1;
        if (calls === 1) {
          return jsonResponse({ message: "Temporary" }, { status: 503 });
        }
        return jsonResponse({ success: true, recovered: true });
      },
    });
    assert.equal(calls, 2);
    assert.equal(data.recovered, true);
  }

  {
    let calls = 0;
    await expectApiError(
      () =>
        apiRequest("https://tamcam.test/no-retry-auth", {
          source: "api-reliability-no-retry",
          retryPolicy: {
            maxAttempts: 3,
            baseDelayMs: 1,
          },
          fetchImpl: async () => {
            calls += 1;
            return jsonResponse({ message: "No auth" }, { status: 401 });
          },
        }),
      API_ERROR_CODES.AUTH_REQUIRED
    );
    assert.equal(calls, 1);
  }

  {
    let calls = 0;
    await expectApiError(
      () =>
        apiRequest("https://tamcam.test/mutation-no-retry", {
          method: "POST",
          source: "ai-action-executor",
          retryPolicy: {
            maxAttempts: 1,
          },
          fetchImpl: async () => {
            calls += 1;
            return jsonResponse({ message: "Service unavailable" }, { status: 503 });
          },
        }),
      API_ERROR_CODES.AI_PROVIDER_UNAVAILABLE
    );
    assert.equal(calls, 1);
  }

  {
    const { data } = await apiRequest("https://tamcam.test/no-evidence", {
      source: "document-rag-search",
      fetchImpl: async () =>
        jsonResponse({
          success: true,
          hasEvidence: false,
          evidence: [],
        }),
    });
    assert.equal(data.hasEvidence, false);
  }

  {
    const normalized = normalizeApiError(new Error("Failed to fetch"), {
      source: "api-reliability-network",
      requestId: "network-test",
    });
    assert.equal(normalized.code, API_ERROR_CODES.NETWORK_ERROR);
    assert.equal(normalized.retryable, true);
  }

  {
    const { data } = await apiRequest("https://tamcam.test/text", {
      source: "api-reliability-text",
      fetchImpl: async () => textResponse("plain text ok"),
    });
    assert.equal(data, "plain text ok");
  }

  console.log("API reliability tests passed.");
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
