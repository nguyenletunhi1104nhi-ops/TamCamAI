# TAMCAMAI — FULL PROJECT AUDIT & PROJECT STATUS REPORT

**Ngày audit:14/12/2026, Asia/Ho_Chi_Minh.** Repository `C:/Users/ADMIN/Documents/TamCamAI-Web`, Windows/PowerShell, branch `main`, HEAD `579627deed39830c04b2a6f0b553a8dfa34ad1d9`, working tree dirty. Mã chưa commit là một phần đối tượng audit; commit hash không mô tả đầy đủ bản local. Mục tiêu: quyết định ưu tiên ổn định và điều kiện phát hành, không phát triển tính năng.

File **THAM KHAO (1).docx** được dùng tham khảo bố cục trình bày: tổng quan/thực trạng → thiết kế → kiểm thử/đánh giá → hạn chế → hướng phát triển. Đó là tài liệu quản lý kệ hàng, không phải spec TamCamAI; không sao chép domain, KPI hoặc kết quả mô phỏng sang sản phẩm này. Nội dung đánh giá dưới đây xuất phát từ source/config, kết quả chạy mới và evidence lịch sử được phân biệt rõ.

Tài liệu hỗ trợ: [ma trận chức năng](TAMCAM_MODULE_STATUS_MATRIX.md), [security findings](TAMCAM_SECURITY_FINDINGS.md), [test verification](TAMCAM_TEST_VERIFICATION_REPORT.md), [prioritized backlog](TAMCAM_PRIORITIZED_BACKLOG.md). Dữ liệu máy đọc, logs và metadata chỉ đọc: `artifacts/project-audit/2026-12-14/`.

## 1. Executive Summary

**TamCamAI là sản phẩm cá nhân có AI hỗ trợ khá sâu, cộng với nền tảng cộng tác nhóm đã hoạt động trong local emulator. Chưa có đủ bằng chứng để chứng nhận toàn hệ thống READY FOR PRODUCTION hoặc công bố phần trăm hoàn thành tổng thể.** Khuyến nghị ưu tiên stabilization/security/staging, không mở thêm module ngay.

- Source có quản lý công việc/lịch cá nhân, thống kê, upload/trích text, hybrid AI Chat/RAG, proposals có xác nhận và backend actions. Workspace/RBAC/Group Chat là code local có test thực, nhưng chưa nằm trong deploy backend hiện hành.
- Catalog audit135 hàng, loại DM1–1: **77 IMPLEMENTED,14 PARTIALLY IMPLEMENTED,2 UI ONLY,6 DESIGN ONLY,36 NOT IMPLEMENTED**. Một hàng có thể gom các thao tác liên quan; có hàng thuộc roadmap tương lai. Không chia77/135 để gọi là tiến độ của scope đã duyệt.
- Fresh verification33 suite/check entries: **31 PASSED,1 FAILED,1 BLOCKED**, không phải số individual cases.83 Python tests,63 deterministic AI cases,17 group emulator groups,13 group browser groups,19 workspace integration groups,33 personal Rules assertions được báo riêng. Harness onboarding lỗi JSON module; root lint timeout khi quét artifacts, nhưng scoped222 source files0 errors/warnings.
- Render MCP xác minh metadata14/12: Production Node/FastAPI `live` tại **6d0bdb7**, staging tại **3f41b44**. Local HEAD579627d+dirty khác cả hai. Source release6d0bdb7 không có `/workspaces` routes. Web staging GET200; Production/root backends timeout10s từ môi trường audit nên runtime accessibility **UNKNOWN**, không kết luận sập.
- Rủi ro lớn: chưa có clean release/config/Rules chain; advisory trên đường parser/upload; purge local key sai; retention vô thời hạn thiếu user notice/operational lifecycle đầy đủ; personal reads/history chưa bounded từ DB; AI quality chưa được independent review đầy đủ.
- **Kết luận phát hành: READY FOR LOCAL DEMO** đối với các slice được kiểm chứng, có fixture/emulator rõ ràng. Mở beta/Production cho toàn scope hoặc tự bật nhóm: **NOT READY**. Đây là đánh giá toàn sản phẩm, không phủ nhận website cá nhân đã từng deploy.

## 2. Project Overview

**TamCam AI**, định vị **AI-powered Academic & Productivity Workspace** cho sinh viên và người cần quản lý công việc/học tập/tài liệu/lịch. Giá trị hiện có: kết nối dữ liệu cá nhân vào chat, truy xuất nguồn có kiểm quyền, đề xuất hành động có xác nhận, task/calendar dùng chung quy tắc trạng thái, cộng tác task và chat nhóm tách scope.

Scope hiện thực gồm personal productivity/AI và vertical slice nhóm. Academic subject/semester/room model, Kanban, durable reminders, group documents/calendar/analytics/AI chưa hoàn chỉnh hoặc chưa có. Direct Messaging1–1 DEFERRED, không đưa vào phạm vi bắt buộc. Không có bằng chứng nhu cầu voice/video/social.

Stack: React19, React Router7, Vite8/Tailwind4, Firebase Auth/Firestore/Storage SDK init, Node/Express5, FastAPI/Pydantic/Python, OpenAI-compatible adapters, Recharts, react-markdown/GFM/sanitize/highlight/KaTeX, PDFParse/mammoth/JSZip/XLSX. Root package version0.0.0, Node package1.0.0 không phải một version hệ thống thống nhất; cloud provenance cần SHA + artifact/config.

Dev: localhost frontend5173/Node5000/FastAPI8000; local emulator8093/Auth9098 phục vụ audit. Staging có Firebase project/site `tamcam-ai-staging-20261206`, Node/FastAPI Render tương ứng. Production Firebase site `tamcam---ai`, Node `tamcamai.onrender.com`, FastAPI `tamcamai-1.onrender.com`. Không đổi môi trường hoặc cấp thêm service/key/IAM trong audit.

## 3. Repository Statistics

Đo bằng filesystem walker trong `inventory.mjs` trước tạo báo cáo. Exclude `node_modules`, venv, pycache, generated/build/dist/artifacts/.firebase, old local release copies và downloaded DocEE-en. Không đếm dataset JSON/binaries/lockfile như mã nguồn. Physical lines gồm blank/comments; nonblank không phải AST statement count.

| Language/extension | Files | Physical lines | Nonblank lines |
|---|---:|---:|---:|
| Python.py |50|11,172|9,720|
| JavaScript.js |76|18,053|16,086|
| JavaScript.mjs |57|7,427|7,025|
| React.jsx |99|16,742|15,020|
| CSS |8|686|667|
| HTML |1|13|13|
| **Tổng** |**291**|**54,093**|**48,531**|

20 page entry JSX files,62 UI component files,56 backend runtime modules,37 service/support modules (không phải37 deployed services),60 test/eval/operational files,54 technical Markdown docs trước audit.35 explicit business API registrations:29 Node/6 FastAPI; OpenAPI/docs auto-routes và middleware mounts không tính endpoint riêng.22 concrete frontend route paths + wildcard; aliases Login và auth guards không phải module nghiệp vụ mới.

Git baseline299 status entries:100 tracked modifications/deletion entries và199 untracked entries theo porcelain; không đồng nghĩa299 source files vì Git collapse directories. Đã có `D docs/FIREBASE_RULES.md` từ trước audit, không khôi phục/xóa thêm. Main commit gần nhất có lịch sử tháng08/2026; các phase December phần lớn ở dirty tree/release branches khác. Branches local: main, codex/release-20261203, codex/staging-20261206, codex/deploy-ai-20261206, codex/fix-ai-health-timeout, codex/fix-calendar-notes-20261207. Không fetch/reset/stage/commit/push.

Largest files tính cùng quy ước physical: Chat.jsx khoảng7,962 dòng, FastAPI app.py5,401, extractTasks.js3,800, server/index.js2,380; số output largest có thể cộng một terminal newline. Đây là nợ bảo trì đáng kể, không chứng minh tự thân chức năng sai.

## 4. Current System Architecture

Các sơ đồ mô tả đường hiện hữu. Nét tới AI provider chỉ áp dụng route thực gọi model; không phải mọi câu trả lời đều qua GPT-4o. Không có dedicated durable notification worker, original-file storage pipeline hoặc group AI service được bật.

### System Context

```mermaid
flowchart LR
  U[Người dùng] --> WEB[TamCamAI web]
  WEB --> AUTH[Firebase Authentication]
  WEB --> DATA[Firestore dữ liệu cá nhân và nhóm]
  WEB --> NODE[Node API]
  WEB --> PY[FastAPI AI]
  NODE --> DATA
  NODE --> PY
  PY --> LLM[Provider khi route cần LLM]
```

### Container

```mermaid
flowchart TB
  HOST[Firebase Hosting SPA] --> REACT[React frontend]
  REACT --> SDK[Auth và Firestore SDK]
  REACT --> API[Render Node Express]
  REACT --> AI[Render FastAPI]
  API --> ADMIN[Firebase Admin SDK]
  ADMIN --> FS[Cloud Firestore]
  SDK --> FS
  API --> AI
  API --> EMB[Embedding provider khi semantic retrieval]
  AI --> MODEL[Configured LLM adapter]
```

### Component

```mermaid
flowchart LR
  ROUTE[AppRoutes và guards] --> LAYOUT[MainLayout Header Sidebar]
  LAYOUT --> PERSONAL[Dashboard Tasks Calendar Analytics]
  LAYOUT --> CHAT[Personal Chat và composer render components]
  LAYOUT --> GROUP[Workspaces và GroupChat]
  CHAT --> SERVICE[API client context RAG action services]
  GROUP --> WS[Workspace API và scoped SDK listeners]
  PERSONAL --> HOOKS[Personal task/event hooks]
```

### Data Flow

```mermaid
flowchart LR
  INPUT[User input hoặc file] --> CHECK[Auth scope validation]
  CHECK --> READ[Owned query hoặc extraction]
  READ --> SELECT[Select bound context]
  SELECT --> ANSWER[Rule hoặc model answer]
  ANSWER --> UI[Metadata source preview draft UI]
  UI --> CONFIRM[User confirmation khi có mutation]
  CONFIRM --> WRITE[Authorized write và readback]
  WRITE --> SNAP[SDK snapshots cập nhật màn hình]
```

### Authentication

```mermaid
sequenceDiagram
  participant U as Người dùng
  participant R as React
  participant F as Firebase Auth
  participant B as Node hoặc FastAPI
  U->>R: Email/password
  R->>F: signIn
  F-->>R: Session và ID token
  R->>B: Bearer token
  B->>B: Verify signature issuer audience expiry
  B-->>R: Response hoặc401/503
```

### Authorization

```mermaid
flowchart LR
  TOKEN[Authenticated UID] --> SCOPE{Personal hay supported group}
  SCOPE -->|Personal| OWNER[Owner check theo userId]
  SCOPE -->|Group task/chat| MEMBER[Current workspace và membership]
  MEMBER --> FIELDS[Role ownership allowed fields revision]
  FIELDS --> TX[Atomic transaction và operation claim]
  SCOPE -->|Unsupported group AI| DENY[501 trước provider hoặc write]
```

### AI Processing

```mermaid
flowchart TB
  Q[Input và conversation request lock] --> LOCAL{Query nghiệp vụ đơn giản}
  LOCAL -->|Có| RULE[Shared productivity/local handler]
  LOCAL -->|Không| CONTEXT[Context retrieval có chọn lọc]
  CONTEXT --> ROUTER[Intent hybrid routing]
  ROUTER --> MODEL[LLM khi cần reasoning/document]
  ROUTER --> HANDLER[Planner hoặc local draft]
  MODEL --> POST[Response validation metadata actions]
  HANDLER --> POST
  RULE --> RENDER[Render human source label]
  POST --> RENDER
```

### RAG Pipeline

```mermaid
flowchart LR
  FILE[Upload buffer] --> PARSE[PDF DOCX TXT và parsers]
  PARSE --> TEXT[Extracted text và chunks]
  TEXT --> SAVE[Personal document theo UID]
  TEXT --> EMBED[Semantic embedding khi configured]
  EMBED --> VECTOR[Firestore native hoặc scan adapter]
  VECTOR --> RET[Owned relevant candidates]
  RET --> CANON[Canonical doc hash/chunk recheck]
  CANON --> PROMPT[Bound untrusted evidence]
  PROMPT --> QA[Answer và citations]
  QA --> SOURCE[Source preview reauthorizes]
```

### AI Action

```mermaid
sequenceDiagram
  participant U as Người dùng
  participant C as Chat UI
  participant N as Node runtime
  participant D as Firestore
  C-->>U: Structured proposal
  U->>C: Chỉnh sửa hoặc xác nhận
  C->>N: Token payload confirmation hash idempotency key
  N->>N: Auth owner allowlist schema confirmation
  N->>D: Claim execution rồi mutation
  N->>D: Readback và audit
  N-->>C: Verified result hoặc error
```

### Group Chat

```mermaid
flowchart LR
  SDK[Active chat real SDK listeners] --> VIEW[Scoped message window và refs]
  SEND[Send edit own delete read cursor] --> NODE[Authenticated Node chat route]
  NODE --> AUTHZ[Shared current authority transaction]
  AUTHZ --> MSG[Message channel claim và cursor]
  MSG --> SDK
  AUTHZ -->|Own delete| VAULT[Private indefinite retention vault]
  REVOKE[Membership revoke listener] --> CLEAR[Abort unsubscribe clear UI]
```

### Workspace Isolation

```mermaid
flowchart TB
  PERSONAL[Personal adapters] --> TOP[Top-level tasks events documents conversations userId]
  GROUP[Group adapters] --> SUB[workspaces wid tasks channels messages members]
  GROUP --> CANON[Canonical membership and role per workspace]
  CANON --> SUB
  OTHER[Foreign UID wid resource or expired membership] --> DENY[Deny no fallback into personal]
```

## 5. Module Inventory

17 modules có trong catalog: account/auth; dashboard; tasks; Kanban; calendar/academic; documents; personal AI; RAG; AI actions; workspace; RBAC; group human chat; workspace AI; analytics; notifications; settings/privacy; welcome/health/memory/data-analysis/other.

Chưa có module hoàn chỉnh cho Kanban, academic subject/semester/exam room/import, closed-app reminders, group calendar/docs/analytics hoặc positive Workspace AI. “Lịch thi” có thể là event title, không chứng minh academic domain entities. Recurrence metadata/parser có, chưa có bằng chứng full series expansion/exceptions UI. Storage SDK init có nhưng không có lưu/mở file gốc.

## 6. Functional Status Matrix

[Ma trận135 hàng + một hàng DM deferred](TAMCAM_MODULE_STATUS_MATRIX.md) là bảng đầy đủ UI/backend/DB/auth/tests/flags/deployment/implementation/verification/evidence theo từng module. Nó là catalog kiểm kê, không scope baseline mới.

| Dimension | Kết quả được phép kết luận |
|---|---|
| Implementation |77 implemented,14 partial,2 UI-only,6 design-only,36 absent trên135 audit rows; một số hàng tương lai |
| Verification |Các mức fixture/local/emulator tách riêng; không coi một module mọi subfeature đều được test |
| Deployment |Group routes không có trong release source hiện hành: NOT DEPLOYED; personal deployment lịch sử có, current per-feature E2E UNKNOWN |
| Confidence |Cao với route/code/file counts và deterministic evidence; thấp/UNKNOWN với cloud UI/data quality/load/live AI14/12 |

Không có hàng nào STAGING VERIFIED hoặc PRODUCTION VERIFIED chỉ vì báo cáo cũ pass. Module UI-only gồm avatar preview chưa persist và theme option chưa có hệ thống theme hoạt động đầy đủ.

## 7. STPM Requirements Traceability

Baseline sáu FR lấy từ yêu cầu audit hiện hành và đối chiếu tài liệu13A. File Word tham khảo không được dùng thay STPM specification. Chưa có approved acceptance denominator chi tiết đủ để tính phần trăm STPM.

| FR | Yêu cầu | Hiện có | Còn thiếu | Implementation / Verification | Evidence / bước tiếp |
|---|---|---|---|---|---|
| FR-01 | Đăng nhập và quản lý tài khoản | Email register/login, persistent session, displayName/profile, logout; invite email verification | Password reset/Google Sign-in/delete account lifecycle chưa có | PARTIALLY IMPLEMENTED; session/auth/RSA fixtures và group Auth Emulator verified | Login/Register/firebase/Profile; chốt account acceptance trước beta |
| FR-02 | Công việc và Kanban | Task CRUD/checklist/status/filter/detail, lifecycle timestamps | Kanban/DnD/order persistence/keyboard alternative | PARTIALLY IMPLEMENTED; task sync fixtures pass; board NOT TESTED vì chưa có | taskState, taskMutations; Phase14A sau duyệt |
| FR-03 | Lịch học và lịch thi | Personal day/week/month/agenda, event CRUD/conflicts/tasks/multi-day | Subject/term/room model, academic import, recurring series đầy đủ | PARTIALLY IMPLEMENTED; Calendar browser10 sizes + fixtures pass | WeekView/calendar utilities; Phase14B |
| FR-04 | Cá nhân/nhóm/phân công | Isolated workspace create/invite/accept/create/assign/progress/revoke | Role/owner/archive lifecycle rộng, group adjunct modules; cloud rollout | PARTIALLY IMPLEMENTED;19 integration+5 browser groups, GroupChat supplements | WorkspaceService/Rules; close13B staging gate |
| FR-05 | Thống kê tiến độ | Personal counts/completion/overdue/category/priority; completedAt timeline | Group/subject analytics, report export/time filter chuyên dụng | PARTIALLY IMPLEMENTED; shared status/sync fixtures pass | Analytics/taskState/WeeklyProgress; Phase16 chỉ scope duyệt |
| FR-06 | Nhắc hạn thông minh | Browser/in-app reminders khi mở app, permission effect và local dedup | Durable24h/12h/2h scheduling, email/push, dispatch retry/receipt | PARTIALLY IMPLEMENTED; onboarding harness FAILED, không claim closed-tab behavior | NotificationManager; Phase17 nếu acceptance bắt buộc |

NFR: responsive có local geometry; security có deterministic authz/Rules nhưng dependency/cloud gaps; reliability có cancellation/idempotency nhưng chưa load/chaos; maintainability bị ảnh hưởng monolith; performance/billing không có production measurements. Không dùng 500 virtual users/99% accuracy hoặc ngân sách giả lập trong tài liệu học thuật làm số đo thật. AI/RAG/actions/group human chat là phần mở rộng ngoài sáu FR, không tự bù điểm cho missing Kanban/reminders.

## 8. Frontend Assessment

Điểm tốt: routes lazy/Suspense, MainLayout responsive, shared tokens/Button/StateMessage/SectionHeader/badges; shared task-state và daily schedule; rõ loading/empty/error ở task/group; epoch/abort/account/scope guards cho chat/group; sanitizing Markdown và source preview; menu/keyboard hooks.

Nợ chính: Chat.jsx gần8k dòng và AnalysisResult1.2k; nhiều business parser/planner trong component bên cạnh Node/Python rules, dù có shared JSON contract; nhiều inline state/effects/optional fallback. Disabled lint rules `exhaustive-deps`,`purity`,`set-state-in-effect` giảm khả năng phát hiện regressions, không có nghĩa từng effect sai. Root lint config chỉ ignore dist làm audit quét artifact copies; intended222 sources sạch nhưng CI command gốc bị BLOCKED180s.

Confirmed UX/privacy bug: Settings.clearLocalData xóa key legacy, không xóa UID-suffixed Chat keys (SEC-03). Profile avatar chỉ `URL.createObjectURL`, chưa persist khi Save; không thấy revokeObjectURL, risk memory khi đổi ảnh nhiều lần. Theme “Tự động theo hệ thống” là option lưu, chưa có dark/system theme consumer rõ. Nên phân biệt settings saved và behavior applied; không gọi những control đó đã hoàn thiện.

Personal task/event hooks query theo UID và cleanup, nhưng nhận toàn dataset. UI giới hạn messages/conversations không làm giảm DB history fetched. Một số profile/settings/header subscriptions reset theo effect, chưa có fresh browser account-switch coverage rộng như chat. Không kết luận cross-user leak khi chưa tái hiện.

## 9. Backend Assessment

35 explicit API registrations có source:line và middleware trong [API inventory tại test evidence](../artifacts/project-audit/2026-12-14/api-table.md). Node workspaces mounted trước unsupported-group boundary; auth middleware + UID limiter. Personal action runtime allowlists six action types, verifies confirmation/hash/UID, writes/readback/audit. Memory routes scope UID. Document source/retrieval rechecks canonical document owner/hash/chunk. FastAPI AI endpoints đều có dependency Firebase, public root chỉ liveness/config; Python83 tests xác nhận.

Điểm cần củng cố: Node index2380/App.py5401 dòng; API chưa versioned contract chung, public health/config có thể cho biết topology/model nhưng không đưa secret; Node health hỏi AI root không là paid probe. Rate limiter per-process. Error response thường generic và không raw payload; một số text English còn. JSON body256KB, upload10MB nhưng chưa parser CPU/decompressed budget. Structured validation custom JS/Pydantic, không tự cài thêm schema lib.

Group transaction shared authority tránh bộ RBAC riêng; resource/membership/revision/claim cùng atomic write. Personal AI execution claim và mutation tách bước: fixture retry/readback tốt, chưa có fresh process-crash/reconciliation test giữa hai bước. Không nói idempotency bảo đảm exactly-once mọi failure mode.

## 10. Database Assessment

Schema suy từ read/write sites, không quét dữ liệu người dùng thật:

| Collection/path | Ownership/scope và fields chính | Lifecycle/index/risks |
|---|---|---|
| users/{uid} | Profile/settings theo UID; Firebase Auth account riêng | Client profile không phải canonical group role; export/delete policy chưa có |
| tasks/{id} | userId,title,status/completed,completedAt,deadline,dates/times,priority,checklist,reminder,recurrence | Direct personal SDK hoặc owner-checked actions; status JSON shared; legacy thiếu completedAt không backfill |
| calendarEvents/{id} | userId,start/end,allDay,timezone,taskId,recurrence | Same-owner linked task; merge tránh duplicate; metadata recurrence chưa series engine |
| documents/{id} | userId,extracted text,metadata,documentChunks,sourceHash | No original binary; stale vector/source rehydration guard |
| documentVectors/{id} | userId,documentId,embedding,index/version,metadata | Admin-only; native indexes1536 dims có trong local config; effective cloud index UNKNOWN |
| chatConversations/{id} | userId,messages,title/summary,updatedAt | Embedded full messages + list getDocs; size/read growth; local UID cache |
| chatFeedback/{id} | userId,feedback | Local Rules owner; old Prod snapshot deny → feedback cloud chưa xác minh hiện hành |
| users/{uid}/memories/{id} | Confirmed personal preferences | Server writes, UID scope, bound context |
| aiActionExecutions / aiActionLogs | UID-key claims/action fingerprint/status/audit | Claims/log client write deny; operation recovery gap mentioned |
| workspaces/{wid} | canonical ownerId,state,revision,memberCount | Active/archived; no personal migration |
| members / memberSecrets / inviteEpochs / invitations | Public directory versus private recipient/token hashes,TTL/generation | Fixed roles, epoch revocation; raw token returned once, no public secrets |
| workspaces/{wid}/tasks/{id} | wid,assigneeId+generation,revision,checklist/status,timestamps | Backend-only writes; assigned-only Member fields |
| channels/general/messages + readStates | wid,uid,sequence,revision,server time; cursor generation | Message window30/120, private own cursor; no group AI conversation reuse |
| chatRetention/{mid} | Deleted final content/ref,retention indefinite | Admin-only vault; no TTL/restore/public read; cloud IAM/backups unknown |
| users/{uid}/workspaceRefs / workspaceOperationClaims | ID-only discovery; global UID+operation hash | Discovery not auth; canonical membership checked again |

Local indexes cover vectors(userId/documentId), tasks(userId/createdAt), calendar(userId/startDate). No Storage Rules file/deployment configured for original-file support. No schema migrations in audit. Duplicate/orphan record counts, invalid timestamp frequency or real data volume **UNKNOWN** because no cloud data scan. Current validators prevent several invalid new writes; not a retrospective guarantee of legacy data.

38 original D01–D38 access paths have been re-reviewed with change notes in [test verification](TAMCAM_TEST_VERIFICATION_REPORT.md). Original-file path D38 remains unsupported, D34 durable job absent, D36 purge bug persists. Canonical group adapters supplement, do not rename/overwrite the personal inventory.

## 11. AI Assessment

Local nonsecret config read14/12: `AI_PROVIDER=openai`, `OPENAI_MODEL=gpt-4o`, reasoning model empty. Source supports OpenAI/Groq/Gemini, optional configured fallback/reasoning paths; legacy variable/function names `gemini_model`/`ask_gemini_work_assistant` do not establish which provider ran. Actual current cloud env/model call is **NOT VERIFIED**: root requests timed out and no paid prompt executed.

Actual routing: simple productivity queries can execute in browser shared local handlers; FastAPI hybrid route handles reasoning/general/document prompts with provider when appropriate, local literal calendar notes/task drafts/planners/clarification/fallback otherwise. RAG may combine retrieval+LLM. Model displayed only when current metadata proves call/source; technical intent labels hidden from normal UI. Metadata tracks origin, request/conversation IDs, timing and token usage when supplied; no calibrated confidence percentage claimed.

Context: selective12 task/event items,6 relevant evidence/history selection,18KB byte budget at Python boundary; Node context builder still reads full owned tasks/events before select. Byte cap is not token count. Document evidence reloaded canonically by bearer/owner/hash; task/event direct request context remains client supplied and bound, not DB-canonical. Client businessQuery is explicitly discarded by request_context.py; do not misreport it as server-authority bypass. Group boundary501 prevents positive group AI/RAG/actions until supported.

| Năng lực | Implementation evidence | Chất lượng hiện hành |
|---|---|---|
| General conversation, tiếng Việt, reasoning, instruction following | Configured provider path; historical true calls | Fresh independent LLM evaluation NOT TESTED; không chấm % |
| Multi-turn/personal context | Selected history/limits; current fixture tests | Long real10/20/30-turn sessions chưa có evidence đủ; history cap có tradeoff |
| Task/calendar retrieval/overdue/priority | Shared status/date rules, six business questions, JS/Python parity | FIXTURE VERIFIED; không dựa deadline làm completion time |
| Document QA/citations/groundedness/hallucination | Canonical evidence and source guards; historical semantic smoke | Retrieval/answer precision broad sample UNKNOWN; cần human rubric |
| Planning/decomposition | Local planners + LLM when reasoning; structured validation | Deterministic logic có test; plan usefulness/personalization thật chưa đánh giá đủ |
| Actions generation/execution | Proposals/confirmation/owner/schema/idempotency/readback | Fixture + historical staging evidence; crash recovery chưa verified đầy đủ |
| Workspace isolation/security/privacy | Unsupported positive group AI deny; personal owner checks | Negative gate verified; positive group capability DESIGN ONLY |
| Error recovery/response consistency | Locks/cancel/finite retry/provenance/account guards | Fixture/browser scopes pass, không production SLO |

Maturity: code đã có các năng lực Level1 Basic,Level2 Context-aware,Level3 RAG vàLevel4 Action Assistant ở personal scope. Verification hiện hành phần lớn fixture/local; historical staging chứng minh một slice RAG/action. **Không đủ gọi Level5 autonomous multi-module productivity agent hoặc group AI hoàn thiện.** Đây là maturity theo capability, không IQ chatbot.

## 12. RAG Assessment

Đây có pipeline RAG thật trong code: extraction→chunking→embedding→vector search→canonical rehydrate→bound evidence→answer/citations/source preview. Không chỉ dán toàn tài liệu vào prompt. Có adapter native Firestore, Node scan và memory/lexical degraded paths; semantic mock trong test không phải provider embedding thật.

Current parser test4 files: TXT/PDF text/DOCX đạt, scanPDF0 chars → không OCR. Original binary không persist (`originalAvailable:false`), vì vậy preview là excerpt, không mở đúng PDF page từ storage. Page chỉ hiện nếu metadata thật có, không bịa. Personal document/chunk/hash quyền được recheck để loại stale/deleted/foreign candidates; injection content được coi untrusted, không tự tạo action.

Historical staging reports/raw smoke đã có TXT→OpenAI embedding1536→native Firestore→GPT4o QA/source, nhưng chưa broad corpus Recall@K/MRR/Citation Accuracy đủ đại diện. Audit14/12 không gọi embedding/LLM mới, không suy ra chất lượng semantic hiện hành từ deterministic lexicon tests. Group documents/RAG chưa có canonical positive scope; deny đúng là trạng thái an toàn, không “group RAG completed”.

## 13. AI Action Assessment

Six allowlisted actions: create/update/deleteTask và create/update/deleteCalendarEvent. User confirmation hash gắn action/type/arguments/key; schema validates allowed fields/date/time/checklist; backend checks owner/linked refs, conflict và readback; UI không báo saved chỉ vì có draft JSON. Tests hiện hành14 runtime groups, calendar/action proposal/review/lifecycle fixtures đạt. Group human task/chat transactions khác personal AI runtime và không gửi tin sang model.

Chưa có positive group actions, scheduler side effects hay arbitrary tool/code execution. Không có proof exactly-once khi process chết giữa claim execution và mutation; cần reconciliation/fault injection. Document content không là permission grant. User có thể chỉnh/reject proposal; restart/cancel frontend không bảo đảm mutation server chưa commit, cần authoritative result.

## 14. Workspace & RBAC Assessment

DEC01–08 **APPROVED** theo ledger §13 policy13A và user approval lịch sử; các bảng pending trong phần review cũ là historical, không thay ledger hiện hành. Approved slice create/invite/accept/createTask/assign/progress/revoke, không migration personal. Fixed Owner/Leader/Member; singular canonical Owner; Leader mời Member nhưng không đổi role/revoke; assigned Member chỉ status/checklist completion.

Service rechecks current workspace/member state trong transaction, assignee generation chống phục hồi nhiệm vụ cũ khi rejoin, verified invitation recipient/current inviter/48h hash token/epoch chống replay. Fields có allowlist,revision/operation claim binding, secrets tách public directory.19 integration groups và5 browser groups pass mới; cloud IAM/currentAuth directory/delivery/Rules chưa kiểm14/12. Role changes, Owner transfer/leave, full task editor/cancel/archive management không nằm trong shipped slice.

## 15. Group Chat Assessment

Human chat riêng, một general channel; không dùng AI conversations, không gửi contents sang provider. Real SDK17 integration+13 browser groups pass mới: send/receive/edit/own delete/reply/pagination/read cursor/task reference/retry dedup/isolated scope/revoke/offline/archive/spam/XSS. Initial30 messages, max120-window; references batch10,5s visible-bottom read debounce. New/rejoin member đọc toàn history khi active là policy đã duyệt.

Deleted final text giữ **vô thời hạn** trong private chatRetention; Owner/Member/sender SDK deny, no read API. Operational cloud IAM/backups/deletion rights chưa kiểm; app dialog chỉ nói giữ backend, chưa nói indefinite. Không đổi policy; trước beta cần notice/data-request handling (SEC-04). No abuse-report/moderation/restore/attachments/AI summarization trong MVP. Avatar initials, chưa profile-photo pipeline; unread là channel positions từ read cursor, bao gồm own/tombstone, không đồng nghĩa push notification.

## 16. Security & Privacy Assessment

[Security report](TAMCAM_SECURITY_FINDINGS.md) có7 findings kèm source:line,root cause,impact,evidence,safe reproduction,remediation và verification criteria. Không chứng minh cross-user/group unauthorized access trong suites đã chạy. Source auth/owner/Rules/server-write controls đáng kể, nhưng không đủ để nói an toàn tuyệt đối.

P0 gate: clean artifact/config/Rules chain trước group rollout. P1: parser/upload advisories; correct targeted cache purge; explicit indefinite-retention notice + operational access/data lifecycle. npm audit backend6/root38 affected packages, không44 unique exploits; package severity Critical không tự là app Critical. Các advisory reachability/configuration cần triage; không nâng dependencies trong audit.

CORS allowlist không thay token auth; bearer authorization header giảm reliance cookie/CSRF nhưng chưa pentest mọi browser policy. No arbitrary SQL/code execution tools; Markdown skipHtml/sanitize/safeURL; group messages plaintext. Firebase public config không phải OpenAI secret. New build secret-format scan37 JS assets pass, không bảo đảm phát hiện mọi encoding. Effective cloud Storage Rules/Firestore Rules/IAM/token revocation/logs/backup access ngày14/12 UNKNOWN. Không đọc user data để chứng minh an toàn.

## 17. UI/UX Assessment

Design tokens đã có brand `#ec4899`, primary `#db2777`, soft pink surface accent, neutral background `#f7f8fa`, white cards, consistent spacing/radius/type/icon/transition. Main/sidebar layout adapt; Dashboard container queries; Calendar mobile day/strip/info panel; AI Chat flexible viewport/composer/source controls. Không đổi UI màu hồng trong audit.

Observed fresh screenshots: group390×850, Calendar390/1530, Personal Chat614×678. Chữ và controls nằm trong viewport, content dài wrap/scroll nội bộ; safe composer, menu/header gọn. Calendar info sheet ở trạng thái mở trong ảnh là do test chủ động mở, không coi overlay là layout bug. Không tạo ảnh giả.

UX gaps: source-only review Login/Settings/Profile thấy placeholder-only auth labels, alerts/confirms native, avatar preview không persist, theme option chưa phản ánh; notification text đúng “khi đang mở ứng dụng”, nhưng24/12/2h scheduler thiếu. Personal document management thiếu binary preview/delete lifecycle đầy đủ. Header/panel còn nhiều layers ở một số màn; không hứa full UI consistency vì chưa mở toàn pages trong10 widths. Keyboard/IME/chat browser có fixtures; physical mobile keyboard/screen reader/contrast/reduced motion chưa đủ để chứng nhận WCAG2.2AA.

## 18. Performance Assessment

Build mới: Vite6.84s bundler runtime, full subprocess10.840s có startup/I/O. Lazy Chat bundle khoảng230.46KB, gzip68.64KB; firebase-core489.22KB, react-vendor355.38KB và chart-vendor396.60KB (raw build log). Không cộng mọi lazy chunks thành initial-transfer size; chưa đo waterfall/Lighthouse/real device CPU.

Personal Chat fixture12 composer updates không tạo thêm Markdown renders cho messages bất biến; bounded visible history hiệu quả UI nhưng DB getDocs/load embedded messages vẫn unbounded. Node context reads toàn owned tasks/events trước selecting. Group query/window caps, same-workspace batched refs, read debounce và sequence transaction cho mức MVP; chưa load-test contention/channel hotspot hay render120 messages dài trên thiết bị yếu.

Không đo Firestore billing, API cloud average/P95, end-user memory, notification dispatch lag, original doc processing large corpus. Scenario100/1,000/10,000 users chỉ có thể dùng công thức giả định: users×sessions×listeners×updates/read fanout + AI-routed requests×actual tokens, không kết luận capacity/cost. Không dùng đơn giá chưa xác minh hoặc tạo số tiết kiệm chi phí. Current free plan metadata4 Render services không chứng minh độ sẵn sàng/SLA; root timeout không đủ xác định sleep hay outage.

## 19. Testing Results

[Verification report](TAMCAM_TEST_VERIFICATION_REPORT.md) ghi toàn33 entries, exact commands, raw outcomes, failure corrections, group-vs-case units, durations/UNKNOWN và scope.31 passed/1failed/1blocked không phải coverage%.83 unittest và63 deterministic AI cases riêng. Actual local parsers, Rules và SDK/Auth emulator đã chạy, provider trả phí không chạy.

61 original13A scenarios:30 primary13B,14 primary13C,9 Regression,0 staging-only intrinsic,8 Future.43 IDs có một số fixture/emulator/browser variants hoặc partial guards; **không nghiệm thu43 full scenarios**.0/61 được tuyên bố đủ mọi original runtime/cloud variant.14 group AI và nhiều future functions không test positive vì chưa implement. D01–D38 audit lại trong test report; thêm group paths không sửa IDs cũ.

Eight cross-module flows tách actual evidence với gaps; đặc biệt Group Chat→share/open Task và workspace progress mỗi harness đạt nhưng chưa một browser assertion trọn share→open→progress. Staging RAG/LLM và Production smoke cũ có value lịch sử, không là kết quả mới ngày14/12.

## 20. DevOps & Deployment

Read-only Render MCP trong workspace đã được người dùng xác nhận, không đổi resources:

| Environment/service | Latest deploy metadata14/12 | Source/branch |
|---|---|---|
| Production Node TamCamAI | live, dep-dcb8uo8ae00c73esblog |6d0bdb748630b58d22033e16dac4118192ad3837, codex/release-20261203 |
| Production FastAPI TamCamAI-1 | live, dep-dcb8uo0ae00c73esbl10 |6d0bdb748630b58d22033e16dac4118192ad3837, same branch |
| Staging Node | live, dep-dcb7lbt9el5s73bpghog |3f41b4444cfabc58cf6fb13b94c7bf74b2f2075b, codex/staging-20261206 |
| Staging FastAPI | live, dep-dcb7lah7lnhs73dsq720 |3f41b4444cfabc58cf6fb13b94c7bf74b2f2075b, same branch |

All4 not suspended, free plan, empty explicit healthCheckPath in returned metadata. `live` is deploy state, not authenticated health/LLM proof. Direct public GET staging frontend200, HTML hash64d866e82c0be5fd15cc79b708ce0a1cd87521cfe66ac307ca0551ac7181b022, cache-control max-age3600. Production frontend/root backends timed out10s; website status UNKNOWN from audit environment; no wrong claim website down. No fresh hosting SHA or effective env secret/RBAC policy from platform read.

Firebase config personal rewrites/cache headers, separate staging Hosting config, local vector indexes. CI workflow `.github` chưa có; Render auto-deploy on branch history có, không có full release pipeline approvals/gates trong repo. Secrets không đọc/in ra ngoài nonsecret AI provider/model; cloud ENV flags UNKNOWN. Source/examples group flags default off and release lacks routes. Deployment drift/two sources need clean manifest. Backup/restore/runtime logs/error alerting không xác minh, không xem rollback doc là đã rehearsal. No service creation/deploy/restart/scaling in audit.

## 21. Technical Debt

| Debt | Impact / effort tương đối | Evidence / đề xuất |
|---|---|---|
| Chat/app/index/extractTasks monoliths | High maintenance, L incremental | Phân tách dần theo behavior có regression, không rewrite lúc đóng security |
| Parallel JS/Python business paths | Consistency risk, M | Shared status/routing JSON có lợi;30 parity cases hiện hành, mở rộng contract tests |
| Test harness JSON/lint generated scan/flaky dev server | Medium reliability, S–M |1failed/1blocked + repeat raw logs; chuẩn hóa runner/CI trước release |
| Personal unbounded reads/full embedded history | Medium–High scale, M–L | DB-level pagination/window; đừng nhầm UI lazy với I/O bound |
| Unpinned Python ranges và deprecated Gemini SDK | Reproducibility/security debt, M | Requirements dùng>=; warning chính thư viện; approved lock/update plan |
| Dependency vulnerabilities | High reachable parser path, M–L | Triage production/dev reachability, no force upgrades |
| Fake/experimental policy labels và dead settings consumers | Medium UX trust, S–M | Q-learning policy chưa evidence học hữu ích, theme/avatar controls partial |
| Incomplete erasure/backup/retention runbook | High privacy release risk, M | Policy rõ trước công khai group retained chat |

Không có global dead-code coverage instrument; việc có file không xác nhận đang được route/import hoặc chức năng đã hoàn thiện. Không tự xóa placeholder/unreferenced code. TODO/FIXME/file-name scans là hỗ trợ, không thay flow audit.

## 22. Project Completion Assessment

Không có accepted product denominator/versioned acceptance baseline đủ để đưa một % tổng thể.135 catalog rows bao gồm roadmap, có row gom nhiều suboperations; chỉ là số kiểm kê77/14/2/6/36, không trọng số.

- Functional: personal productivity rộng; group task/chat local slice thực; gaps Kanban/academic/background reminder còn lớn nếu STPM bắt buộc.
- Verification:31 suite outcomes pass; depth khác nhau, một harness failed và root lint blocked; live/group cloud mới chưa chạy. Không coverage instrumentation.
- Deployment:2 production+2 staging backend deploy metadata verified; current per-function success UNKNOWN; group0 deployments confirmed source absence. No new deployment.
- STPM:6/6 FR có phần năng lực hiện hữu nhưng **0/6 được chứng nhận hoàn tất toàn acceptance** trong audit, không có nghĩa không chức năng nào chạy. Từng FR partial và gaps ở §7.

Không đánh dấu “phase complete” chỉ vì có tài liệu hay tên commit; không tính DM vào yêu cầu bắt buộc, không bỏ các UNKNOWN để tăng tỷ lệ.

## 23. Product Quality Scorecard

Rubric cho điểm chuyên môn **chỉ ở nơi có evidence**, không là benchmark accuracy: five checks mỗi dimension,0=chưa có/không kiểm,1=code/partial evidence,2=thể hiện đầy đủ trong phạm vi local đã nêu. Tổng0–10, công khai vector5check và tiêu chí bên dưới. Không cộng thành điểm toàn sản phẩm. UNKNOWN không tự chấm0; các dimension thiếu measurement để N/A.

| Dimension | Score/vector | Five checks và evidence | Điểm mạnh / điểm yếu | Confidence |
|---|---|---|---|---|
| Product functionality |N/A|Accepted full scope chưa chốt; matrix135 không baseline |Personal broad; core STPM gaps |Low cho full maturity |
| Software architecture |7 [2,2,1,1,1]|Scope separation/authority boundaries/service decomposition/contracts/release provenance |Group canonical tách personal tốt; monolith và dirty provenance |Medium |
| Frontend quality |7 [2,2,1,1,1]|Routing/interaction lifecycle/state reuse/cache lifecycle/maintainability |Local browser/tests; purge và monolith gaps |Medium |
| Backend quality |7 [2,2,1,1,1]|Auth guards/validation/service separation/error recovery/operational limits |83tests+group tx; parser budgets và recovery gaps |Medium |
| Database design |7 [2,2,1,1,1]|Owner scope/group isolation/index intent/lifecycle/pagination |Private scoped data; history growth/erasure unknown |Medium |
| AI capabilities |NOT VERIFIED|Independent reasoning/VI/instruction/multiturn/grounding benchmark thiếu |Hybrid capability code≠smartness score |Low |
| RAG quality |NOT VERIFIED|Broad relevance/citation/hallucination/latest metadata/file types thiếu live review |Canonical safeguards tốt; semantic fixture không đo quality |Low |
| AI Action reliability |7 [2,2,1,1,1]|Confirmation/owner schema/idempotency/recovery/cross-module verification |Deterministic safeguards; no crash/staging new |Medium |
| Security |NOT VERIFIED|Effective cloud/risk exploitability chưa đủ toàn diện |Local authz pass; reachable dependency advisories |Medium cho findings, low cho cloud |
| Data privacy |NOT VERIFIED|Retention/IAM/backup/erasure/notice chưa đủ |Vault deny pass; lifecycle thiếu |Medium |
| UI/UX |7 [2,2,1,1,1]|Responsive geometry/chat feedback/cross-page consistency/form journey/privacy-settings semantics |Observed layouts tốt; partial/dead controls |Medium local only |
| Accessibility |NOT VERIFIED|Không full keyboard/screen-reader/contrast/mobile-device audit |IME/focus safeguards; chưa WCAG proof |Low |
| Performance |NOT VERIFIED|Chưa waterfall/load/API cloud/billing/large-corpus measurements |Measured local build/geometry; unbounded reads |Low |
| Reliability |NOT VERIFIED|Cloud SLO/chaos/crash restore chưa thử |Retry/revoke tests; deploy root UNKNOWN |Low |
| Scalability |NOT VERIFIED|No load/contention/billing benchmarks |Caps vàbatch tốt; per-process limiter/hotspot |Low |
| Maintainability |5 [1,1,1,1,1]|Decomposition/contracts/lint/test maintenance/release reproducibility |Một sốshared components; debt ở mọi check |Medium |
| Test coverage |NOT VERIFIED|Không line/branch/requirements coverage đủ toàn bộ |33 entries scope rõ;61 variants chưa full |High với limitation |
| Documentation |7 [2,2,1,1,1]|Policy ledger/evidence/source freshness/runbook completeness/single release baseline |Traceable approvals; old pending/staging reports stale |Medium |
| Deployment readiness |NOT VERIFIED|Cloud gates chưa đủ; không convert score |Render SHA verified; group not deployed |High với gap |
| Product maturity |NOT VERIFIED|Closed-beta/user acceptance/operational evidence chưa đủ |READY FOR LOCAL DEMO slice |Medium |

Scores mô tả code/local assurance của reviewer, không đo người dùng hài lòng hay tiến độ phần trăm. N/A không bị tính vào mẫu số để tạo điểm đẹp.

## 24. SWOT Analysis

| Strengths | Weaknesses |
|---|---|
|Tích hợp task/calendar/doc/AI action thay vì chatbot hỏi đáp thuần; status normalization; canonical citations; group RBAC/real SDK tests có chiều sâu|Core STPM modules thiếu; source chưa có release chain sạch; big components; privacy lifecycle và upload dependencies cần xử lý |

| Opportunities | Threats |
|---|---|
|Tập trung hành trình học tập Việt ngữ, task từ tài liệu có review, personal/group collaboration có kiểm quyền; tận dụng hạ tầng đang có|Scope creep AI/DM/academic cùng lúc, model hallucination/false action claims nếu guard bị bỏ qua, cloud cost/read fanout, cold-start/network UX và privacy retention gây mất tin tưởng |

## 25. Risk Register

Probability là nhận định tĩnh Low/Medium/High, không tần suất đo; severity package tách khỏi impact app.

| ID | Risk/category | Probability | Impact | Priority | Evidence | Mitigation | Owner đề xuất |
|---|---|---|---|---|---|---|---|
| RISK01 | Wrong dirty source/config promotion/DevOps |High|High|P0 gate|299 status entries,3 distinct SHAs|Clean manifest, staged release/rollback |Tech Lead/DevOps |
| RISK02 | Parser/upload DoS/security |Medium|High|P1|SEC01/02/07, untrusted XLSX route|Reachability triage/update/budgets |Backend/Security |
| RISK03 | Local purge ineffective/privacy |High|Medium|P1|Settings key mismatch |Scoped purge tests |Frontend |
| RISK04 | Retained deleted data policy/operations |High|High|P1|Indefinite vault, absent erasure/runbook |Approved notice/IAM/access audit |Product/Security |
| RISK05 | Incorrect group cloud Rules rollout |Medium|High|P0 gate|Old snapshot drift, no fresh snapshot |Group-only reviewed delta, synthetic E2E |Security/DevOps |
| RISK06 | Overstated AI quality/product trust |High|High|P1|63fixtures≠LLM;human incomplete |Fresh holdout/rubric/provider metadata |AI QA/Product |
| RISK07 | Read cost/history growth/performance |Medium|Medium–High|P2|getDocs/full messages/context reads |Measured DB pagination/window |Full-stack |
| RISK08 | Claim committed but mutation uncertain/reliability |Medium|High|P2|Personal action multi-step runtime |Fault injection/reconciliation policy |Backend/QA |
| RISK09 | Reminder missed after tab close/product |High|High nếu FR06 bắt buộc|P1 scope|Browser timer only |Scope notice/durable design if approved |Product/Backend |
| RISK10 | Huge monolith regression/maintenance |High|Medium|P2|Chat/app/index sizes |Behavior tests, incremental separation |Tech Lead |
| RISK11 | Stale tests/reports cause false release confidence |High|High|P1|Onboarding harness fails;old pending docs |Fresh evidence/provenance/CI contract |QA |
| RISK12 | Scope creep/cost |High|High|P2|Many future modules versus missing core |Acceptance freeze, postpone DM/new infra |Product/PM |

## 26. Prioritized Backlog

[Backlog15 tasks](TAMCAM_PRIORITIZED_BACKLOG.md) ghi root cause/dependency/complexity/outcome/acceptance/phase/owner.10 quan trọng nhất theo thứ tự: clean manifest; cloud Rules/IAM/config; parser/upload vulnerability triage; local purge; retention notice/runbook; group staging vertical slices; human+fresh AI benchmark; harness/CI stabilization; bounded personal reads; real-device/accessibility journey.

Ba việc ngay: release evidence chain; reachable upload dependency risk; privacy purge/retention. Không viết code sửa lỗi trong audit. Việc Kanban/academic/durable reminder được đề nghị theo STPM acceptance, chưa tự đưa vào mandatory scope mới.

## 27. Updated Roadmap

| Phase | Thực tế14/12 | Dependency/bước hợp lý |
|---|---|---|
|11 AI Quality |Deterministic suite mới pass, historical live16 responses |Không closed quality signoff; chưa đủ human rubric |
|12 Intelligence/Readiness |Code/historical live routing/RAG smoke; known-set/human limitations |Finish rubric/fresh holdout/security/staging gates; no paid rerun in audit |
|13A Architecture/Policy |Audit/design+DEC01–08 approved ledger |Giữ IDs, không đọc stale pending table như trạng thái hiện hành |
|13B Workspace/RBAC |Local vertical slice implemented/verified; cloud not deployed |Clean artifact/identity/IAM/Rules staging, no migration |
|13C Workspace AI isolation |Negative deny boundary implemented; positive AI design only |Không tự mở group AI; canonical scoped context/actions/history/citations trước |
|13D Real-time human Group Chat |Local code17emulator+13browser pass mới, flags off |Privacy operations + cloud foundation gate; không cần13C nếu không AI |
|13E Direct Messaging |DEFERRED / OUT OF CURRENT SCOPE |Không tính vào release denominator |
|14A Advanced Kanban |NOT IMPLEMENTED |Duyệt acceptance sau stabilization |
|14B Academic Calendar |Generic calendar có; advanced academic NOT IMPLEMENTED |Subject/term/import requirements và compatibility |
|15 Group collaboration/file sharing |Tasks/chat là một phần; group original files chưa có |File lifecycle/ACL/Storage policies |
|16 Learning Analytics |Personal generic analytics có; subject/group missing |Canonical academic/group model |
|17 Smart Reminder |Browser-only partial; durable schedule absent |Recipient permission, idempotent dispatch/delivery preferences |
|18 Cross-module AI integration |Personal slice có; group agent chưa có |Quality/privacy/action authz các module tương ứng |
|19 System testing/Staging |Local verification rộng; cloud current gaps |Nên ưu tiên đóng gate cho slice đang có, không gọi toàn19 complete |
|20 Production release |Personal historical deployment tồn tại; new group release chưa |Only approved clean artifact + verification + rollback |

Một số docs12 cũ còn nói “staging chưa hosting lâu dài”, nhưng metadata mới xác nhận cả2 Render staging services tồn tại/live. Cần cập nhật hiểu biết, không sao chép blocker cũ. Ngược lại việc services tồn tại không giải quyết group authorization hoặc model quality. Không tìm roadmap implementation mới hơn cho14–20 trong source để tuyên bố chúng đã ship.

## 28. Release Readiness

| Mức | Kết luận audit | Điều kiện/giới hạn |
|---|---|---|
|Local development|Ready cho làm việc có kiểm soát|Build/source lint pass; root lint/harness issue ghi rõ; giữ dirty changes |
|Internal/local demo|**READY FOR LOCAL DEMO**|Chỉ các slice verified, nói rõ fixture versus real LLM; group dùng emulator |
|Staging toàn scope mới|**NOT READY** cho automatic promotion|Hạ tầng đã có, cần clean source/config/Rules/IAM/security/privacy và synthetic flows |
|Closed beta nhóm|**NOT READY**|No group cloud deploy, privacy/dependency/runbook gates |
|Production toàn sản phẩm|**NOT READY** để chứng nhận|Personal deployed metadata không thay current per-feature smoke/SLO/acceptance; thiếu core STPM nếu mandatory |

Có thể demo local task/calendar/analytics, plain chat rendering/local business/RAG fixture, Workspace/GroupChat demo. General LLM live cần current provider/connectivity/budget; không giả streaming hay model. Group/new partial modules giữ flags; original-file/OCR/Kanban/background reminders không demo như đã hoạt động. Không đưa các future-module test chưa có vào gate code hiện tại một cách tùy tiện.

## 29. Known Limitations

Không truy xuất người dùng thật hoặc audit cloud dataset để đếm errors/duplicates/orphans. Không đọc secrets/current deployment env/IAM/backups/log content. Effective Rules ngày14/12 chưa lấy; chỉ snapshot cũ diff với local. Direct HTTP timeouts có thể do môi trường/cold-start/network nhưng nguyên nhân UNKNOWN; không kết luận outage. Web tool cũng không mở được public URLs, fallback GET chỉ staging frontend trả200.

Không paid LLM/embedding: current actual-model response, independent reasoning/groundedness/citation metrics/token bills UNKNOWN. Historical live/human review partial ghi rõ. Không physical iOS/Android or WCAG certification/Lighthouse/load tests. Local test dataset synthetic, no false screenshots. No instrumented code coverage. Broad source audit dùng route/import/schema/data-flow plus targeted deep reads và suites, không cam kết mọi dòng54k đều formal-verified.

File Word chỉ tham khảo cách trình bày; output yêu cầu là Markdown kỹ thuật, không tạo hoặc sửa Word. Những số risk/complexity/score là reviewer judgement có rubric, không mô phỏng thực nghiệm. Một số test durations là audit process runtime, không service latency. Generated build/tests/artifacts không phải deployment.

## 30. Final Recommendations

**Ưu tiên ổn định hệ thống trước mở tính năng mới.** Đóng release provenance, upload security và privacy lifecycle trước; sau đó synthetic staging cho personal/group slices đang có, hoàn tất human evaluation; chốt core STPM acceptance rồi mới chọn Kanban/academic/reminder roadmap. Kiến trúc React+Node+FastAPI+Firestore hiện đủ phù hợp cho MVP; chưa có bằng chứng cần rewrite microservices/WebSockets/new vector DB/Redis/fine-tuning. Hướng cải thiện thật sự là canonical scoped adapters, bounded I/O, operational runbooks, incremental decomposition có regression và release evidence thống nhất.

**Bảo toàn hệ thống:** không sửa mã nghiệp vụ/UI/AI model, không sửa database cloud hoặc Rules/config deploy; không migration/delete/reset/stage/commit/push. Chỉ tạo5 báo cáo được yêu cầu và audit artifacts/logs; build dist/local demo emulator records là output kiểm thử tổng hợp, không dữ liệu Production. Không gọi provider trả phí hoặc provision cloud resource; không phát sinh chi phí LLM/embedding do audit. Các GET công khai/MCP read/advisory lookups không phải billing audit, không bảo đảm mọi read hạ tầng tuyệt đối bằng0 tiền; không thấy thao tác cloud ghi/tính toán tính phí được chủ động tạo.

Kiểm integrity source/config/package/Rules hashes cuối audit ghi ở `artifacts/project-audit/2026-12-14/integrity.json`; raw failures được giữ. Chủ sản phẩm có thể dùng matrix/backlog để phê duyệt bước sau; báo cáo này **không tự chuyển phase hoặc deploy**.
