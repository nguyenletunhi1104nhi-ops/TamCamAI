# Phát hành chuỗi thay đổi AI Chat — 06/12/2026

Đã deploy các phần AI Chat đã thực hiện trong chuỗi phase mà người dùng yêu cầu, kèm đồng bộ nghiệp vụ xuyên màn hình. Giữ bảng màu hồng Production; không phát hành đợt đổi toàn bộ giao diện sang nền xám/trung tính.

## Phiên bản public

- Website: https://tamcam---ai.web.app
- Frontend và Node: `e5522a730eaca60b32c75b07c376d2d36e676af1`.
- FastAPI: `d3584665532cedda4c769651ef209a9e47e94bf1` tại lần kiểm tra. `git diff` xác nhận **không có khác biệt trong ai-service hoặc server** giữa hai commit; commit sau bổ sung frontend, không phải một bản AI backend khác còn thiếu.
- Nhánh Render theo dõi: `codex/release-20261203`. Push fast-forward; không ghi đè main.
- Checkout phát hành riêng: `C:/Users/ADMIN/.codex/worktrees/deploy-ai-20261206/TamCamAI`, đã liên kết với chat.

## Nội dung đã đưa lên

Routing hybrid và context giới hạn, quy tắc trạng thái dùng chung, provenance/metadata nguồn thực, request lifecycle/cancel/retry, source preview và bảo vệ evidence, schema/action proposal/xác nhận/idempotency, Markdown/Composer/quản lý hội thoại, đo token/latency/DB/context, rate limit và xác thực chặt hơn. Các báo cáo audit và bộ kiểm thử có trong commit phát hành. Không suy diễn các module chưa được làm thành tính năng đã hoàn thiện.

Phần đồng bộ được bổ sung đầy đủ vào Tổng quan, Danh sách công việc, Task Detail, Edit Task, Calendar và Analytics: cập nhật qua cùng subscription, hoàn thành lưu timestamp thật, chart không lấy deadline làm ngày hoàn thành, lịch hôm nay gộp event/task và chống trùng, task card mở Task Detail sẵn có. Dữ liệu legacy không bị gán ngày hoàn thành giả.

Giữ stylesheet nền hồng, Header, Sidebar và bố cục chính Production. Với các phần nghiệp vụ được ghép vào render cũ, kiểm thử tập trung vào chức năng; các assertion của đợt chuyển Design System/breakpoint mới không được dùng để tuyên bố đã phát hành một giao diện khác.

## Kiểm chứng

- Firebase Hosting release thành công; HTML và các asset public khớp build phát hành. Header entry HTML vẫn `no-cache, max-age=0, must-revalidate`.
- Hai backend trả HTTP 200. FastAPI cấu hình OpenAI/GPT‑4o. Một request production bằng tài khoản thử riêng thực sự gọi `gpt-4o-2024-08-06`, báo 204 input token, 104 output token và latency backend 1508ms. Đây là một lần đo, không phải SLA.
- Authenticated health, kiểm tra context và metadata đọc DB, từ chối thiếu token, giả mạo UID và nguồn không tồn tại đều đạt. Tài khoản thử được xóa sau test; không sửa task/lịch/tài liệu người dùng.
- 63 test deterministic, 55 test backend, request/proposal/security suites và browser chat đã đạt trên checkout phát hành. Sau ghép phần đồng bộ, functional Dashboard/Task Detail/Analytics/Calendar mutation suite và Calendar UI suite đạt; build/lint/secret-format scan đạt.
- Browser public đã mở trang chào, Tổng quan, Danh sách công việc, Task Detail và AI Chat. Trạng thái hiển thị nhất quán; không bấm sửa/hoàn thành/xóa dữ liệu thật. Body background đo được `rgb(255, 246, 250)`; chat có quản lý hội thoại và không tràn ngang ở viewport kiểm tra.

Evidence local: `artifacts/deploy-ai-20261206.local/api-result.json`, `hosting-result.json`, `backend-versions.json`, `final-result.json`. Artifacts và credential không được đưa lên GitHub.

## Giới hạn còn giữ nguyên

### Bản sửa bố cục Lịch sau phát hành

Commit `f2f6e7d` bổ sung CSS cho cấu trúc Calendar mới bị thiếu khi ghép release: chia cột theo chiều rộng vùng nội dung, giữ lưới giờ cuộn trong vùng còn lại, thu gọn thông tin phụ thành panel khi thiếu chỗ. Bỏ chiều rộng 280px còn sót của RightSidebar để thẻ không bị cắt. Giữ nguyên nền hồng.

Kiểm thử trình duyệt thực trên dữ liệu rỗng giả lập đạt tại 320, 375, 390, 430, 768, 1024, 1280, 1440, 1530 và 1920px; xác nhận cột phải thẳng hàng, không tràn ngang, không cuộn trang ngoài và panel mở được. Calendar interaction suite và build đạt. Firebase Hosting deploy thành công; HTML public dùng `index-Di6dZQNP.js`, CSS `Calendar-DVmPQPZ2.css` khớp chính xác bản đã kiểm thử. Đây là kiểm chứng hình học bằng fixture và asset production, không thay cho E2E dữ liệu người dùng thật.

Không deploy Firestore Rules/indexes, không thay API key/model/plan Render. Firestore Rules emulator chưa chạy do Java 8; không tuyên bố mọi ca Production E2E hoặc độ chính xác LLM đã được chứng nhận. Số liệu LLM fixture và rubric vẫn được phân biệt với kiểm thử tích hợp thật trong các báo cáo Phase 9–11.
