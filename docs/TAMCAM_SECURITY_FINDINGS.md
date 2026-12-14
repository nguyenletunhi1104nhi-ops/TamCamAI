# TamCamAI — Security & Privacy Findings

Audit14/12/2026, `main` dirty, HEAD `579627deed39830c04b2a6f0b553a8dfa34ad1d9`. Chỉ đọc code/config, fixture/emulator, npm advisory lookup; không pentest Production, không đổi Rules/key/model. [Báo cáo chính](TAMCAM_MASTER_PROJECT_AUDIT_REPORT.md), [kiểm thử](TAMCAM_TEST_VERIFICATION_REPORT.md).

Severity thể hiện tác động và tính khả thi tại ứng dụng; severity package do npm/GitHub công bố là trường riêng. Không có exploit Critical/P0 của TamCamAI được tái hiện trong audit này. Điều đó không có nghĩa không còn lỗ hổng. Các release gate thiếu bằng chứng vẫn có thể được ưu tiên P0 trước rollout.

## SEC-01 — High, P1: parser spreadsheet có advisory trực tiếp trên đường upload

- **Source:** `server/index.js:1208`, `server/index.js:1627`; `server/package.json` dependency `xlsx:^0.18.5`; lockfile và `artifacts/project-audit/2026-12-14/npm-audit-server.json`.
- **Root cause:** `XLSX.read(file.buffer)` xử lý tệp do người dùng chọn; dependency npm có advisory Prototype Pollution và ReDoS, npm báo `fixAvailable:false` cho package này.
- **Impact:** rủi ro CPU/memory availability và parser integrity. Chưa chứng minh khai thác cụ thể, ảnh hưởng user khác hay RCE. Authentication/rate limit không loại bỏ tệp độc hại từ một tài khoản hợp lệ.
- **Evidence:** [SheetJS ReDoS advisory](https://github.com/advisories/GHSA-5pgg-2g8v-p4x9), xác minh14/12/2026; phiên bản npm bị ảnh hưởng, không tự coi nâng minor từ npm là giải pháp. Đây là advisory, không kết quả tấn công web thật.
- **Safe reproduction:** đọc installed/locked version, đối chiếu advisory; nếu sửa ở đợt sau chỉ dùng malicious fixture nhỏ trong process cô lập có giới hạn thời gian/bộ nhớ. Không thử file gây DoS lên Production.
- **Remediation:** triage đường spreadsheet, chọn parser/distribution có bản sửa và provenance; kiểm soát decompression/row/cell limits và thời gian CPU. Không chạy `npm audit fix --force` tự động.
- **Verification:** parser fixtures bình thường vẫn đúng; tệp quá lớn/độc hại bị chặn có hạn; chứng minh advisory không còn áp dụng hoặc có mitigation được review.

## SEC-02 — High, P1: dependency upload và HTTP cần triage trước release

- **Source:** `server/index.js:83`, `server/index.js:2294`, `server/package-lock.json`; root lockfile.
- **Root cause:** npm audit mới trả backend **6 affected packages:1 critical,4 high,1 moderate**; root **38:2 critical,16 high,16 moderate,4 low**. Không cộng thành44 lỗ hổng độc lập vì có overlap, meta-advisory và dev-only paths.
- **Evidence:** `npm-audit-server.json`, `npm-audit-root.json`. Sáu package backend: `multer`, `@xmldom/xmldom`, `body-parser`, `proxy-addr`, `xlsx`, `qs`. Xem raw để phân biệt severity/range chính xác. [Multer advisory](https://github.com/advisories/GHSA-wc9g-mqfw-jrwm) và [proxy-addr advisory](https://github.com/advisories/GHSA-jqcg-44mw-7w3h) đã mở đối chiếu14/12.
- **Impact qualification:** `proxy-addr` bị gắn Critical ở package nhưng app limiter dùng authenticated UID, không dựa IP hoặc X-Forwarded-For. Chưa chứng minh trust-proxy spoofing bypass tại app. `multer` ở đường upload thật nên cần ưu tiên hơn dependency chỉ dùng tooling. Không dùng nhãn Critical package để tuyên bố toàn web bị chiếm quyền.
- **Safe reproduction/remediation:** `npm audit --json --ignore-scripts`; lập dependency reachability/SBOM, xác định version đã cài và bản deploy thực, review update có kiểm thử. Không cài hoặc nâng cấp trong audit.
- **Verification:** advisory triage theo production/dev, path reachable và cấu hình thực; rerun audit cùng parser/auth/regressions. Python package vulnerabilities chưa được scan bằng advisory tool: NOT TESTED. Runtime có FutureWarning `google.generativeai` hết hỗ trợ; đây là technical debt, không bằng chứng rò key.

## SEC-03 — Medium, P1: nút xóa dữ liệu cục bộ bỏ sót dữ liệu namespaced

- **Source:** `src/pages/Settings/Settings.jsx:129`–130 đối chiếu `src/pages/Chat/Chat.jsx:117`–119.
- **Root cause:** Settings xóa `tamcam-chat-conversations` và `tamcam-chat-documents`, trong khi Chat dùng các key có suffix `:${uid}`; feedback có key riêng.
- **Impact:** người dùng tưởng dữ liệu local đã được xóa nhưng bản local vẫn tồn tại trên máy dùng chung. Không chứng minh một tài khoản khác đã đọc được dữ liệu qua UI; key UID và account guards vẫn có.
- **Evidence/reproduction an toàn:** đã chạy `artifacts/project-audit/2026-12-14/purge-reproduction.mjs`: lấy đúng hai key literals từ Settings, xóa trong Map fixture có hai UID tổng hợp; key UID vẫn còn. JSON kết quả `purge-reproduction.json`, không dùng nội dung chat/localStorage thật. Chưa sửa code.
- **Remediation:** danh sách cache theo UID đang đăng nhập; cleanup chính xác conversations/documents/feedback/active selection, không xóa tài khoản khác. Định nghĩa riêng logout và purge, giải thích không xóa cloud.
- **Verification:** fixture hai user + reload; mọi key thuộc scope đã chọn hết, user khác không bị ảnh hưởng, UI không báo thành công nếu chưa purge.

## SEC-04 — High về policy/release, P1: retention vô thời hạn chưa có vận hành quyền riêng tư đầy đủ

- **Source:** `server/utils/groupChatService.js:99`–102; `src/pages/GroupChat/GroupChat.jsx:52`; `firestore.rules:91`–120.
- **Policy hiện hành:** người dùng đã duyệt giữ bản tin đã xóa vô thời hạn ở backend. Audit **không thay chính sách**. New/rejoin active member đọc toàn human chat history; khác group AI history đề xuất trong DEC05.
- **Actual storage/access:** transaction ghi deletion-time content vào `workspaces/{wid}/chatRetention/{mid}`, `retention:"indefinite"`; public message xóa text/ref và hiện tombstone. Rules catch-all deny vault; không có route restore/read/export/moderation, sender và workspace Owner đều bị chặn ở emulator. Service account/Admin SDK có IAM đủ rộng vẫn có thể đọc; danh sách cloud principals/IAM thực tế UNKNOWN.
- **Leakage scope:** không tìm đường index/search/AI-context của vault trong runtime; group AI deny. Service không log content/token. Chưa đọc cloud logs/backups: không thể kết luận bản lưu không xuất hiện ở mọi backup/ops tool. Người đã đọc/chụp tin trước khi xóa không thể bị “thu hồi trí nhớ”.
- **Transparency gap:** dialog nói giữ riêng backend nhưng không nói **vô thời hạn**. Chưa có self-service export/erasure, xử lý yêu cầu xóa dữ liệu, workspace/account deletion retention runbook hoặc backup expiry được xác minh.
- **Remediation:** chủ sản phẩm chốt notice, purpose, access audit và xử lý yêu cầu dữ liệu; review IAM/backup ngoài quyền workspace Owner. Không tự suy diễn nghĩa vụ pháp lý hoặc tự bật TTL.
- **Verification:** notice hiển thị đúng thời hạn được duyệt; chính sách vận hành được duyệt, test erasure/request workflow thích hợp nếu triển khai; sender/Owner vẫn không đọc vault; log/citation/search/provider không nhận retained text.

## SEC-05 — High về release assurance, P0 gate: source/config/Rules chưa có chuỗi phát hành nhóm

- **Source:** `firestore.rules`; snapshot `artifacts/production-phase12-20261207.local/deployed-firestore.rules`; `firebase.json`; `server/routes/workspaces.js:11`; `src/services/workspaceApi.js:2`–3.
- **Evidence:** Render đọc14/12: Production backend SHA `6d0bdb7`, staging `3f41b44`; local HEAD `579627d` với299 status entries. Release source6d0bdb7 không có Workspace/Group Chat routes. Local group code và Rules chưa deploy. Không được promote cả dirty tree.
- **Drift:** snapshot Production cũ chỉ calendarEvents read, không có chatFeedback/memory/group grants; local có calendar CRUD và thêm collections/rules. Backend calendar actions qua Admin không bị client read-only rule chặn tương đương. Snapshot ngày07/12 **không chứng nhận effective Rules14/12**.
- **Risk:** rollout frontend/backend/Rules sai thứ tự có thể gây mất chức năng hoặc quyền sai. Chưa chứng minh cloud đang có cross-user leak. Không được khắc phục bằng wildcard/nới Rules.
- **Remediation/verification:** clean reviewed artifact+manifest, diff group-only Rules, cloud token/IAM/index/security gates và synthetic staging E2E. Flag rollback chỉ tắt API/UI; không tự thu hồi Firestore reads đã được Rules cấp. No deployment trong audit.

## SEC-06 — Medium, P2: rate limiting và dữ liệu scale chỉ được kiểm trong một process

- **Source:** `server/utils/requestLimits.js:2`; `server/routes/workspaces.js:37`; `server/utils/contextBuilder.js:74`; `src/pages/Chat/Chat.jsx:722`; `src/hooks/useUserTasks.js:27`.
- **Root cause:** limiter Map trong RAM theo UID; personal hooks/context load toàn owned dataset; hội thoại nhúng toàn messages vào một document và getDocs toàn conversations trước UI lazy listing.
- **Impact:** instance restart/multiple instances thay đổi enforcement; read cost/latency và document-growth risk. Group window30/120 và query limits tốt hơn nhưng channel sequence dùng chung một transaction hotspot. Không có load/billing evidence để định lượng user capacity.
- **Remediation:** đo trước, thêm query-window/pagination và lifecycle/limits cho personal histories; chỉ dùng shared limiter khi topology cần, không thêm Redis/vector DB chỉ vì roadmap.
- **Verification:** measured bounded reads, huge-history fixture, multi-instance abuse simulation và documented limits. Không gọi UI lazy rendering là DB pagination.

## SEC-07 — Medium, P2: file-size guard chưa thay thế parser resource budget

- **Source:** `server/index.js:83`–87, `server/index.js:157`, `server/index.js:1627`.
- **Root cause:** memory upload10MB chỉ giới hạn tệp nén; JSZip/mammoth/XLSX và PDF parsing chạy cùng Node process, không thấy dedicated worker isolation/CPU/expanded-size budget trong đường này.
- **Impact:** authenticated malformed/compressed input có thể làm tăng CPU/memory; không chạy decompression bomb để audit, chưa chứng minh DoS.
- **Remediation:** explicit supported MIME/magic validation, ZIP expansion/page/row/cell budgets, parser isolation/timeouts khi có căn cứ; không xem CORS là auth.
- **Verification:** bounded synthetic adversarial fixtures, safe failures, không mất dữ liệu hay lộ exception.

## Những control được xác minh trong phạm vi local

Real RSA/token fixtures và83 FastAPI tests; group authz/revision/revoke/archive/claims emulator;33 personal Rules assertions; client direct group writes/foreign source/vault denied; Markdown XSS/safe URL fixtures; no provider key-format match trong37 built JS assets. Các chứng cứ này không chứng nhận toàn bộ XSS/OWASP/WCAG, deployed IAM hoặc bảo mật tuyệt đối. Token revocation/disabled-account immediacy ngoài membership là gap cần policy/test riêng; custom verifier không gọi Admin `checkRevoked` mỗi request.
