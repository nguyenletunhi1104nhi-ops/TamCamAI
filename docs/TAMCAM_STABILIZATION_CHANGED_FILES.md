# Tệp thay đổi trong đợt stabilization

Bắt đầu 14/12, khóa local 15/12/2026. Danh sách là source/config/test/docs, không liệt kê lại toàn node_modules hoặc venv. Phiên bản cài đặt nằm trong lockfile và runtime inventory. Không commit/push/deploy.

## 32 tệp gốc đã sửa có chủ đích

| Tệp | Mục đích |
|---|---|
| ai-service/app.py | Tách prompt history/source thuần, giữ dữ liệu tài liệu là untrusted |
| ai-service/requirements.txt | Khóa nhánh dependency Python đã được kiểm bảo mật |
| eslint.config.js | Giới hạn lint khỏi artifacts/dependencies sinh ra |
| package-lock.json | Dependency và phiên bản đã vá, khóa integrity |
| package.json | Dependency và phiên bản đã vá, khóa integrity |
| scripts/chat-reading-ux-test.mjs | Kiểm thử thật theo phạm vi được ghi; hỗ trợ module/harness mới |
| scripts/chat-request-lifecycle-test.mjs | Kiểm thử thật theo phạm vi được ghi; hỗ trợ module/harness mới |
| scripts/group-chat-browser-test.mjs | Kiểm thử thật theo phạm vi được ghi; hỗ trợ module/harness mới |
| scripts/group-chat-emulator-test.mjs | Kiểm thử thật theo phạm vi được ghi; hỗ trợ module/harness mới |
| scripts/memory-context-test.mjs | Kiểm thử thật theo phạm vi được ghi; hỗ trợ module/harness mới |
| scripts/phase12-document-extraction.mjs | Kiểm thử thật theo phạm vi được ghi; hỗ trợ module/harness mới |
| scripts/rag-source-security-test.mjs | Kiểm thử thật theo phạm vi được ghi; hỗ trợ module/harness mới |
| scripts/task-dashboard-sync-test.mjs | Kiểm thử thật theo phạm vi được ghi; hỗ trợ module/harness mới |
| scripts/task-onboarding-test.mjs | Kiểm thử thật theo phạm vi được ghi; hỗ trợ module/harness mới |
| scripts/workspace-browser-test.mjs | Kiểm thử thật theo phạm vi được ghi; hỗ trợ module/harness mới |
| scripts/workspace-emulator-test.mjs | Kiểm thử thật theo phạm vi được ghi; hỗ trợ module/harness mới |
| server/index.js | Tách parser, admission trước buffer, hủy/timeout và lỗi an toàn |
| server/package-lock.json | Dependency và phiên bản đã vá, khóa integrity |
| server/package.json | Dependency và phiên bản đã vá, khóa integrity |
| server/utils/aiActionFirestoreDeps.js | Phục hồi action, quyền lúc ghi và bounded calendar reads |
| server/utils/aiActionServerRuntime.js | Phục hồi action, quyền lúc ghi và bounded calendar reads |
| server/utils/contextBuilder.js | Cursor/read budgets và không báo tổng trên tập thiếu |
| server/utils/extractTasks.js | Tách chuẩn hóa text thuần có parity test |
| server/utils/memoryService.js | Cursor/read budgets và không báo tổng trên tập thiếu |
| src/hooks/useUserCalendarEvents.js | Gắn dữ liệu với UID, chặn callback/setter cũ và cleanup listener |
| src/hooks/useUserTasks.js | Gắn dữ liệu với UID, chặn callback/setter cũ và cleanup listener |
| src/pages/Chat/Chat.jsx | Dùng cache contract, helper text và phân trang lịch sử |
| src/pages/Chat/components/ConversationManager.jsx | Phân trang history, giữ legacy/active và chặn xóa tất cả khi chưa tải hết |
| src/pages/GroupChat/GroupChat.css | Notice và xác nhận lưu tin nhắn đã xóa vô thời hạn |
| src/pages/GroupChat/GroupChat.jsx | Notice và xác nhận lưu tin nhắn đã xóa vô thời hạn |
| src/pages/Settings/Settings.jsx | Xóa cache đúng tài khoản, kiểm account race và lỗi storage |
| src/routes/ProtectedRoute.jsx | Đổi UID thì bỏ state riêng tư của account cũ |

## Tệp bổ sung ngoài danh sách baseline/excluded ban đầu

| Tệp | Mục đích |
|---|---|
| ai-service/ai/prompt_context.py | Tách prompt history/source thuần, giữ dữ liệu tài liệu là untrusted |
| ai-service/constraints-security.txt | Khóa nhánh dependency Python đã được kiểm bảo mật |
| docs/TAMCAM_STABILIZATION_ACCOUNT_ISOLATION.md | Báo cáo, bằng chứng, runbook hoặc kế hoạch bàn giao stabilization |
| docs/TAMCAM_STABILIZATION_ACTION_RECOVERY.md | Báo cáo, bằng chứng, runbook hoặc kế hoạch bàn giao stabilization |
| docs/TAMCAM_STABILIZATION_AI_QUALITY.md | Báo cáo, bằng chứng, runbook hoặc kế hoạch bàn giao stabilization |
| docs/TAMCAM_STABILIZATION_CHANGED_FILES.md | Báo cáo, bằng chứng, runbook hoặc kế hoạch bàn giao stabilization |
| docs/TAMCAM_STABILIZATION_CONCURRENCY_VERIFICATION.md | Báo cáo, bằng chứng, runbook hoặc kế hoạch bàn giao stabilization |
| docs/TAMCAM_STABILIZATION_FINAL_REPORT.md | Báo cáo, bằng chứng, runbook hoặc kế hoạch bàn giao stabilization |
| docs/TAMCAM_STABILIZATION_PERFORMANCE.md | Báo cáo, bằng chứng, runbook hoặc kế hoạch bàn giao stabilization |
| docs/TAMCAM_STABILIZATION_PRIVACY_RUNBOOK.md | Báo cáo, bằng chứng, runbook hoặc kế hoạch bàn giao stabilization |
| docs/TAMCAM_STABILIZATION_RELEASE_PLAN.md | Báo cáo, bằng chứng, runbook hoặc kế hoạch bàn giao stabilization |
| docs/TAMCAM_STABILIZATION_SCENARIO_TRACEABILITY.md | Báo cáo, bằng chứng, runbook hoặc kế hoạch bàn giao stabilization |
| docs/TAMCAM_STABILIZATION_SECURITY_REMEDIATION.md | Báo cáo, bằng chứng, runbook hoặc kế hoạch bàn giao stabilization |
| docs/TAMCAM_STABILIZATION_TRACKER.md | Báo cáo, bằng chứng, runbook hoặc kế hoạch bàn giao stabilization |
| scripts/ai-action-recovery-emulator-test.mjs | Kiểm thử thật theo phạm vi được ghi; hỗ trợ module/harness mới |
| scripts/bounded-firestore-emulator-test.mjs | Kiểm thử thật theo phạm vi được ghi; hỗ trợ module/harness mới |
| scripts/conversation-history-emulator-test.mjs | Kiểm thử thật theo phạm vi được ghi; hỗ trợ module/harness mới |
| scripts/document-parser-regression-test.mjs | Kiểm thử thật theo phạm vi được ghi; hỗ trợ module/harness mới |
| scripts/document-parser-security-test.mjs | Kiểm thử thật theo phạm vi được ghi; hỗ trợ module/harness mới |
| scripts/document-upload-http-test.mjs | Kiểm thử thật theo phạm vi được ghi; hỗ trợ module/harness mới |
| scripts/document-upload-server-test.mjs | Kiểm thử thật theo phạm vi được ghi; hỗ trợ module/harness mới |
| scripts/fixtures/action-crash-worker.mjs | Fault/emulator/format fixture tổng hợp, không dữ liệu người thật |
| scripts/fixtures/parser-worker-fault.mjs | Fault/emulator/format fixture tổng hợp, không dữ liệu người thật |
| scripts/fixtures/prompt-context-parity.py | Fault/emulator/format fixture tổng hợp, không dữ liệu người thật |
| scripts/fixtures/server-auth-preload.mjs | Fault/emulator/format fixture tổng hợp, không dữ liệu người thật |
| scripts/fixtures/stabilization-auth-emulator.cjs | Fault/emulator/format fixture tổng hợp, không dữ liệu người thật |
| scripts/personal-cache-browser-test.mjs | Kiểm thử thật theo phạm vi được ghi; hỗ trợ module/harness mới |
| scripts/personal-cache-privacy-test.mjs | Kiểm thử thật theo phạm vi được ghi; hỗ trợ module/harness mới |
| scripts/personal-listener-isolation-test.mjs | Kiểm thử thật theo phạm vi được ghi; hỗ trợ module/harness mới |
| scripts/protected-account-scope-test.mjs | Kiểm thử thật theo phạm vi được ghi; hỗ trợ module/harness mới |
| scripts/pure-refactor-parity-test.mjs | Kiểm thử thật theo phạm vi được ghi; hỗ trợ module/harness mới |
| scripts/stabilization-candidate.mjs | Runner/manifest/evidence preparation, không tự deploy hoặc gọi AI |
| scripts/stabilization-emulator-regression.mjs | Runner/manifest/evidence preparation, không tự deploy hoặc gọi AI |
| scripts/stabilization-final-verification.mjs | Runner/manifest/evidence preparation, không tự deploy hoặc gọi AI |
| scripts/stabilization-preservation.mjs | Runner/manifest/evidence preparation, không tự deploy hoặc gọi AI |
| scripts/stabilization-public-staging.mjs | Runner/manifest/evidence preparation, không tự deploy hoặc gọi AI |
| scripts/stabilization-python-advisories.mjs | Runner/manifest/evidence preparation, không tự deploy hoặc gọi AI |
| scripts/stabilization-python-update.mjs | Runner/manifest/evidence preparation, không tự deploy hoặc gọi AI |
| scripts/stabilization-quality-packet.mjs | Runner/manifest/evidence preparation, không tự deploy hoặc gọi AI |
| scripts/stabilization-regression.mjs | Runner/manifest/evidence preparation, không tự deploy hoặc gọi AI |
| scripts/stabilization-scenario-traceability.mjs | Runner/manifest/evidence preparation, không tự deploy hoặc gọi AI |
| scripts/stabilization-source-manifest.mjs | Runner/manifest/evidence preparation, không tự deploy hoặc gọi AI |
| server/utils/aiActionMutationJournal.js | Mutation/receipt atomic, lease/fencing và đối soát |
| server/utils/boundedFirestoreRead.js | Cursor/read budgets và không báo tổng trên tập thiếu |
| server/utils/documentLimits.js | Parser process/limits/resource budget và upload guard |
| server/utils/documentParser.js | Parser process/limits/resource budget và upload guard |
| server/utils/documentParserCore.js | Parser process/limits/resource budget và upload guard |
| server/utils/documentParserWorker.js | Parser process/limits/resource budget và upload guard |
| server/utils/documentText.js | Tách chuẩn hóa text thuần có parity test |
| server/utils/documentUpload.js | Parser process/limits/resource budget và upload guard |
| server/utils/documentWorkerEnvironment.js | Parser process/limits/resource budget và upload guard |
| server/vendor/README.md | Bản SheetJS đã vá và thông tin nguồn/hash |
| server/vendor/xlsx-0.20.3.tgz | Bản SheetJS đã vá và thông tin nguồn/hash |
| src/services/conversationHistory.js | Phân trang history, giữ legacy/active và chặn xóa tất cả khi chưa tải hết |
| src/utils/chatConversationText.js | Tách hàm thuần title/summary/text, giữ hành vi cũ |
| src/utils/groupChatPrivacy.js | Notice và xác nhận lưu tin nhắn đã xóa vô thời hạn |
| src/utils/personalChatStorage.js | Dùng cùng hợp đồng 4 cache keys theo UID |

## Giới hạn và phần giữ nguyên

402 tệp gốc an toàn giữ nguyên hash; original deletion docs/FIREBASE_RULES.md được giữ nguyên, không tự phục hồi. Ba fixture assignment-table.docx, assignment-text.pdf, scan-no-text.pdf đã có từ trước nhưng bị bộ lọc binary của snapshot loại; chỉ có hash hiện tại trong candidate, không tự gọi là file mới hoặc chứng minh before/after bytes. Các test hiện tại chỉ đọc ba fixture này.

Credential paths, .env thật, artifacts/build/cache và tài liệu tham khảo ngoài application input không nằm trong source package. Cache Vite có thể tạo lại đã được dọn riêng một lần khi ổ C hết chỗ; nguồn, dữ liệu người dùng và raw evidence được giữ.
