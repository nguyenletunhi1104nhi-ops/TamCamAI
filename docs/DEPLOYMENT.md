# TamCam AI Beta Deployment

## Firebase authentication for AI endpoints

FastAPI verifies the Firebase ID token on `/chat`, `/analyze-document`,
`/rewrite-task-draft`, `/skills` and `/health` (including paid provider probes).
Send `Authorization: Bearer <Firebase ID token>` and configure
`FIREBASE_PROJECT_ID=tamcam---ai` on both backends. Verification checks signature,
expiry/issued-at, audience, issuer and subject. `/chat` rejects a different body
`userId` and derives identity from the verified token.

Install the updated `ai-service/requirements.txt` before restarting FastAPI.
Verification uses Google's public certificates with HTTP caching; it needs outbound
HTTPS access to Google, but no service-account private key on FastAPI.
Missing/invalid tokens return 401; identity mismatch returns 403; unavailable
certificate verification returns 503. There is no authentication bypass for local mode.

The browser sends its ID token for chat, rewrite and health requests. Node requires
a Firebase ID token for upload and forwards that same token to FastAPI for analysis.
Deploy these backend changes and the matching frontend together.

`GET /` remains public for liveness checks without invoking AI. CLI health and chat
evaluations need `FIREBASE_ID_TOKEN`; chat evaluations also need `FIREBASE_TEST_UID`.
Tokens must never be logged or committed.

No gateway authentication or IP allowlist is configured in this repository.
Any infrastructure-level controls must be verified and documented by the deployment
owner; application authentication does not depend on them. CORS is not authentication.

## Notifications and real-service verification

Reminder watchers follow Firebase auth state and notification permission changes.
Permission is requested from the Settings button. Signing out or revoking permission
stops the watcher; signing in or granting permission starts it again.
These reminders run while the page is active. Notifications after closing the app
require a separate FCM/service-worker or server-job implementation.

See [REAL_SERVICE_TEST.md](REAL_SERVICE_TEST.md) for real embedding/provider/Firestore
integration checks and the separate browser walkthrough. `Chat.jsx` decomposition
remains a follow-up change, outside this patch.

## 1. Frontend environment

Firebase Hosting only serves the React frontend. Upload, AI chat, document analysis,
and task rewrite require public HTTPS backends. Production must never call
`localhost` or `127.0.0.1` from the browser.

Copy `.env.production.example` to `.env.production` before building Firebase Hosting:

```env
VITE_API_BASE_URL=https://your-node-server-public-url.example.com
VITE_AI_SERVICE_BASE_URL=https://your-fastapi-public-url.example.com
```

`VITE_API_BASE_URL` is used for document upload through Node/Express.
`VITE_AI_SERVICE_BASE_URL` is used by AI Chat for direct chat and task-draft rewrite endpoints.

If Firebase Hosting shows a popup like `Upload dang loi vi ban web production dang goi API local`,
the production bundle was built without real backend URLs. The browser is trying to call
`http://localhost:5000` from the user's machine, which cannot work on a public website.

Before deploying Firebase Hosting, build with real public backend URLs:

```powershell
Copy-Item .env.production.example .env.production
# Edit .env.production and replace both URLs with deployed HTTPS services.
npm run build
firebase.cmd deploy --only hosting
```

Production upload must call a public HTTPS Node/Express endpoint:

Production upload must call a public HTTPS Node/Express endpoint:

```text
https://your-node-server-public-url.example.com/api/analyze-document
```

## 2. Node/Express server environment

Copy `server/.env.example` to `server/.env` or configure these variables in the hosting dashboard:

```env
PORT=5000
AI_SERVICE_URL=https://your-fastapi-public-url.example.com/analyze-document
CLIENT_ORIGINS=https://tamcam---ai.web.app
```

Use comma-separated values for multiple frontend domains:

```env
CLIENT_ORIGINS=https://tamcam---ai.web.app,http://localhost:5173,http://localhost:5175
```

Node/Express start command:

```powershell
npm install
npm start
```

### Semantic RAG / document search environment

Set these only on the Node/Express server. Do not put embedding secrets in
Firebase Hosting or any `VITE_` variable:

```env
RAG_EMBEDDING_PROVIDER=openai-compatible
RAG_EMBEDDING_BASE_URL=https://api.openai.com/v1
RAG_EMBEDDING_MODEL=your-multilingual-embedding-model
RAG_EMBEDDING_API_KEY=your_server_side_embedding_key
RAG_EMBEDDING_DIMENSIONS=
RAG_EMBEDDING_BATCH_SIZE=16
RAG_EMBEDDING_TIMEOUT_MS=12000
RAG_VECTOR_STORE=firestore-native
RAG_VECTOR_DISTANCE_MEASURE=COSINE
RAG_VECTOR_DISTANCE_THRESHOLD=
```

After setting the env vars and deploying the Firestore vector index, verify with:

```powershell
$env:REQUIRE_PRODUCTION_RAG="1"
npm run test:semantic-rag:production
```

If the check reports `productionVerified: false`, Tấm Cám will keep working in
degraded retrieval mode, but P3 semantic RAG is not production-verified yet.

## 3. FastAPI AI service environment

Copy `ai-service/.env.example` to `ai-service/.env` or configure these variables in the hosting dashboard:

```env
AI_PROVIDER=groq
GROQ_API_KEY=your_groq_api_key_here
GROQ_MODEL=openai/gpt-oss-20b
GROQ_FALLBACK_MODELS=
CLIENT_ORIGINS=https://tamcam---ai.web.app
```

FastAPI start command:

```powershell
pip install -r requirements.txt
python -m uvicorn app:app --host 0.0.0.0 --port $env:PORT
```

If the host does not provide `$env:PORT`, use `--port 8000`.

## 4. Minimum beta checklist

- Frontend build passes with `npm run build`.
- Node server can call FastAPI through `AI_SERVICE_URL`.
- FastAPI starts with a valid `GROQ_API_KEY`.
- Firebase rules allow each user to access only their own data.
- Upload document works with PDF, DOCX, TXT, CSV/XLSX.
- Chat can answer about the latest uploaded document.
- Creating task from chat and upload result writes to Firebase.
- Calendar shows created tasks and warns about schedule conflicts.

## 5. Firebase rules

Deploy Firestore rules before public beta:

```powershell
firebase use tamcam---ai
firebase deploy --only firestore:rules
```

See `docs/FIREBASE_RULES.md` for the full rule explanation and verification checklist.

## 6. Production health check

After deploying frontend, Node/Express, and FastAPI, open:

```text
https://your-frontend-domain.example.com/health
```

Expected result:

- Frontend: OK.
- Node / Express: OK.
- FastAPI AI Service: OK.
- AI provider: OK after pressing `Test AI`.
- Firebase Auth: OK when a user is signed in.

Health endpoints:

```text
GET https://your-node-server-public-url.example.com/api/health
GET https://your-fastapi-public-url.example.com/health
GET https://your-fastapi-public-url.example.com/health?probe=ai
```

How to read AI provider errors:

- `keyConfigured: no`: missing `GROQ_API_KEY` or active provider key in FastAPI environment.
- `errorKind: permission-denied`: usually invalid key, wrong project, disabled API, or provider 403.
- `errorKind: quota-or-rate-limit`: quota/rate limit issue, usually provider 429.
- `probe: skipped`: health loaded, but you have not pressed `Test AI` yet.

Do not run `Test AI` repeatedly during demos because it makes a real provider API call.

You can also run the same health check from terminal:

```powershell
npm run health
```

To test the active AI provider with a real API call:

```powershell
npm run health:ai
```

For production URLs, set environment variables before running:

```powershell
$env:VITE_API_BASE_URL="https://your-node-server-public-url.example.com"
$env:VITE_AI_SERVICE_BASE_URL="https://your-fastapi-public-url.example.com"
npm run health:ai
```
