# TamCamAI — Test Verification Report

Audit14/12/2026, Asia/Ho_Chi_Minh, Windows/PowerShell, main dirty HEAD579627d. Không chạy paid LLM/embedding hoặc tùy tiện ghi dữ liệu thật. Provider keys tắt trong regression; real .env giữ nguyên. “Fixture” gồm mocked model/DB/transport khi harness dùng chúng; emulator/browser thật vẫn là local, không phải cloud.

## Kết quả audit hiện hành

**33 suite/check entries:31 PASSED,1 FAILED,1 BLOCKED.** Đây là số suite, không phải tổng individual cases hay phần trăm chất lượng AI.83 individual FastAPI tests và63 deterministic AI cases là hai tập được báo riêng. Test group một dòng PASS có thể chứa nhiều assertions; không cộng lẫn chúng.

Failed: `task-onboarding-test.mjs` VM loader parse `ai-service/shared/task-status.json` như JavaScript, `SyntaxError: Unexpected token ':'`, chưa chạy assertions. Đây là lỗi harness cần sửa, chưa chứng minh NotificationManager sản phẩm hỏng. Audit không sửa harness/code.

Blocked: root `eslint .` timeout180s vì chỉ ignore dist, quét artifacts/builds/old release copies. Log chứa Babel deoptimization cho artifact JS lớn. Chạy đúng intended sources222 files riêng đạt0 errors/0 warnings; không thay config để “cho xanh”.

Hai corrections giữ raw:

- Welcome navigation lần đầu audit thiếu `--experimental-vm-modules`; chạy đúng flag đạt. Đây là invocation error của audit, không đưa thành lỗi sản phẩm.
- FastAPI run trong sandbox timeout180s, chưa có case result. Cùng83 tests chạy với quyền local TestClient cần thiết đạt trong1.162s unittest runtime; không suy ra app latency. Không gán nguyên nhân sâu hơn môi trường khi chưa chứng minh.

Personal Chat browser lần đầu có `Execution context was destroyed` sau Markdown/render checks; lặp đúng script đạt7 nhóm PASS. Giữ `chat-browser.log` và `chat-browser-repeat.log`, ghi khả năng harness/dev-server flakiness; không giả lần đầu sạch.

Evidence JSON: `artifacts/project-audit/2026-12-14/final-test-results.json`, raw `test-results.json` và log mỗi suite. Runtime API keys không có trong logs. Không test online model, không dùng kết quả mock để xác nhận model thật.

## Suite inventory và execution

Source inventory nhận diện60 test/evaluation/operational files theo tên + package test/eval entrypoints, Python unittest và server evaluators; chưa có instrumented line/branch coverage. Full path list nằm trong inventory.json. Chỉ chạy subset an toàn mô tả dưới đây; live runners có sẵn không tự gọi.

| Test Suite | Environment | Command | Total | Passed | Failed | Skipped | Duration | Evidence | Status |
|---|---|---|---|---|---|---|---|---|---|
| ai-quality-eval | local; provider keys disabled | `D:\node.exe scripts/ai-quality-eval.mjs` | Không đếm case | Suite đạt | — | Không báo số skip giả | 3733ms | artifacts/project-audit/2026-12-14/ai-quality-eval.log | PASSED |
| build | local; provider keys disabled | `D:\node.exe node_modules/vite/bin/vite.js build` | Không đếm case | Suite đạt | — | Không báo số skip giả | 10840ms | artifacts/project-audit/2026-12-14/build.log | PASSED |
| lint | local; provider keys disabled | `D:\node.exe node_modules/eslint/bin/eslint.js . --format json` | Không đếm case | — | — | Không báo số skip giả | 181713ms | artifacts/project-audit/2026-12-14/lint.log | BLOCKED |
| phase12-context-test | local; provider keys disabled | `D:\node.exe scripts/phase12-context-test.mjs` | 1 PASS groups/lines | Suite đạt | — | Không báo số skip giả | 2205ms | artifacts/project-audit/2026-12-14/phase12-context-test.log | PASSED |
| ai-chat-business-test | local; provider keys disabled | `D:\node.exe scripts/ai-chat-business-test.mjs` | 4 PASS groups/lines | Suite đạt | — | Không báo số skip giả | 2038ms | artifacts/project-audit/2026-12-14/ai-chat-business-test.log | PASSED |
| phase12-document-extraction | local; provider keys disabled | `D:\node.exe scripts/phase12-document-extraction.mjs` | Không đếm case | Suite đạt | — | Không báo số skip giả | 4700ms | artifacts/project-audit/2026-12-14/phase12-document-extraction.log | PASSED |
| ai-action-server-runtime-test | local; provider keys disabled | `D:\node.exe scripts/ai-action-server-runtime-test.mjs` | 14 PASS groups/lines | Suite đạt | — | Không báo số skip giả | 673ms | artifacts/project-audit/2026-12-14/ai-action-server-runtime-test.log | PASSED |
| rag-source-security-test | local; provider keys disabled | `D:\node.exe scripts/rag-source-security-test.mjs` | 5 PASS groups/lines | Suite đạt | — | Không báo số skip giả | 4125ms | artifacts/project-audit/2026-12-14/rag-source-security-test.log | PASSED |
| ai-chat-provenance-test | local; provider keys disabled | `D:\node.exe scripts/ai-chat-provenance-test.mjs` | 4 PASS groups/lines | Suite đạt | — | Không báo số skip giả | 6259ms | artifacts/project-audit/2026-12-14/ai-chat-provenance-test.log | PASSED |
| ai-calendar-server-runtime-test | local; provider keys disabled | `D:\node.exe scripts/ai-calendar-server-runtime-test.mjs` | 1 PASS groups/lines | Suite đạt | — | Không báo số skip giả | 745ms | artifacts/project-audit/2026-12-14/ai-calendar-server-runtime-test.log | PASSED |
| memory-context-test | local; provider keys disabled | `D:\node.exe scripts/memory-context-test.mjs` | 1 PASS groups/lines | Suite đạt | — | Không báo số skip giả | 667ms | artifacts/project-audit/2026-12-14/memory-context-test.log | PASSED |
| document-rag-test | local; provider keys disabled | `D:\node.exe scripts/document-rag-test.mjs` | 8 PASS groups/lines | Suite đạt | — | Không báo số skip giả | 2404ms | artifacts/project-audit/2026-12-14/document-rag-test.log | PASSED |
| api-reliability-test | local; provider keys disabled | `D:\node.exe scripts/api-reliability-test.mjs` | Không đếm case | Suite đạt | — | Không báo số skip giả | 574ms | artifacts/project-audit/2026-12-14/api-reliability-test.log | PASSED |
| ai-action-proposals-test | local; provider keys disabled | `D:\node.exe scripts/ai-action-proposals-test.mjs` | 3 PASS groups/lines | Suite đạt | — | Không báo số skip giả | 770ms | artifacts/project-audit/2026-12-14/ai-action-proposals-test.log | PASSED |
| semantic-rag-eval | local; provider keys disabled | `D:\node.exe scripts/semantic-rag-eval.mjs` | Không đếm case | Suite đạt | — | Không báo số skip giả | 2624ms | artifacts/project-audit/2026-12-14/semantic-rag-eval.log | PASSED |
| ai-action-review-ux-test | local; provider keys disabled | `D:\node.exe scripts/ai-action-review-ux-test.mjs` | 8 PASS groups/lines | Suite đạt | — | Không báo số skip giả | 436ms | artifacts/project-audit/2026-12-14/ai-action-review-ux-test.log | PASSED |
| welcome-session-test | local; provider keys disabled | `D:\node.exe scripts/welcome-session-test.mjs` | 2 PASS groups/lines | Suite đạt | — | Không báo số skip giả | 427ms | artifacts/project-audit/2026-12-14/welcome-session-test.log | PASSED |
| internal-calendar-agent-test | local; provider keys disabled | `D:\node.exe scripts/internal-calendar-agent-test.mjs` | 1 PASS groups/lines | Suite đạt | — | Không báo số skip giả | 586ms | artifacts/project-audit/2026-12-14/internal-calendar-agent-test.log | PASSED |
| welcome-navigation-test | local; provider keys disabled | `node --experimental-vm-modules scripts/welcome-navigation-test.mjs` | Không đếm case | Suite đạt | — | Không báo số skip giả | 1628ms | artifacts/project-audit/2026-12-14/welcome-navigation-correct-command.log | PASSED |
| task-dashboard-sync-test | local; provider keys disabled | `D:\node.exe --experimental-vm-modules scripts/task-dashboard-sync-test.mjs` | 7 PASS groups/lines | Suite đạt | — | Không báo số skip giả | 3256ms | artifacts/project-audit/2026-12-14/task-dashboard-sync-test.log | PASSED |
| chat-request-lifecycle-test | local; provider keys disabled | `D:\node.exe --experimental-vm-modules scripts/chat-request-lifecycle-test.mjs` | 20 PASS groups/lines | Suite đạt | — | Không báo số skip giả | 9859ms | artifacts/project-audit/2026-12-14/chat-request-lifecycle-test.log | PASSED |
| task-onboarding-test | local; provider keys disabled | `D:\node.exe --experimental-vm-modules scripts/task-onboarding-test.mjs` | Không đếm case | — | 1 suite, chưa vào assertions | Không báo số skip giả | 1331ms | artifacts/project-audit/2026-12-14/task-onboarding-test.log | FAILED |
| calendar-interactions-test | local; provider keys disabled | `D:\node.exe --experimental-vm-modules scripts/calendar-interactions-test.mjs` | 8 PASS groups/lines | Suite đạt | — | Không báo số skip giả | 1760ms | artifacts/project-audit/2026-12-14/calendar-interactions-test.log | PASSED |
| fastapi-unittest | local; provider keys disabled | `C:\Users\ADMIN\Documents\TamCamAI-Web\ai-service\.venv\Scripts\python.exe -B -X utf8 -m unittest discover -s tests -q` | 83 | 83 | — | Không báo số skip giả | 180264ms | artifacts/project-audit/2026-12-14/fastapi-unittest-local.log | PASSED |
| security-build | local; provider keys disabled | `D:\node.exe scripts/ai-operational-security-test.mjs` | 3 PASS groups/lines | Suite đạt | — | Không báo số skip giả | 842ms | artifacts/project-audit/2026-12-14/security-build.log | PASSED |
| source-lint | local fixture/browser/source | `Runner/script trong evidence` | 222 | Suite đạt | — | Không báo số skip giả | Không đo riêng | artifacts/project-audit/2026-12-14/lint-source.json | PASSED |
| group-emulator | demo emulator | `Runner/script trong evidence` | 17 | Suite đạt | — | Không báo số skip giả | Không đo riêng | artifacts/project-audit/2026-12-14/group-chat-emulator.log | PASSED |
| group-browser | local fixture/browser/source | `Runner/script trong evidence` | 13 | Suite đạt | — | Không báo số skip giả | Không đo riêng | artifacts/project-audit/2026-12-14/group-chat-browser.log | PASSED |
| workspace-emulator | demo emulator | `Runner/script trong evidence` | 19 | Suite đạt | — | Không báo số skip giả | Không đo riêng | artifacts/project-audit/2026-12-14/workspace-emulator.log | PASSED |
| workspace-browser | demo emulator | `Runner/script trong evidence` | 5 | Suite đạt | — | Không báo số skip giả | Không đo riêng | artifacts/project-audit/2026-12-14/workspace-browser.log | PASSED |
| personal-rules | demo emulator | `Runner/script trong evidence` | 33 | Suite đạt | — | Không báo số skip giả | Không đo riêng | artifacts/project-audit/2026-12-14/personal-rules.log | PASSED |
| calendar-browser | local fixture/browser/source | `Runner/script trong evidence` | 10 | Suite đạt | — | Không báo số skip giả | Không đo riêng | artifacts/project-audit/2026-12-14/calendar-browser.log | PASSED |
| chat-browser | local fixture/browser/source | `Runner/script trong evidence` | Không đếm case | Suite đạt | — | Không báo số skip giả | Không đo riêng | artifacts/project-audit/2026-12-14/chat-browser-repeat.log | PASSED |

## Fresh Group Chat, Workspace và Rules evidence

- Group integration17 groups: `artifacts/phase13d.local/emulator-1797242190294/report.json`.
- Group browser13 groups: `artifacts/phase13d.local/browser-1797242167852/report.json`; real Auth + Firestore SDK emulators, no fake message listeners. Lost HTTP acknowledgement retry, own edit/delete, reply canonical, source task, read cursor, pagination, offline reconnect, live revoke, scope switch, archive, UID limiter and plaintext XSS checks.
- Workspace integration19 groups: `artifacts/phase13b.local/emulator-1797242259172/report.json`.
- Workspace browser5 groups: `artifacts/phase13b.local/browser-1797242340711/report.json`; signing/directory/client listeners fixtures, không diễn giải thành live SDK scope toàn app.
- Personal Rules33 assertions chạy mới: owner CRUD/read, foreign/anonymous deny, owner injection deny, vector/action direct writes deny. Snapshot emulator không phải Production Rules.
- Group message-query Rules dependency có thể chỉ re-evaluate sau query change trên emulator: integration test thêm owner message sau revoke để xác minh stream deny. Browser own-membership listener đã được kiểm riêng: revoke làm ẩn nội dung không cần post tin mới. Không hứa thu hồi nội dung đã được chụp/đọc trước đó.

Project IDs cố định `demo-tamcam-phase13d-policy`, `demo-tamcam-phase13d`, `demo-tamcam-phase13b`, `demo-tamcam-phase13b-browser`, `demo-tamcam-phase12`; runner chỉ chạy với explicit loopback emulator. Seed/cleanup synthetic scopes; không Firestore cloud writes, không deploy Rules. Emulators đóng sau kiểm tra.

## Responsive / UX observations

- Group browser đo320,375,390,430,614,768,1024,1280,1440,1920. Không page horizontal overflow; tại614×678 feed403px, composer bottom677px. Screenshot mobile390×850 hiện hành nằm trong group browser folder.
- Calendar browser10 viewports320–1920 (có1530; không riêng614): no horizontal/outer overflow, sidebar nằm cạnh lịch khi content>=1100. Tại1530×695 content1250, grid970+260, feed293px. `artifacts/calendar-layout.local/measurements.json`, `calendar-390.png`, `calendar-1530.png` đã mở kiểm tra hình.
- Personal Chat fixture8 CSS viewports, gồm614×678; feed403px trong lượt mới, không phải số243px lịch sử. Screenshot `artifacts/chat-reading.local/chat-390.png`, `chat-614.png`, `chat-1440.png`; no HTML/script/unsafe URL/image rendering; copy code/citations;12 composer changes không render lại Markdown bất biến trong fixture. Không phải đo React toàn hệ thống.
- Dashboard native Task Detail/sync và Calendar/Analytics được component tests; không có fresh full-page Dashboard browser ở toàn10 widths trong audit này. Login/Profile/Settings kiểm source và controls, chưa có keyboard/screen-reader/contrast audit toàn trang. Không tuyên bố WCAG2.2AA hoặc iOS thực đã đạt.

## 8 luồng tích hợp

| Luồng | Hiện trạng audit14/12 | Chưa kiểm/chưa có |
|---|---|---|
| Login→Dashboard→Create→Complete→Analytics | Auth/session fixture + task-dashboard snapshot/transaction fixtures; historical staging có luồng thật | Fresh cloud end-to-end toàn luồng NOT TESTED |
| Upload→Analyze→Proposal→Confirm→Task→Calendar | Parser thật4 file + action/calendar fixtures pass | Paid embedding/LLM/staging write không chạy mới; chưa original-file storage/OCR |
| AI Chat→Context→Retrieval→Citation/Action | Business/source/action/lifecycle fixtures và browser render pass | Fresh LLM/canonical cloud RAG quality NOT TESTED |
| Workspace→Invite→Accept→Assign→Progress→Revoke |19 integration+5 browser groups, actual demo Firestore | Current cloud IAM/Auth directory delivery/Rules NOT VERIFIED |
| Group Chat→Share Task→Open→Update Progress | Group browser share/open fresh auth check;13B progress khác harness pass | Một browser test liên tục share→open→edit-progress chưa assert trọn chuỗi |
| Switch workspace→Scoped data→AI isolation | Group switch/emulator, negative group-AI boundary tests pass | Positive Group AI capability NOT IMPLEMENTED |
| Deadline→Job→Notification→Read state | Chỉ browser notification code và timer; read state chat riêng có test | Durable reminder scheduler/delivery chưa có; onboarding harness FAILED |
| Delete message→Tombstone→Retention ACL | Real transaction+SDK/UI pass, sender/Owner vault read deny | Cloud IAM/backups/data-erasure workflow UNKNOWN |

## 38 đường dữ liệu13A — đối chiếu lại

Giữ D01–D38, không đánh số lại. Đây là access-path review, không phải38 E2E tests. Các đường nhóm mới nằm ở Workspace/GroupChat services; không lén đưa group vào personal top-level collections. Cloud data quality/duplicate/orphan records không được quét vì không được phép dùng dữ liệu thật tùy tiện.

| ID | Area/operation | Source | Review hiện tại |
|---|---|---|---|
| D01 | users: Login/register/session | Login, Register, firebase.js, useAuthUser | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D02 | users: Profile/settings read/write | Header, Profile, Settings | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D03 | tasks: Live list | useUserTasks | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D04 | tasks: Auxiliary live lists | Header/Profile/AnalysisResult | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D05 | tasks: Create | CreateTaskForm.handleSubmit | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D06 | tasks: Direct ID read/listen | TaskDetail, EditTask | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D07 | tasks: Update/status lifecycle | taskMutations.updateUserTask | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D08 | tasks: Checklist replace | taskDetail/Checklist.toggleItem | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D09 | tasks: Delete | taskDetail/ActionButtons | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D10 | tasks: Reschedule | calendar/RightSidebar.applySuggestion | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D11 | events: Live list | useUserCalendarEvents | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D12 | events: Create/update/delete | CalendarEventDialog → aiActionExecutor | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D13 | documents: Analyze uploaded buffer | POST /api/analyze-document; UploadDocument/Chat | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D14 | documents/chunks: Persist extraction | AnalysisResult.saveAnalyzedDocument; Chat upload | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D15 | documents: Read list | Chat getDocs | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D16 | documents: Read supplied IDs / list | Node loadUserDocumentsForRetrieval | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D17 | documents/chunks: Source preview | /api/documents/source; sourcePreview | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D18 | documents/vectors: Reindex | /api/documents/reindex; reindexUserDocument | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D19 | embeddings/vectors: Upsert/search/delete | vectorStore Firestore/native/in-memory variants | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D20 | retrieval: Search/answer | /api/documents/search,/answer; retrievalService, retrieveOwnedDocumentChunks | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D21 | evidence: Reload canonical text | FastAPI verify_document_evidence/load_document | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D22 | task/event context: Accept and bound | FastAPI bound_chat_request | Input client được bound/allowlist18KB; businessQuery client bị xóa. Tasks/events vẫn không canonical-rehydrate từ DB; không chứng minh DB leak. |
| D23 | context: Build | /api/context/build; createContextBuilder | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D24 | memories: List/upsert/patch/delete/extract | /api/memory*; memoryService | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D25 | conversations: Create/list/update/rename/delete | Chat persistence functions | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D26 | chat feedback: Create | Chat feedback | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D27 | proposals: Draft/confirm UI | Chat action review, aiActionReviewState, AI schema | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D28 | action executions: Claim/dedup/status | aiActionFirestoreDeps.claimExecution/updateExecution | Claim execution riêng với resource mutation: idempotency/readback có test; crash-window reconciliation chưa test mới. |
| D29 | task actions: Create/read/update/delete | aiActionServerRuntime + aiActionFirestoreDeps | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D30 | calendar actions: CRUD/conflicts/linked task | Same runtime/deps | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D31 | logs: Append/read | runtime writeAudit, deps.addAuditLog; aiActionLogs | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D32 | analytics: Calculate | Dashboard/Analytics + taskState/dailySchedule | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D33 | notifications: Live reads/timer/dedup | NotificationManager, notificationService | Effect phụ thuộc user/permission; browser timer chỉ khi app mở, chưa push/job. |
| D34 | reminder/background jobs: Scheduled delivery | No durable worker/queue/provider path located in app audit | Không có durable scheduler/worker được triển khai. |
| D35 | cache/history: localStorage | Chat keys uid/guest; active conversation uid; qLearningPolicy | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D36 | cache cleanup: Clear local data | Settings.handleClearLocalData | CONFIRMED: Settings xóa key không UID suffix, Chat dùng UID suffix; không xóa dữ liệu hiện hành. |
| D37 | request/metrics cache: Limiter; transport cert cache; evidence local cache | Node requestLimits; Python firebase_auth/document_evidence | Đường personal vẫn hiện diện trong code; group không reuse personal adapter. Đối chiếu source inventory và tests tương ứng; không chứng nhận cloud. |
| D38 | Storage original files: Upload/download | SDK init; source.originalAvailable=false | Chỉ init Storage; source.originalAvailable=false; không upload/download gốc hoặc Storage Rules được kiểm chứng. |

## 61 scenarios13A — applicability và mức xác minh

Giữ primary classification ở §10 báo cáo13A:30 Phase13B,14 Phase13C,9 Regression,0 intrinsic Staging-only,8 Future. Môi trường staging là chiều thứ hai; đòi hỏi actual cloud token/IAM/index/revoke/job/provider cho capability tương ứng, không đổi ID thành case staging mới để tăng số pass.

30 core13B có executable variants trong suites hiện hành;29 hàng được triển khai trong scope variant, R03 chỉ guard archive chứ chưa management UI.9 personal regression có evidence fixtures/partial emulator.4 Future rows W10/W13/R11/R16 có assignment/deny/read-only variants, **whole scenario vẫn Future**, không hoàn tất full editor/cancel/owner leave/archive lifecycle. R12/A15/A16/A17 chưa có implementation tương ứng.14 Group AI13C chưa chạy positive tests vì chức năng chưa có.

**0/61 được tuyên bố đã nghiệm thu đủ toàn bộ runtime variants + cloud conditions của scenario gốc.** Đây không phải0 chức năng hoạt động: local backend/Rules/browser evidence từng variant được chỉ rõ. Không suy ra61 pass từ17/19 group labels. Không yêu cầu chạy positive AI/jobs/ownership-transfer test trước khi chức năng được triển khai/duyệt.

| ID | Operation gốc | Phân loại hiện hành | Trạng thái | Bằng chứng/giới hạn |
|---|---|---|---|---|
| P01 | Login, list | Regression | PARTIALLY VERIFIED | task-dashboard-sync/calendar-interactions/chat-request-lifecycle/rag-source fixtures; P01/P08 emulator variants; chưa nghiệm thu toàn bộ runtime variants |
| P02 | Read calendar | Regression | PARTIALLY VERIFIED | task-dashboard-sync/calendar-interactions/chat-request-lifecycle/rag-source fixtures; P01/P08 emulator variants; chưa nghiệm thu toàn bộ runtime variants |
| P03 | Read/search/source | Regression | PARTIALLY VERIFIED | task-dashboard-sync/calendar-interactions/chat-request-lifecycle/rag-source fixtures; P01/P08 emulator variants; chưa nghiệm thu toàn bộ runtime variants |
| P04 | Ask/restore personal chat | Regression | PARTIALLY VERIFIED | task-dashboard-sync/calendar-interactions/chat-request-lifecycle/rag-source fixtures; P01/P08 emulator variants; chưa nghiệm thu toàn bộ runtime variants |
| P05 | Aggregate | Regression | PARTIALLY VERIFIED | task-dashboard-sync/calendar-interactions/chat-request-lifecycle/rag-source fixtures; P01/P08 emulator variants; chưa nghiệm thu toàn bộ runtime variants |
| P06 | Restore/list | Regression | PARTIALLY VERIFIED | task-dashboard-sync/calendar-interactions/chat-request-lifecycle/rag-source fixtures; P01/P08 emulator variants; chưa nghiệm thu toàn bộ runtime variants |
| P07 | Create/update/complete | Regression | PARTIALLY VERIFIED | task-dashboard-sync/calendar-interactions/chat-request-lifecycle/rag-source fixtures; P01/P08 emulator variants; chưa nghiệm thu toàn bộ runtime variants |
| P08 | Query personal | Regression | PARTIALLY VERIFIED | task-dashboard-sync/calendar-interactions/chat-request-lifecycle/rag-source fixtures; P01/P08 emulator variants; chưa nghiệm thu toàn bộ runtime variants |
| P09 | Resolve scope | Regression | PARTIALLY VERIFIED | task-dashboard-sync/calendar-interactions/chat-request-lifecycle/rag-source fixtures; P01/P08 emulator variants; chưa nghiệm thu toàn bộ runtime variants |
| W01 | Switch/list | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| W02 | Promote/invite Leader | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| W03 | Direct get/update | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| W04 | Read/query | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| W05 | Change workspaceId | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| W06 | Elevate role/owner | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| W07 | Assign D | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| W08 | Change deadline/priority | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| W09 | Toggle/status | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| W10 | Assign B/deadline | Future | PARTIALLY IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| W11 | Inject checklist title/add/delete/reorder | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| W12 | Toggle/status không được giao | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| W13 | Edit title/assign/cancel | Future | PARTIALLY IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| W14 | Client write bypass Node | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| W15 | Cancel/delete | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| W16 | Any protected operation | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| W17 | Page/filter/count | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| W18 | List members vs raw invites | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| R01 | Progress transaction | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| R02 | Assign/deadline | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| R03 | Edit | Phase13B | PARTIALLY IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| R04 | Concurrent title/toggle | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| R05 | Double confirm/request | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| R06 | Replay mutated request | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| R07 | Concurrent accept twice | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| R08 | Accept | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| R09 | Accept old invite | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| R10 | Replay accept | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| R11 | Leave/self-demote/delete preflight | Future | PARTIALLY IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| R12 | Transfer concurrent with revoke B | Future | NOT IMPLEMENTED / NOT TESTED | Group Calendar/original file/jobs/ownership transfer chưa có; chưa nghiệm thu toàn bộ runtime variants |
| R13 | Reconnect/query/restore | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| R14 | View/reassign | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| R15 | Mutate/read protected service | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| R16 | Edit/invite vs revoke/self-leave | Future | PARTIALLY IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| A01 | Direct call bypass hidden UI | Phase13B | IMPLEMENTED / VARIANTS VERIFIED | workspace-emulator19 groups; workspace-browser5 groups; group SDK/auth/revoke supplementary checks; chưa nghiệm thu toàn bộ runtime variants |
| A02 | Late AI response | Phase13C | DESIGN ONLY / NOT TESTED | Group AI deny boundary, chưa implementation; chưa nghiệm thu toàn bộ runtime variants |
| A03 | Confirm | Phase13C | DESIGN ONLY / NOT TESTED | Group AI deny boundary, chưa implementation; chưa nghiệm thu toàn bộ runtime variants |
| A04 | Execute | Phase13C | DESIGN ONLY / NOT TESTED | Group AI deny boundary, chưa implementation; chưa nghiệm thu toàn bộ runtime variants |
| A05 | Replay action | Phase13C | DESIGN ONLY / NOT TESTED | Group AI deny boundary, chưa implementation; chưa nghiệm thu toàn bộ runtime variants |
| A06 | Retrieve/source | Phase13C | DESIGN ONLY / NOT TESTED | Group AI deny boundary, chưa implementation; chưa nghiệm thu toàn bộ runtime variants |
| A07 | Open source | Phase13C | DESIGN ONLY / NOT TESTED | Group AI deny boundary, chưa implementation; chưa nghiệm thu toàn bộ runtime variants |
| A08 | Document QA | Phase13C | DESIGN ONLY / NOT TESTED | Group AI deny boundary, chưa implementation; chưa nghiệm thu toàn bộ runtime variants |
| A09 | AI action execute | Phase13C | DESIGN ONLY / NOT TESTED | Group AI deny boundary, chưa implementation; chưa nghiệm thu toàn bộ runtime variants |
| A10 | Group question | Phase13C | DESIGN ONLY / NOT TESTED | Group AI deny boundary, chưa implementation; chưa nghiệm thu toàn bộ runtime variants |
| A11 | Read history by ID | Phase13C | DESIGN ONLY / NOT TESTED | Group AI deny boundary, chưa implementation; chưa nghiệm thu toàn bộ runtime variants |
| A12 | Restore/read/export | Phase13C | DESIGN ONLY / NOT TESTED | Group AI deny boundary, chưa implementation; chưa nghiệm thu toàn bộ runtime variants |
| A13 | Search/context/source | Phase13C | DESIGN ONLY / NOT TESTED | Group AI deny boundary, chưa implementation; chưa nghiệm thu toàn bộ runtime variants |
| A14 | Execute/retry/readback | Phase13C | DESIGN ONLY / NOT TESTED | Group AI deny boundary, chưa implementation; chưa nghiệm thu toàn bộ runtime variants |
| A15 | Create/update linked event | Future | NOT IMPLEMENTED / NOT TESTED | Group Calendar/original file/jobs/ownership transfer chưa có; chưa nghiệm thu toàn bộ runtime variants |
| A16 | Download/upload request | Future | NOT IMPLEMENTED / NOT TESTED | Group Calendar/original file/jobs/ownership transfer chưa có; chưa nghiệm thu toàn bộ runtime variants |
| A17 | Retry/deliver | Future | NOT IMPLEMENTED / NOT TESTED | Group Calendar/original file/jobs/ownership transfer chưa có; chưa nghiệm thu toàn bộ runtime variants |
| A18 | Return/persist response | Phase13C | DESIGN ONLY / NOT TESTED | Group AI deny boundary, chưa implementation; chưa nghiệm thu toàn bộ runtime variants |

## Lịch sử AI quality — không trộn vào kết quả mới

Phase11: raw batch16 responses,12 thực gọi OpenAI và4 local, model provider trả `gpt-4o-2024-08-06`. Phase12:150 scenario definitions,80 executable routing labels trên known set,70 chưa có executor đủ; known-set80/80 sau dùng holdout để sửa không là independent accuracy. Một cuộc hội thoại thật5 lượt có3,351 token và timing mẫu nhỏ trong historical artifact; audit này0 live provider calls.

Đã đọc raw Phase12/historical reports và import human review: phiếu16 responses chưa hoàn chỉnh evidence, hai tiêu chí còn thiếu; không tự điền điểm hay công bố Groundedness/Citation Accuracy. Historical staging TXT→semantic embedding→QA→confirmation→task/calendar có smoke/E2E nhưng không đại diện mọi file/viewport/model. Không dùng fixture semantic18-dimensional lexicon làm embedding thật.

Đối chiếu raw: `live-local-report.json` có16 results,12 model gpt-4o-2024-08-06 và4 local_rule; imported human review vẫn Human Review Pending, reviewedCases=0 vì rubric chưa đủ evidence. Raw API staging smoke có9 bước Passed nhưng giữ overall **Partially Completed**; không đổi nhãn này thành full pass. Browser staging cũ là **Passed within executed scope**. Không cộng các kết quả lịch sử vào33 suite hiện hành.

Hiện hành:63 deterministic cases pass; real extraction TXT/PDF/DOCX, scan0 chars;83 FastAPI tests pass. Chỉ kết luận logic trong phạm vi fixtures/parser hiện tại, không tính “AI thông minh bao nhiêu phần trăm”, production P95/token bills/cost accuracy.

## Bị giới hạn / không chạy

Không fresh paid model/embedding benchmark; không cloud DB scans; không Auth tài khoản thật; không API penetration Production; không cloud Rules/IAM/Storage snapshots14/12; không load/billing/Lighthouse/WCAG certification. Production root timeout10s từ môi trường này, không kết luận website sập. Render MCP `live` chỉ xác nhận deploy metadata, không end-user E2E.
