# Phase 13A — Hiện trạng, khoảng cách và đường truy xuất dữ liệu

Ngày audit: 08/12/2026, Asia/Ho_Chi_Minh. Phạm vi: đọc mã, cấu hình, bằng chứng cũ và chạy fixture offline; chỉ bổ sung bốn tài liệu Phase 13A. Không thay code nghiệp vụ, Rules, schema, model, dữ liệu hoặc deployment.

**Workspace/RBAC: NOT IMPLEMENTED. Thiết kế Phase 13A: DESIGN ONLY. Approval: PENDING APPROVAL.** Không coi trạng thái của chức năng cá nhân là trạng thái của chức năng nhóm.

Liên quan: [Kiến trúc/chính sách](TAMCAM_PHASE13A_ARCHITECTURE_POLICY.md), [Tương thích/rollout](TAMCAM_PHASE13A_COMPATIBILITY_ROLLOUT.md), [Xác minh/scenarios](TAMCAM_PHASE13A_VERIFICATION_REPORT.md).

## 1. Baseline và giới hạn bằng chứng

| Hạng mục | Đã quan sát | Giới hạn |
| --- | --- | --- |
| Checkout audit | `C:/Users/ADMIN/Documents/TamCamAI-Web`, branch `main`, HEAD `579627deed39830c04b2a6f0b553a8dfa34ad1d9` | HEAD không đại diện nội dung worktree dirty |
| Git trước audit | 274 dòng `git status --porcelain=v1`; gồm modified, deleted, untracked; có `docs/FIREBASE_RULES.md` đang bị xóa từ trước | Không reset, stage, commit hoặc push |
| Fingerprint | SHA-256 232 file mã/cấu hình được chụp trước khi tạo tài liệu | Phạm vi `src`, `server`, `ai-service` với js/jsx/py/json/css và sáu cấu hình gốc; không phải mọi file/credential/cloud state |
| Release tham chiếu | Worktree `fix-calendar-notes-20261207/TamCamAI`, commit `6d0bdb748630b58d22033e16dac4118192ad3837` | Được báo cáo đã deploy 07/12; không tái kiểm chứng SHA đang chạy cloud ngày 08/12 |
| So sánh hai worktree | Node index/context/action runtime, FastAPI app/request_context khớp SHA-256; Chat, hooks task/event, taskMutations, Rules, firebase.json khác | Không lấy kết quả local UI để chứng nhận UI Production |
| Phiên bản ứng dụng | Frontend manifest `0.0.0`, backend manifest `1.0.0` | Không phải phiên bản release đáng tin cậy; cần SHA + artifact manifest |
| Runtime thực thi local | Node `v24.17.0`, Python `3.13.2` | Không suy ra phiên bản Render |
| Dependencies khai báo | React `^19.2.7`, Vite `^8.1.1`, Firebase client `^12.15.0`; Node Express `^5.2.1`, Admin `^14.5.1`; FastAPI `>=0.115.0`, Pydantic `>=2.8.0` | Đây là ranges trong manifest, không phải chứng thực toàn bộ resolved dependency/runtime cloud |
| Firebase | `.firebaserc` default `tamcam---ai`; frontend mặc định Production, override bằng `VITE_FIREBASE_CONFIG_JSON`; backend đọc project/env | Thiếu config staging có thể dùng default Production; không chạy provisioning/integration launcher |
| Storage | SDK được initialize trong `src/firebase/firebase.js`; `firebase.json` không có mục Storage Rules | Không thấy pipeline upload/download file gốc trong đường ứng dụng đã rà soát; không kết luận bucket cloud không tồn tại |
| Test infrastructure | Node assert/VM React fixture, Python unittest, Rules emulator runner, staging/browser/LLM runners | Chỉ sáu fixture suites được chạy lại trong audit này |
| Staging | Project/ba URL và lịch sử test có trong báo cáo staging | Ba GET public không xác minh được do `HttpRequestException` từ môi trường hiện tại; không kết luận dịch vụ chết |

Nguồn gốc yêu cầu: file prompt Phase 13A tại attachment `8b4b32c7-f73f-42fe-ad4c-3b935da2a1f4/Pasted text.txt`; báo cáo Word `C:/Users/ADMIN/Downloads/Nhom08_BaoCaoBaiTapNhom_STPM.docx` đã đọc nội dung và bảng FR/NFR/RTM/test qua OOXML, chưa audit layout hoặc mọi phép tính quản lý dự án. File Word nằm ngoài repository, không tự sao chép vào Git. Không có nghĩa đã kiểm tra raw Google Forms của 150 sinh viên.

### Bằng chứng Phase 11/12 và deployment theo thời điểm

- [Phase 11](TAMCAM_AI_CHAT_PHASE11_QUALITY.md): ghi 63 deterministic cases, 55 backend tests và batch 16 phản hồi (12 OpenAI, 4 local). Identity/document evidence của batch có fixture; không phải Production RAG E2E.
- [Phase 12](TAMCAM_AI_CHAT_PHASE12_QUALITY.md), [staging/human review](TAMCAM_AI_CHAT_PHASE12_STAGING.md): các báo cáo giữ baseline chưa release; cập nhật sau ghi 33 Rules assertions, API/RAG dịch vụ thật và browser staging. Human review thiếu mục/minh chứng; full benchmark chưa được nghiệm thu.
- [Public staging](TAMCAM_AI_STAGING_DEPLOYMENT.md): 9 nhóm API, 12 bước browser public được báo cáo đạt; không phải toàn bộ chất lượng/sự an toàn của hệ thống.
- [Production promotion](TAMCAM_AI_PRODUCTION_PHASE12_DEPLOYMENT.md) và [calendar fix](TAMCAM_CALENDAR_NOTE_FIX.md): ghi release đã diễn ra 07/12 sau các báo cáo baseline. Calendar fix ghi 82 backend tests và staging lịch 7 bước. Những số này là **bằng chứng lịch sử được đọc, không phải lượt chạy lại Phase 13A**.
- Snapshot Rules Production trong `artifacts/production-phase12-20261207.local/deployed-firestore.rules` chỉ client-read calendar, không có chatFeedback; Rules local có calendar CRUD, chatFeedback, memory/logs. Snapshot không chứng minh cloud Rules chưa đổi sau 07/12. Không deploy snapshot/local Rules để tự giải quyết drift.

## 2. AS-IS architecture và runtime

```mermaid
flowchart TD
  U[Người dùng] --> R[React và Firebase Auth]
  R --> F[Firebase client: dữ liệu cá nhân theo userId]
  F --> DB[Firestore và client Security Rules]
  R --> L[Local business handlers và context selector]
  R --> N[Node API: ID token và UID]
  N --> A[Admin SDK: context, memory, actions, tài liệu, vectors]
  A --> DB
  R --> P[FastAPI: ID token, routing, context giới hạn]
  N --> P
  P --> E[Canonical document evidence qua Firestore REST với ID token]
  E --> DB
  P --> M[LLM theo cấu hình hoặc local handler]
  M --> Q[Response, citation, proposal]
  Q --> R
  R --> C[Xác nhận hành động]
  C --> N
  R --> B[Notification API và timer khi app mở]
```

Node Admin bypass client Rules: handler phải tự kiểm quyền. Firebase ID token chứng minh danh tính, không chứng minh quyền vào nhóm. React local handlers không phải nguồn quyền của server. `GENERAL_CONVERSATION` hoặc model được cấu hình không chứng minh một request thực tế gọi LLM.

| Runtime | Trách nhiệm hiện có | Authority hiện có | Khoảng trống workspace |
| --- | --- | --- | --- |
| React | Task CRUD, subscriptions, lịch, thống kê, conversation persistence, upload/extract UI, local routing | Auth + client Rules; một số kiểm tra UID trong code | Không WorkspaceContext/membership/RBAC nghiệp vụ; CSS `calendar-workspace` chỉ là layout |
| Node | Analyze file, context/memory, search/source/reindex/answer, action execution | `requireFirebaseRequest`, `req.authUser.uid`; owner checks từng service | Không membership authority; scope/keys theo UID |
| FastAPI | `/chat`, `/analyze-document`, `/rewrite-task-draft`, `/skills`, `/health` có Firebase dependency; local/GPT provider routing | Firebase issuer/audience/subject; document rehydrate qua Rules | Task/event context client chưa được canonical reload; không scope nhóm |
| Firestore Rules | Owner-only top-level, client deny vectors/execution theo bản local | `request.auth.uid == userId` hoặc user path | Chưa quyền nhóm, chưa field allowlist cho Member |
| Storage | Client initialized | Cloud policy chưa xác minh | Không chứng minh file storage pipeline hoặc Storage Rules |
| Browser notification | Task listener + timer 5 giây, summary/conflict/unscheduled, local dedup | UID filter + permission trình duyệt | Không email/server scheduler bảo đảm 24h/12h/2h khi đóng app |

## 3. STPM gap/traceability

Các trạng thái xác minh sau phân biệt đọc code, fixture chạy mới và bằng chứng staging lịch sử. Deployment của chức năng nhóm luôn NOT DEPLOYED; deployment của khả năng cá nhân chỉ được ghi theo báo cáo lịch sử.

| Requirement ID | Yêu cầu STPM | Hiện trạng TamCamAI | Còn thiếu | File/API liên quan | Bằng chứng kiểm thử | Trạng thái triển khai | Trạng thái xác minh | Phase dự kiến |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FR-01a | Đăng ký/đăng nhập/hồ sơ | Firebase email/password, persistent auth, user profile/settings | Không mặc định có Google OAuth, reset/verify email hoặc JWT/bcrypt tự quản như STPM | Login/Register/Profile/Settings; firebase.js; firebaseToken.js | Báo cáo staging login; code đọc | IMPLEMENTED cho email cơ bản; các biến thể PARTIALLY IMPLEMENTED | STAGING VERIFIED lịch sử cho luồng cơ bản; các biến thể NOT TESTED | Giữ personal; đánh giá riêng tính năng auth thiếu |
| FR-01b | Trưởng nhóm/thành viên | Không membership/role theo nhóm | Fixed RBAC, role-scoped membership, mời/thu hồi | Chưa service workspace | Không test nhóm có thể chạy | NOT IMPLEMENTED | NOT TESTED | 13B |
| FR-02a | Công việc/status/persistence | CRUD cá nhân; shared JS/Python status policy, completedAt | Scope nhóm, assignee UID, revision | taskMutations.js; taskState.js; tasks; AI action runtime | Dashboard-sync/business/action fixtures chạy 08/12 | IMPLEMENTED cá nhân | FIXTURE VERIFIED; staging lịch sử phạm vi nhỏ | 13B mở rộng |
| FR-02b | Kanban kéo thả | Task List/filter không chứng minh board kéo thả | Board và drag/drop/accessibility/persist | src/pages/Task/Task.jsx | Không thấy test Kanban | NOT IMPLEMENTED trong đường UI rà soát | NOT TESTED | Sau 13B |
| FR-03 | Lịch học/thi tuần/tháng, chỉnh lịch | Calendar views, task/event merge, backend event action | Metadata học phần/TKB chuyên biệt; group calendar | Calendar; CalendarEventDialog; dailySchedule; internalCalendarUtils | Business/calendar fixtures mới; staging calendar-note lịch sử | PARTIALLY IMPLEMENTED so STPM học vụ | FIXTURE VERIFIED; STAGING VERIFIED lịch sử luồng lịch | Personal giữ; group sau 13B |
| FR-04a | Công việc cá nhân, ưu tiên, deadline | Có CRUD, checklist, text assignee mặc định Tôi | `assignee` hiện không là membership UID | CreateTaskForm; EditTask; taskDetail | Fixtures chạy mới | IMPLEMENTED cá nhân | FIXTURE VERIFIED | Giữ |
| FR-04b | Nhóm, giao việc và đính kèm | Chưa workspace/membership; tài liệu chỉ text/chunks trong đường audit | Group lifecycle/assignment; file gốc có quyền | Tasks/documents; documentSources.js | Không test nhóm/file gốc | NOT IMPLEMENTED nhóm; PARTIALLY IMPLEMENTED tài liệu | NOT TESTED nhóm | 13B tasks; tài liệu sau; 13C AI |
| FR-05 | Thống kê cá nhân/nhóm nhất quán | Personal Analytics dùng useUserTasks; shared status/completion utilities | Group aggregates và thời điểm thành viên rời nhóm/việc bị hủy | Analytics.jsx; taskState.js; productivityContext.js | Dashboard-sync/business fixtures mới | PARTIALLY IMPLEMENTED | FIXTURE VERIFIED cá nhân; group NOT TESTED | Group sau 13B |
| FR-06 | Email + notification 24h/12h/2h | Browser notification theo giờ bắt đầu/reminder, không bảo đảm theo deadline ngoài app | Scheduler bền vững, kênh email, timezone/retry/dedup/revoke | NotificationManager.jsx; notificationService.js | Đọc code; không kiểm chứng delivery thật | PARTIALLY IMPLEMENTED | NOT TESTED cho yêu cầu STPM đầy đủ | Phase nhắc hạn sau |

### Yêu cầu phát sinh và khác biệt với báo cáo gốc

| Hạng mục | Căn cứ trong Word STPM | Quyết định audit |
| --- | --- | --- |
| Import Excel | TC-05 ghi nhập TKB.xlsx | Có căn cứ test nhưng FR-03 mô tả rộng; cần yêu cầu chi tiết và truy vết. Parser spreadsheet để phân tích tài liệu không chứng minh import Calendar |
| CSV import | Không xác nhận trong phần FR/TC đã đọc | Mở rộng cần chốt; không suy từ có thư viện xlsx |
| Export ICS | TC-06 ghi bổ sung theo CR_01 | Có căn cứ thay đổi trong báo cáo; chưa thấy exporter Calendar triển khai |
| Email invitation | TC-07 ghi link mời email | Có căn cứ STPM; Phase 13B có thể mời bằng link an toàn, phải ghi chưa đạt email delivery |
| File attachment | FR-04/Bảng 1.2, TC-08 | Có yêu cầu file tải được; extracted text không đáp ứng đủ |
| RACI | WBS/OBS/RACI của quản lý dự án | Không tự biến thành module RACI trong ứng dụng |
| Real-time collaboration | Nhu cầu theo dõi tiến độ realtime | Snapshot cập nhật task khác với shared chat/presence/cursor; những tính năng sau là mở rộng |
| AI/OCR/RAG/actions | AI nâng cao ngoài phạm vi STPM ở 1.3.2/2.4.3 | Phần mở rộng TamCamAI; kiểm thử/nghiệm thu riêng |
| PostgreSQL/Redis/bcrypt/Vercel | Kiến trúc và NFR STPM | Không là bằng chứng TamCamAI dùng stack đó; cần điều chỉnh tài liệu/ADR, không rewrite Auth/DB |
| 500 VUs, <2s, 14 PASS, EVM/ngân sách | Báo cáo tự ghi chương 4–6 giả lập | Chỉ là mục tiêu/mô phỏng; không dùng làm kết quả đo hệ thống thật |

## 4. Data Access Inventory — P0

ID dùng để truy vết coverage và thiết kế thay đổi. `UID` là authenticated UID; `Rules` là enforcement client (không phải kiểm quyền Admin); đường ID trực tiếp không mặc nhiên là lỗi nếu owner check hiện hữu. Không có bước quét dữ liệu người dùng thật.

| ID / Resource | Operation | File/Function | Runtime | Query Scope | Authentication | Authorization | Ownership Check | Workspace Risk | Required Change |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| D01 users | Login/register/session | Login, Register, firebase.js, useAuthUser | React/Auth | Firebase account/project | Firebase Auth | Provider | UID | Global account khác workspace role | Giữ Auth; không thêm global nhóm role |
| D02 users | Profile/settings read/write | Header, Profile, Settings | React | users/{uid} | Auth | Rules user path | Path UID | Profile có thể bị lạm dụng làm role authority | Membership ở nhánh server-controlled riêng |
| D03 tasks | Live list | useUserTasks | React | tasks where userId==UID | Auth | Rules | Query + owner rule | Group đặt cùng collection/userId sẽ lẫn personal | Group path riêng; không rebind personal hook |
| D04 tasks | Auxiliary live lists | Header/Profile/AnalysisResult | React | tasks where userId==UID | Auth | Rules | UID query | Bỏ sót header/profile tạo counts sai scope | Kiểm kê adapters cả auxiliary reads |
| D05 tasks | Create | CreateTaskForm.handleSubmit | React | add tasks + userId | currentUser | Rules ownsIncoming | UID payload + Rules | Extra fields không là group authority | Không tạo group record top-level |
| D06 tasks | Direct ID read/listen | TaskDetail, EditTask | React | tasks/{id} | Auth | Rules; code UID | data.userId check | ID group không được fallback vào personal | Scope-qualified locator + deny foreign |
| D07 tasks | Update/status lifecycle | taskMutations.updateUserTask | React | Transaction tasks/{id} | currentUser | UID in transaction + Rules | Existing UID | Không member/revision checks | Group mutation backend transaction |
| D08 tasks | Checklist replace | taskDetail/Checklist.toggleItem | React | updateDoc tasks/{id} entire checklist | Firebase SDK | Rules | Owner rule, không local UID check tại hàm | Cho Member dùng lại sẽ sửa được cấu trúc | Dedicated completion operation; no whole-array trust |
| D09 tasks | Delete | taskDetail/ActionButtons | React | deleteDoc tasks/{id} | SDK | Rules | Owner rule | Không Member delete policy | Group delete không expose; đề xuất cancel |
| D10 tasks | Reschedule | calendar/RightSidebar.applySuggestion | React | updateDoc tasks/{id}; cả deadline/start/end | SDK | Rules | Owner rule | Member có thể đổi deadline nếu reuse | Chặn group widget trước khi adapter hỗ trợ |
| D11 events | Live list | useUserCalendarEvents | React | calendarEvents where userId==UID | Auth | Rules | UID query | Không workspace | Giữ personal; group module deny 13B |
| D12 events | Create/update/delete | CalendarEventDialog → aiActionExecutor | React→Node | action API + eventId | ID token | Node owner | Runtime + transaction | API dùng chung cho UI, không chỉ AI | Phân biệt personal adapter; group deny |
| D13 documents | Analyze uploaded buffer | POST /api/analyze-document; UploadDocument/Chat | Node→FastAPI | File request; extraction | ID token | Auth middleware | Chưa record ID lúc extraction | Bước ingest nhóm cần scope trước xử lý | Group upload disabled trước 13C/file slice |
| D14 documents/chunks | Persist extraction | AnalysisResult.saveAnalyzedDocument; Chat upload | React | add documents with userId, text, documentChunks | Auth | Rules | Incoming UID | Nhóm/doc file ownership chưa có | Không viết group vào personal documents |
| D15 documents | Read list | Chat getDocs | React | documents where userId==UID | Auth | Rules | UID | Đọc text toàn record trước chọn context | Scope đúng + pagination tương lai |
| D16 documents | Read supplied IDs / list | Node loadUserDocumentsForRetrieval | Node/Admin | doc IDs (cap 10), else userId query | requireFirebaseRequest | Owner filter | document.userId | Admin bypass Rules; creator != group owner | Authorized scope locator + membership |
| D17 documents/chunks | Source preview | /api/documents/source; sourcePreview | Node/Admin | documents/{documentId}, chunkId/sourceHash | ID token | UID + revision | 404 foreign/missing | Hiện đúng cá nhân, chưa quyền nhóm | Reauth group source mỗi request |
| D18 documents/vectors | Reindex | /api/documents/reindex; reindexUserDocument | Node/Admin | ID document + vector writes | ID token | document.userId | Explicit check | Reindex/delete job cần quyền khi chạy | Scope job + revision + membership |
| D19 embeddings/vectors | Upsert/search/delete | vectorStore Firestore/native/in-memory variants | Node/Admin | documentVectors userId + optional documentId | Caller handler | Caller scope + store filters | UID filter | vectorDocId/key/index chưa tenant nhóm | Separate group vector scope/index; 13C only |
| D20 retrieval | Search/answer | /api/documents/search,/answer; retrievalService, retrieveOwnedDocumentChunks | Node | Owned docs + semantic/lexical retrieval | ID token | Owner filtering + canonical rehydrate | UID/hash/chunk | Không group before-LLM authz | Authorize metadata trước vector + recheck canonical |
| D21 evidence | Reload canonical text | FastAPI verify_document_evidence/load_document | Python/REST | documents/{id}, mask fields; per-request cache | ID token forwarded | Rules + explicit document.userId | UID/hash/chunk | Personal path cố định, group source không giải được | Group source API/locator đã authorize, không tin excerpt |
| D22 task/event context | Accept and bound | FastAPI bound_chat_request | Python | Client tasks/events/history/bundle | Authenticated HTTP | UID labels + bounds; không DB rehydrate task/event | Missing userId defaults caller UID | Client labels không là bằng chứng canonical scope | 13C canonical scoped context; không gọi đây là leak DB đã chứng minh |
| D23 context | Build | /api/context/build; createContextBuilder | Node/Admin | Tất cả owned tasks/events + profile + memory | ID token | UID from token | UID query | DB reads toàn tập trước select; group filters thiếu | Query theo scope/window/index; bounded/paginated reads |
| D24 memories | List/upsert/patch/delete/extract | /api/memory*; memoryService | Node/Admin | users/{uid}/memories/{id} | ID token | UID path + memory policy | Path | Personal preferences có thể chảy vào group context | Group không dùng personal memory mặc định |
| D25 conversations | Create/list/update/rename/delete | Chat persistence functions | React | chatConversations UID + direct ID; messages embedded | Auth | Rules + caller UID | userId | Không group scope; không group-shared history | Group-private conversation contract riêng 13C |
| D26 chat feedback | Create | Chat feedback | React | chatFeedback UID | Auth | Local Rules owner | UID | Prod snapshot deny, no workspace | Resolve config drift separately; scope feedback 13C |
| D27 proposals | Draft/confirm UI | Chat action review, aiActionReviewState, AI schema | React/Python | Message-bound proposal in conversation/memory | User session | Confirmation UX/schema | Not a permission grant | Workspace change chưa bound | Immutable scope/source revision; re-confirm đúng scope |
| D28 action executions | Claim/dedup/status | aiActionFirestoreDeps.claimExecution/updateExecution | Node/Admin | aiActionExecutions v2 SHA(uid:key), legacy fallback | ID token at API | Runtime validates schema/confirmation | UID/action/fingerprint | Keys chưa workspace; claim và resource write không cùng transaction | Scoped operation record + atomic group write design |
| D29 task actions | Create/read/update/delete | aiActionServerRuntime + aiActionFirestoreDeps | Node/Admin | tasks ID/UID + idempotency key | ID token | Owner, allowlist, confirmation, readback | Existing UID; update/delete recheck txn | Có owner guard nhưng không membership/role | Business authorization transaction group; AI group disabled 13B |
| D30 calendar actions | CRUD/conflicts/linked task | Same runtime/deps | Node/Admin | calendarEvents UID/date, linked task ID | ID token | Owner/conflict + linked owner | UID checks | Cross-scope linked references nếu chỉ thêm wid | Require same canonical scope for refs |
| D31 logs | Append/read | runtime writeAudit, deps.addAuditLog; aiActionLogs | Node/Admin/client read local Rules | userId | ID token to service | Server-controlled writes | UID | Logs có payload/details phải review redaction/tenant | Server scope, minimal immutable audit, no group read in 13B |
| D32 analytics | Calculate | Dashboard/Analytics + taskState/dailySchedule | React | Data from personal hooks | Inherited | Inherited Rules | UID dataset | Đổi selector chưa đủ; aggregates/panels khác | Scope adapter before aggregation; group analytics deny |
| D33 notifications | Live reads/timer/dedup | NotificationManager, notificationService | Browser | tasks UID, local keys UID/task/date | Auth + browser permission | Rules for reads | UID | Dedup/cache chưa workspace; app close stops timer | Personal remains; no group reminders in 13B |
| D34 reminder/background jobs | Scheduled delivery | No durable worker/queue/provider path located in app audit | None verified | N/A | N/A | N/A | N/A | Skill capability name không phải deployed job | Future job reauth/recipient dedup; NOT IMPLEMENTED |
| D35 cache/history | localStorage | Chat keys uid/guest; active conversation uid; qLearningPolicy | Browser | UID keys, policy key separate | Session application | Client isolation, không security boundary | Một số key UID, không wid | Late result/stale selected conversation/cached group text | Key uid+scope+conversation+policy epoch; clear/read gate |
| D36 cache cleanup | Clear local data | Settings.handleClearLocalData | Browser | Xóa keys không suffix UID, khác Chat hiện tại | User UI | Client only | N/A | Nút có thể bỏ sót dữ liệu namespaced | Record existing issue; thiết kế targeted purge, không sửa ở 13A |
| D37 request/metrics cache | Limiter; transport cert cache; evidence local cache | Node requestLimits; Python firebase_auth/document_evidence | Process/request | Rate UID, public certificate global, evidence request-local | Auth | Not membership authority | UID limiter | Không nên biến cert/metrics cache thành data cache; limiter reset theo instance | Keep rate UID, add scoped data keys only where needed |
| D38 Storage original files | Upload/download | SDK init; source.originalAvailable=false | Client/Node | No supported original object path located | Cloud storage policy unknown | NOT VERIFIED | NOT VERIFIED | Bật group attachment trước file ACL gây sai năng lực | Deny original upload/download group until real pipeline |

## 5. Findings và điều kiện trước 13B

Severity dưới đây là ưu tiên thiết kế/rollout, không phải tuyên bố đã khai thác Production.

| ID | Finding / bằng chứng | Tác động | Điều kiện xử lý |
| --- | --- | --- | --- |
| SEC-01 P0 group gate | D03–D04/D16/D19/D23 dựa UID | Thêm group record vào top-level có thể lẫn personal | Chọn path nhóm riêng, scope-qualified adapter; deny unsupported group |
| SEC-02 P0 group gate | D28–D30 Admin không membership, keys UID-only | Không an toàn để mở group mutation/AI | Membership/resource/revision check và atomic write; 13B task-only service |
| SEC-03 P0 group gate | Local Rules owner-only không field allowlist | Reuse cho Member sẽ cấp quyền quá rộng | Rules group deny client writes, backend whitelist; negative tests |
| SEC-04 P0 for 13C | D22 accepts bounded client task/event data | Có thể giả context trong request của chính caller; chưa chứng minh đọc DB người khác | Group context canonical, scope bound; no Group AI 13B |
| SEC-05 P1 existing drift | Source Rules khác deployed snapshot; feedback denied | Không suy test emulator local = Prod behavior | Read-only reconcile effective config trước rollout; fix ngoài 13A |
| SEC-06 P1 privacy | Chat UID keys vs Settings xóa old keys | Purge UI có thể không xóa cache thực tế | Targeted cleanup design; test shared-device/account switch |
| SEC-07 P1 scale | Context loads all user tasks/events before compacting | Prompt cap không hạn chế read cost/latency | Baseline workload, query windows/pagination/index design ở implementation |
| SEC-08 P1 deploy safety | Production project fallback + dirty checkout/version drift | Chạy nhầm runner có thể vào Prod | Explicit project/service allowlists và release artifact provenance |
| SEC-09 P1 assurance | Human review/full benchmark chưa xong; dependency findings lịch sử chưa triage | Không được gọi Phase 12 fully certified | Tách quality debt và group security gate; không fabricate metrics |

Không tìm thấy role toàn hệ thống dùng cho workspace, membership collection hoặc worker gửi email trong đường app đã scan. Đây là kết quả repository audit, không phải inventory mọi cloud resource/IAM. Chưa audit đầy đủ token revocation/account deletion, gateway/IP allowlist, cloud Storage policy hoặc bundle secret scan mới. Không ghi secret/env values vào tài liệu.

## 6. Coverage và việc không làm

Đã tìm callsites Firebase CRUD/listeners/transactions, Node Admin collection queries, Python REST evidence, local storage/timers; phân loại 38 đường trọng yếu ở trên. Các script provisioning/deploy/cleanup là tooling đặc quyền, không chạy trong 13A; không coi chúng là background jobs của sản phẩm. Không chứng nhận exhaustive audit mọi dependency/transitive cloud access.

Không có migration, staging write, API provider call, account tạo mới, Rules deployment hoặc schema change. Kết quả test mới và trạng thái quyết định nằm trong ba tài liệu liên quan; các mô tả TO-BE chưa là code hoạt động.

## 7. Final review — làm rõ bằng chứng và blockers (08/12/2026)

Đã đọc lại bốn tài liệu và so diff local Rules với snapshot bằng `git diff --no-index -- artifacts/production-phase12-20261207.local/deployed-firestore.rules firestore.rules`. Đây là read-only comparison; không lấy cloud Rules mới, không deploy. Exit code khác 0 của diff có thể có nghĩa hai file khác nhau, không là website failure.

| Collection/path | Local Rules | Production snapshot 07/12 | Khác biệt thực tế / ảnh hưởng |
| --- | --- | --- | --- |
| users/{uid} | Owner theo path CRUD | Cùng owner CRUD | Không thấy semantic diff ở path này; không suy private membership có thể nhét vào users profile |
| tasks/documents/chatConversations | userId owner CRUD | Cùng owner CRUD | Hiện là personal policy, không có group authz |
| calendarEvents | Owner CRUD | Owner read only | Client writes khác; CalendarEventDialog đi qua Node action nên snapshot read-only không chứng minh backend calendar lỗi |
| chatFeedback | Owner CRUD | Không match riêng, catchall deny | Nút feedback lưu client bị deny theo snapshot/report; chưa chứng minh cloud hiện tại vẫn như vậy |
| aiActionLogs | Owner read, client writes deny | Catchall deny toàn bộ | Khác client read, không khác khả năng Admin write |
| users/{uid}/memories | Owner read, client writes deny | Catchall deny toàn bộ | Khác direct client read; Node Admin memory access không chịu Rules này |
| documentVectors/aiActionExecutions | Explicit deny client read/write | Catchall deny client read/write | **Cùng effective deny**, explicit match thêm không là mở/đóng quyền mới |
| workspaces và mọi nhánh khác | Catchall deny | Catchall deny | Chưa hỗ trợ nhóm, không được gọi Rules nhóm đã sẵn sàng |

Không dùng Rules local làm nguồn duy nhất để deploy mới, cũng không mặc nhiên chọn snapshot làm desired state. Intended personal behavior cần review theo callsites, effective cloud Rules cần đọc tại đúng môi trường trước release. Không nới quyền để cleanup/test pass.

### Staging: biết gì và chưa biết gì

Lượt audit trước ghi **HttpRequestException, không HTTP response/status** ở ba root URLs. Chỉ biết môi trường công cụ chưa xác minh được reachability; chưa có inner exception/DNS/TLS/proxy/server logs để chốt root cause. Không đủ bằng chứng nói “Render ngủ”, “website sập”, “token sai” hoặc “Rules chặn” là nguyên nhân. Các giả thuyết đó phải được kiểm tra riêng khi có connectivity/quyền read-only phù hợp. Lượt Final Review này không lặp call live hoặc lấy kết quả lịch sử thay health hiện tại.

Trước staging write về sau: xác minh network root, sau đó manifest/project/token issuer/audience/authenticated safe endpoints/effective Rules. Root 200 riêng lẻ vẫn không đủ để đánh dấu RBAC/LLM/RAG sẵn sàng. Staging connectivity chưa xác minh không chặn chuẩn bị/code offline sau design approval.

### Phase12 dependencies còn lại

- Human evaluation thiếu mục/minh chứng và broad benchmark chưa nghiệm thu: không tuyên bố mọi tính năng AI đạt; không bắt task-only 13B hoàn thành broad reasoning/RAG benchmark khi Group AI disabled.
- Rules/deployment drift: cần xác minh effective target trước staging/release; không đồng nhất source snapshot và cloud.
- Dependency findings lịch sử chưa triage: không có scan mới trong review; phân tích reachable changed/runtime paths trước public staging/Production, không tự đoán mức exploit hoặc upgrade toàn repo.
- Canonical task/event context chưa reload ở FastAPI, Node context đọc nhiều records: design gate/known debt; Group AI deny trong 13B, xử lý scoped retrieval ở 13C hoặc effort riêng.
- Storage binary/OCR/email job chưa có bằng chứng triển khai đầy đủ: không là prerequisite task-only 13B, không được giới thiệu là capability của slice.

Read-only search `sendEmailVerification|emailVerified|deleteUser|deleteAccount|sendPasswordReset` ở src/server/ai-service không tìm thấy implemented verification/account-deletion flow (các tên vectorStore.deleteUserDocuments không phải Auth delete). Login/Register snippets hiện chỉ email-password sign-in/create rồi navigate welcome. Đây là bằng chứng thiếu UX verification trong repository paths đã đọc, không chứng minh Firebase project không có khả năng gửi verification email. DEC-06 cần chốt dependency này trước accept implementation; không sửa Auth trong review.

Phân mốc blocker chi tiết: [rollout §9](TAMCAM_PHASE13A_COMPATIBILITY_ROLLOUT.md). Hợp đồng cần duyệt và tám DEC gốc: [architecture policy](TAMCAM_PHASE13A_ARCHITECTURE_POLICY.md). Trạng thái tổng Final Review: **REVISION REQUIRED**, không phải outage/BLOCKED của toàn hệ thống.

Change log: chỉ bổ sung bảng semantic Rules diff, giới hạn chẩn đoán staging, Phase12 dependency milestones và source observations về email verification; không thay kết luận lịch sử thành kết quả test mới.
