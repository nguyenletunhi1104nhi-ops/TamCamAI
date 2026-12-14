# TamCamAI — public deployment verification

Verified on 2026-12-03. Item 6 (real-service integration) is complete for the tested flow. No broad Chat.jsx decomposition was performed.

## Released version

- Commit: `a85db822a1ac66be142812f56cf1053bba3b925d`.
- GitHub branch: `codex/release-20261203`. Both Render services currently track this branch; remote `main` was not merged or overwritten.
- Website: https://tamcam---ai.web.app
- Node API: https://tamcamai.onrender.com
- FastAPI: https://tamcamai-1.onrender.com
- Firebase Hosting public HTML matched the release build exactly.
- Both Render services reached Live. FastAPI required a clear-cache rebuild before the public routes matched the new version.

## Runtime configuration

- Node repository root is empty; build `npm ci --prefix server --omit=dev`; start `node server/index.js`.
- FastAPI root is `ai-service`; build `pip install -r requirements.txt`; start `python -m uvicorn app:app --host 0.0.0.0 --port $PORT`.
- Node Auto-Deploy was restored to On Commit after verification. FastAPI remains On Commit.
- Firebase authentication is required; unauthenticated public `/skills` returns 401.
- Real embeddings: OpenAI `text-embedding-3-small`, 1536 dimensions; Firestore native vector retrieval.
- Answer generation: existing Groq provider, `openai/gpt-oss-20b`.
- Approved backend credential: `tamcam-render@tamcam---ai.iam.gserviceaccount.com`, only project role `roles/datastore.user`.
- Existing OpenAI key and Firebase service-account credential were stored in Node Render environment only. They were not committed or bundled in frontend assets. Temporary local credential copies were removed after verification.
- Previously approved Firestore calendar rule permits reading an event owned by the authenticated user. Owner reads and foreign-owner denials passed. No wholesale deployment of the broader local rules file was performed.

## Public API verification

Evidence: `.release.local/artifacts/integration.local/api-result.json`.

- Run: `tamcam-integration-d5321a57-167c-4399-b40b-7dce61d0081c`.
- Authentication, real AI provider, upload, persisted document, real embedding reindex and native semantic Q&A passed.
- An unrelated question passed the no-answer evidence gate.
- Unconfirmed calendar action rejected; confirmed action created a verified resource; repeat action reused the same resource.
- Firestore owner read allowed; foreign-owner read denied.

## Public browser verification

Evidence: `.release.local/artifacts/integration.local/browser-result.json`, `review.png`, `calendar.png`.

- Run: `browser-8b8c94ca-3f96-4b3a-aa7d-33c1ce01f5ea`; success true.
- Login and empty state, document upload, semantic retrieval and answer containing a random document marker passed.
- Opening/cancelling review wrote no schedule. Requested ISO date was preserved; edited time and title were submitted successfully.
- Double-click created exactly one schedule, visible in Calendar. No uncaught browser errors were recorded.

## Cleanup and limits

Independent verification at `2026-12-03T11:45:30.516Z` found zero test documents, vectors, tasks, calendar events, conversations and feedback for both public-test users; both Firebase Auth accounts were deleted. Evidence: `.release.local/artifacts/integration.local/public-cleanup-result.json`. Action/audit records are intentionally retained by the integration scripts.

The original Calendar screenshot exposed a month-heading discrepancy: the week containing December 3, 2026 was titled November 2026 because the heading used only the first day of the week. Follow-up commit `57092a4` fixes the header to display both months for weeks crossing a month or year boundary and allows the header controls to wrap. Rendering checks passed for November–December 2026, December 2026–January 2027, and weeks within a single month; lint and the production build passed. The tested stored ISO date was already correct. A subsequent Calendar interaction fix (`161f6ae`) replaces the static sidebar content and connects month/date navigation, search and event create/edit/delete. See `TAMCAM_CALENDAR_INTERACTIONS_REPORT.md` for its separate public verification.

This verification covers the described synthetic Vietnamese-document flow, not broad load, long-document, all-language or availability testing. Earlier testing found a short English random-code document could abstain below the existing semantic evidence threshold; thresholds were not weakened.
