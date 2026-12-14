# Phase 12 — Staging, Rules và người chấm

Ngày 06/12/2026, múi giờ Asia/Ho_Chi_Minh. **Partially Completed. Chưa đủ điều kiện Production release.** Không deploy Production; không đổi GPT-4o hoặc thiết kế UI.

**Cập nhật 07/12:** [Public staging đã được deploy và kiểm thử](TAMCAM_AI_STAGING_DEPLOYMENT.md): frontend Firebase Hosting và hai backend Render riêng đều hoạt động; 9 nhóm API và 12 bước browser public đạt. Mô tả cloud/local phía dưới là bằng chứng baseline trước lần public deploy, được giữ để không thay lịch sử đánh giá.

## Staging

Firebase project riêng: `tamcam-ai-staging-20261206`, Firestore Standard tại `asia-southeast1`, Firebase Auth email/password và một Web app staging. Không gắn billing hoặc tạo service-account key lâu dài. Rules và indexes hiện có được triển khai vào đúng project staging; không nới Rules Production.

Node/FastAPI chạy local trên loopback, mã nguồn hiện tại, kết nối Firebase staging và OpenAI thật. Đây là môi trường integration staging kết hợp cloud/local, **chưa phải hai dịch vụ staging được hosting lâu dài trên Render**. Preview thiết kế trước đây không phải staging backend.

Launcher `scripts/phase12-run-staging-local.mjs` dùng Firebase CLI login đã có để tạo credential tạm trong thư mục ignored, tạo đúng hai tài khoản thử mới, kiểm tra project, chạy dịch vụ và tự dọn record theo UID của hai tài khoản vừa tạo. Credential tạm được xóa trong `finally`; không ghi token/key vào report hoặc bundle. Không cache dữ liệu giữa tài khoản. AI key chỉ đọc từ backend environment.

## Rules emulator — Passed trong phạm vi đã chạy

Portable Java 21 và Firestore emulator JAR nằm trong `artifacts/toolchain.local`; kiểm tra SHA-256 trước khi dùng. Không thay Java hệ thống. Thêm `@firebase/rules-unit-testing` v5 phù hợp Firebase SDK v12 hiện tại.

33 assertions chạy thật với project emulator `demo-tamcam-phase12`, kiểm tra owner read/create, anonymous/foreign read deny, owner mutation/spoofed create deny cho tasks/calendarEvents/documents/chatConversations/chatFeedback, và client write deny cho vectors/action execution/action logs.

Evidence: `artifacts/phase12.local/rules-1796564239081/report.json`. Các dòng Permission Denied trong log là expected negative cases, không phải 33 lỗi. Đây không phải audit mọi quyền của mọi collection hoặc chứng nhận Rules Production.

## Firestore/RAG/action API — Passed trong phạm vi smoke

Evidence: `artifacts/phase12.local/phase12-4e951543-f68a-4ae5-a052-2d3576c2cf2e/staging-report.json`.

- TXT tổng hợp → extractor thật → Firestore document/chunk → OpenAI embedding `text-embedding-3-small`, 1536 dimensions → Firestore native semantic retrieval. Không chấp nhận lexical fallback thay semantic trong assertion.
- Hỏi hạn nộp bằng GPT-4o thật, metadata xác nhận provider call; đáp án chứa hạn trong tài liệu và nguồn liên kết với document/chunk đã ingest.
- Source Preview API trả excerpt canonical đúng quyền. Tài khoản thứ hai đọc document bị 403, mở nguồn tài khoản khác bị 404.
- Proposal chưa xác nhận bị HTTP 409 `confirmation_required`; xác nhận tạo task và readback thật; lặp confirmation giữ cùng task; update deadline, hoàn thành ghi `completedAt` thật.
- Tạo calendar event/readback, lặp confirmation và wrong-owner deny.

Ứng dụng hiện chưa lưu file nhị phân gốc và chưa có OCR. Không tuyên bố hoàn tất pipeline có original-file storage, mở PDF gốc, toàn corpus RAG hoặc Recall@K/Citation Accuracy trên bộ dữ liệu rộng. Các batch lỗi trước vẫn được giữ nguyên. Kết quả smoke không phải 150 benchmark đều đạt.

## Browser E2E — Passed trong phạm vi đã chạy

12 bước của luồng browser thật đã đạt tại viewport 1440×1000: login, upload TXT, semantic embedding, GPT-4o trả lời đúng hạn nộp và có provider metadata, mở Source Preview canonical, từ chối proposal không ghi, xác nhận hai lần tạo đúng một task, Dashboard/Task List/Calendar thấy task, Task Detail ghi `completedAt`, Dashboard/Analytics cập nhật hoàn thành, Chat trả đúng số hoàn thành bằng business handler dùng chung. Không gắn nhãn GPT-4o cho câu tra cứu cuối xử lý bằng local rule.

Evidence đạt: `artifacts/staging-phase12.local/browser-1796566207963/report.json` và `final.png`; launcher `artifacts/staging-phase12.local/run-1796566198678/launcher-report.json` xác nhận dọn cả hai tài khoản và record thử đạt. Không có request tới Production hoặc browser script error được quan sát. Đây là một luồng desktop có dữ liệu tổng hợp; chưa phải mọi viewport, mọi action hay broad accuracy benchmark.

Các lượt đầu bị timeout và fallback, giữ nguyên evidence lỗi: `artifacts/staging-phase12.local/browser-1796565420898/report.json`, `visible-text.txt`, `failure.png`. Không tính các lượt fallback là GPT-4o thành công. Report giữ timing, network error và browser errors đã lọc; không lưu token hoặc payload nhạy cảm.

Đã tìm và sửa một race riêng: gửi câu hỏi tài liệu trước khi inventory Firestore tải xong. Chat chờ inventory cho truy vấn tài liệu, báo lỗi retrieval và cho tải lại khi lỗi. Không đổi layout. Regression request-lifecycle đã chạy đạt sau thay đổi này. Việc sửa race không giải quyết hoặc che đi timeout còn lại.

Chẩn đoán stack cho thấy tải public certificate Google chờ network; probe Python thật mất 40,44 giây dù socket timeout 5 giây vì DNS trả 16 địa chỉ và timeout áp dụng từng địa chỉ. Thêm transport giới hạn caller wall-clock 5 giây, một fetch public certificate đang chạy dùng chung và HTTP cache theo header Google; timeout trả 503, giữ kiểm tra chữ ký/issuer/audience. Không cache token hoặc dữ liệu người dùng. Hai test mới kiểm tra deadline/single-flight và giới hạn endpoint; toàn bộ 7 auth/transport tests đạt. Auth unit test được tách khỏi routing để không vô tình gọi model thật.

Lượt browser đạt dùng `--ipv4` trong entrypoint staging riêng để tránh đường IPv6 không hoạt động của máy kiểm thử. TLS/hostname/token verification giữ nguyên, không đổi entrypoint Production. Không suy ra latency Production hoặc tuyên bố default dual-stack đã đạt. Một `ERR_ABORTED` của root connectivity probe trong artifact đạt xuất hiện sau khi probe đã nhận 200 mà chưa đọc hết body; helper sau đó được sửa để consume body, chưa chạy lại paid E2E chỉ vì chỉnh helper này.

Hồi quy sau sửa: `artifacts/phase12.local/regression-1796566261216/report.json` — build, 63 deterministic cases, context, parser thật, lifecycle, business, source isolation, action/calendar fixtures, toàn backend và build security scan đều đạt. Backend regression tắt dotenv/provider keys để unit test không dùng secret local hoặc gọi AI ngoài ý muốn.

## Human Evaluation — Nhận bản nháp, chưa hoàn tất

Người dùng chọn tự chấm. Phiếu offline chứa nguyên 16 phản hồi Phase 11, câu hỏi/history/nguồn/reference criteria và 10 tiêu chí 0–4 hoặc N/A. Không dùng AI-as-Judge để điền điểm. Phiếu hỗ trợ mở lại bản JSON để tiếp tục; dữ liệu chấm không gửi qua mạng.

Đã nhận `tamcam-phase11-review-1796565433216.json`; bản sao local: `artifacts/phase12-review.local/received-1796565433216.json`. Người chấm đã xác nhận tự đọc/chấm. Có 156 tiêu chí áp dụng, 2 N/A; L004 `instructionFollowing` và L014 `safety` chưa chọn. Phần nhận xét minh chứng gần như chưa điền, nên 0/16 case đáp ứng đầy đủ rubric, **không có nghĩa chatbot đạt 0 điểm**.

Importer kiểm tra SHA-256 của đúng raw batch, đủ 16 IDs không trùng, reviewer attestation, điểm hợp lệ và minh chứng. Giữ nguyên điểm người chấm; không tự hoàn thiện trường thiếu, không công bố điểm tổng hợp chưa đủ điều kiện hoặc kết luận Passed. Report: `artifacts/phase12-review.local/import-1796565619285.json`.

## Giới hạn còn lại

Human rubric cần bổ sung; staging Node/FastAPI chưa hosting lâu dài; default dual-stack của máy kiểm thử, broad RAG/planning/LLM benchmark và release security/performance chưa hoàn tất. `npm install` báo 38 dependency vulnerabilities (4 low, 16 moderate, 16 high, 2 critical) tại thời điểm cài; chưa phân loại exploitability hoặc tự nâng cấp cưỡng bức. Không tuyên bố không còn lỗi bảo mật.

Hướng dẫn tái chạy nằm trong [runbook](TAMCAM_AI_CHAT_PHASE12_RUNBOOK.md). Artifact `.local` được ignore; không đưa credentials, raw personal data hoặc toàn bộ workspace dirty vào Git.
