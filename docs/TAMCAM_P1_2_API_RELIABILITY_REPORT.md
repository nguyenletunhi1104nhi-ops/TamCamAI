# TAMCAM AI - P1.2 API Reliability Report

## 1. API Architecture Before

Frontend API calls were spread across service files and page components. `chatApi`, `memoryApi`, `documentRagApi`, `aiActionExecutor`, `Chat.jsx`, `UploadButton.jsx`, and `HealthCheck.jsx` all had their own response parsing and error behavior.

The backend already had partial timeout handling in `server/index.js` for document analysis and AI health checks, and `server/utils/embeddingProvider.js` had retry/timeout logic for embeddings. The frontend service layer did not have a shared timeout, abort, retry, or error model.

## 2. Services Audited

- `src/services/chatApi.js`
- `src/services/memoryApi.js`
- `src/services/documentRagApi.js`
- `src/services/aiActionExecutor.js`
- `src/services/*`
- `src/pages/Chat/Chat.jsx`
- `src/components/upload/UploadButton.jsx`
- `src/pages/HealthCheck/HealthCheck.jsx`
- `server/index.js`
- `server/utils/*`
- `ai-service/app.py`

## 3. Timeout Policy

Added centralized timeout values in `src/services/apiClient.js`:

- `FAST`: 5s for health checks.
- `STANDARD`: 15s for normal app APIs, memory, context builder, and document search.
- `AI`: 45s for chat and AI rewrite calls.
- `DOCUMENT`: 90s for document upload/analysis/reindex.
- `MUTATION`: 30s for AI action execution.

These match current behavior: AI and document flows can take longer, but normal calls should not hang.

## 4. AbortController Implementation

`apiRequest` now combines caller cancellation with timeout cancellation and distinguishes:

- `REQUEST_ABORTED`
- `REQUEST_TIMEOUT`
- `NETWORK_ERROR`

Important frontend API calls now support the shared abort/timeout path through `apiRequest`.

## 5. Error Model

Added a normalized `ApiRequestError` shape:

```js
{
  code,
  message,
  status,
  retryable,
  source,
  details,
  requestId,
  errorKind,
  rawBody
}
```

The UI adapter in `src/utils/chatErrorMessage.js` now understands normalized codes while keeping old `errorKind` compatibility.

## 6. HTTP Status Mapping

Implemented mapping in `src/services/apiClient.js`:

- `400` -> `VALIDATION_ERROR`
- `401` -> `AUTH_REQUIRED`
- invalid auth token kind -> `AUTH_INVALID`
- `403` -> `PERMISSION_DENIED`
- `404` -> `NOT_FOUND`
- `408` -> `REQUEST_TIMEOUT`
- `409` -> `CONFLICT`
- `429` -> `RATE_LIMITED`
- `500` -> `SERVER_ERROR`
- `502/503/504` -> provider/server/retrieval unavailable based on source

## 7. Retry Policy

Retry is opt-in and bounded:

- Chat and document search use max 2 attempts.
- Retryable status: `408`, `429`, `502`, `503`, `504`.
- Non-retryable: auth, permission, validation, not found, conflict, explicit abort.
- AI action mutation execution uses max 1 attempt.

## 8. Mutation Safety

`src/services/aiActionExecutor.js` now uses `apiRequest` but does not blindly retry writes. If a mutation times out or loses network before the client receives a response, it returns `unknown_execution_state` instead of pretending the action definitely failed.

Existing idempotency keys and request hashes remain preserved.

## 9. Auth Behavior

Existing Firebase token flow is preserved:

- `chatApi` sends `Authorization` when token is available.
- `memoryApi`, `documentRagApi`, upload flows, and AI action execution preserve auth headers.
- Tokens are not copied into errors or request logs.
- `apiRequest` adds only `X-TamCam-Request-Id`.

## 10. Chat Reliability

Updated:

- `src/services/chatApi.js`
- `src/pages/Chat/Chat.jsx`

Chat calls now have an AI timeout and bounded retry. Chat health probe, document upload from chat, and task draft rewrite now use the shared API path.

## 11. Memory Reliability

Updated:

- `src/services/memoryApi.js`

Memory/context calls now use standard timeout and normalized errors. Existing graceful degradation remains owned by Chat: if memory fails, Chat can continue without claiming memory success.

## 12. RAG Reliability

Updated:

- `src/services/documentRagApi.js`

Document search uses bounded retry and normalized retrieval errors. Successful `hasEvidence: false` remains a valid no-evidence state, not a network failure.

## 13. Tests Created

Added:

- `scripts/api-reliability-test.mjs`
- `npm run test:api-reliability`

Coverage includes success, `401`, `403`, `429`, `500`, provider `503`, retrieval `503`, timeout, abort, invalid JSON, retryable error, non-retryable auth, mutation no-retry, no-evidence RAG, network normalization, and text response parsing.

## 14. Regression Tests

Passed:

- `npm run test:api-reliability`
- `npm run test:chat-refactor`
- `npm run test:ai-action-review`
- `npm run test:ai-actions`
- `npm run test:ai-server-actions`
- `npm run test:calendar-agent`
- `npm run test:ai-calendar-actions`
- `npm run test:memory-service`
- `npm run test:document-rag`
- `npm run test:semantic-rag`

## 15. Lint

Passed:

- `npm run lint`

## 16. Build

Passed:

- `npm run build`

## 17. Remaining Issues

- Manual browser verification is still pending for logged-in real flows:
  - normal Chat message
  - AI provider offline
  - network timeout
  - logged-out request
  - document question
  - Task confirmation
  - Calendar confirmation
  - failed Memory extraction
  - failed RAG request
  - no stuck loading after failure
- Server endpoints still have mixed response contracts. P1.2 added a frontend adapter instead of rewriting all backend endpoints.
- `server/utils/firebaseToken.js` still fetches Firebase certs without an explicit timeout. It was not changed because this task focused on the frontend/API service boundary and high-risk app flows.

## 18. P1.3 Readiness

Automated reliability gates are ready for P1.3, but P1.3 should start only after manual browser verification confirms the user-facing flows do not get stuck and show understandable errors.

## Final Status

P1.2 API RELIABILITY STATUS: PARTIAL

Blocker: automated checks pass, but the manual browser checklist has not been completed in an authenticated runtime session.
