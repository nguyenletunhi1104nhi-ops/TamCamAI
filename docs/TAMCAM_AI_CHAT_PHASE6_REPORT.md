# Phase 6 — AI Action và hỗ trợ công việc

Ngày: 06/12/2026. Thực hiện trên mã nguồn local; chưa deploy hoặc kiểm thử lại production.

## 8.1. Phân loại khả năng dựa trên mã nguồn

| Khả năng | Cơ chế đã có | Điều kiện và giới hạn |
| --- | --- | --- |
| Hỏi đáp thông thường | FastAPI routing → rule hoặc provider; metadata Phase 3 ghi nhận nguồn thực tế. | Cấu hình GPT-4o không chứng minh mọi câu trả lời gọi GPT-4o. Provider có thể lỗi hoặc dùng fallback. |
| Tra cứu công việc | Selector nghiệp vụ dùng snapshot Firestore và quy tắc trạng thái dùng chung. | Dữ liệu cache/lỗi đồng bộ không được coi là kết quả toàn tài khoản đã xác nhận. |
| Tra cứu lịch | Tổng hợp task và calendarEvents; chọn ngày theo múi giờ, hỗ trợ cả ngày/nhiều ngày. | Không phải đồng bộ Google Calendar hay lịch iOS bên ngoài. |
| Công việc quá hạn | Bộ lọc active/overdue dùng chung, loại việc hủy/hoàn thành. | Không có deadline thì không tự xem là quá hạn. |
| Ưu tiên | Xếp hạng theo dữ liệu hạn, trạng thái và priority; có nhánh AI phân tích. | Quy tắc local được ghi nguồn local/database, không quảng cáo là phân tích GPT-4o. |
| Kế hoạch học tập | Các planner trong FastAPI và nhánh local/parser tạo lịch nháp. | Chưa coi là bộ tối ưu lịch đầy đủ; dữ liệu thiếu cần chỉnh/nhập bổ sung. |
| Phân tích tài liệu | Extraction, RAG, nguồn đã kiểm chứng của Phase 5. | Chưa có OCR/file gốc để mở lại. Semantic embedding production vẫn cần luồng dịch vụ thật. |
| Đề xuất tạo công việc | Local parser hoặc AI → draft → Action Proposal Card → xác nhận → Node runtime. | JSON AI không phải bằng chứng đã ghi database. |
| Đề xuất sự kiện lịch | Calendar draft/plan/structured action → schema → xác nhận → calendarEvents. | Không quảng cáo nhắc sự kiện qua push hoặc đồng bộ lịch bên ngoài. |
| Đề xuất cập nhật công việc | Mutation proposal, gồm trạng thái/checklist/nhắc nhở/thời gian → duyệt và xác nhận. | Không tự sửa ngay từ nhánh local. Xóa luôn có bước xác nhận riêng. |

Không thêm danh mục quảng cáo khả năng chưa triển khai. UI chỉ tạo thẻ cho sáu action được backend hỗ trợ: create/update/delete Task và CalendarEvent. Các action lạ không được thực thi.

## 8.2. Action Proposal Card

- Dùng thẻ nền trắng/viền nhẹ, tiêu đề loại hành động bằng tiếng Việt; xem được tên, mô tả, hạn hoặc khung giờ, ưu tiên, checklist và nguồn liên quan. Nhắc nhở chỉ hiển thị theo dữ liệu/phạm vi hiện có.
- Có **Xác nhận**, **Chỉnh sửa**, **Từ chối**. Từ chối chỉ dừng đề xuất, không đổi trạng thái hay xóa công việc.
- Chỉnh sửa công việc mới dùng lại trình duyệt task draft; sự kiện dùng CalendarReviewModal; cập nhật/xóa dùng MutationReviewModal. Modal cập nhật cho sửa các trường của đề xuất, thay vì tạo một form công việc trùng lặp.
- Xóa phải qua modal xác nhận riêng; bấm thẻ không xóa ngay.
- Các nhánh local `saveTaskUpdates` trước đây cập nhật trực tiếp nay trả về mutation proposal, chưa ghi DB và chưa cập nhật lạc quan.
- Nguồn tin nhắn được giữ ổn định. Thẻ từ legacy suggestedTasks/calendarDrafts/calendarPlan/mutationProposal vẫn đọc được; các bản nháp trùng nhau trong cùng phản hồi được gộp.

```mermaid
flowchart LR
  A[Yêu cầu người dùng] --> B[Routing / AI / local handler]
  B --> C[Đề xuất có cấu trúc và schema]
  C --> D[Thẻ đề xuất]
  D --> E[Chỉnh sửa và xác nhận]
  D --> X[Từ chối - không gửi ghi dữ liệu]
  E --> F[Node: xác thực UID và confirmation]
  F --> G[Schema / owner / idempotency / thời gian]
  G --> H[Firestore update]
  H --> I[Đọc lại và xác minh]
  I --> J[Kết quả đúng conversation và nguồn đề xuất]
  H --> K[Snapshot dùng chung cho các màn hình]
```

## 8.3. Structured output và kiểm tra dữ liệu

`src/services/aiActionSchema.js` là contract dùng chung cho frontend và Node. Tận dụng validator task/calendar đang có; Node chưa có thư viện schema tổng quát trong dependencies nên không thêm một thư viện mới chỉ để bọc lại các validator này.

Đề xuất giữ `actionId`, `actionType`, `payload`, `targetId`, `requiresConfirmation`, `executionStatus`, `validationErrors`, `sourceMessageId`, `sources` và kết quả xác minh. Không đổi API route hay field nghiệp vụ trong DB để phục vụ nhãn UI.

- Kiểm tra object/array/scalar, loại hành động, độ dài chuỗi/checklist, boolean, ngày/giờ, múi giờ, mã tài nguyên và quan hệ thời gian.
- Field dùng để ghi phải qua allowlist. UID, nguồn hệ thống, createdAt và các trường quản trị không lấy từ lời khẳng định của AI.
- Backend luôn kiểm tra UID từ token, ownership của tài nguyên và task liên kết với sự kiện. Không dựa vào việc frontend đã kiểm tra.
- Update/delete kiểm tra owner lại trong transaction ngay khi ghi, tránh khoảng trống giữa lúc đọc và lúc sửa.
- Việc hoàn thành vẫn dùng lifecycle chung: ghi completedAt khi chuyển trạng thái thực tế, không lấy deadline làm ngày hoàn thành hay bịa thời điểm cho legacy.
- Readback so sánh cả cấu trúc lồng nhau; create kiểm tra các trường task/event đã lưu, không chỉ dựa vào câu trả lời AI.
- Kết quả không thuộc UID hiện tại không được trả ra trong savedTask/savedEvent. ID snapshot giữ quyền ưu tiên so với field id do dữ liệu cũ tự khai.

## 8.4. Chống ghi trùng và đồng bộ

- Mỗi proposal có operation ID ổn định dựa trên source message và vị trí đề xuất. Khóa đồng bộ phía client chặn double click trước khi React render.
- Retry/kiểm tra lại dùng cùng operation ID. Chỉnh sửa trước lần thực hiện đầu tiên vẫn thuộc cùng proposal.
- Node claim execution trong Firestore transaction; ID ledger mới dùng SHA-256 của UID + idempotency key, vẫn kiểm tra record legacy. Fingerprint nội dung dùng SHA-256 của action type + arguments.
- Cùng khóa nhưng payload khác sau một lần có khả năng ghi trả idempotency_conflict; không trả thành công cho nội dung khác và không ghi thêm.
- Những lỗi được xác định xảy ra trước ghi (validation/forbidden/calendar conflict) có thể claim lại an toàn trong transaction. Lỗi không xác định/verification failure không được tự thực thi lại.
- Replay thành công kiểm tra lại tài nguyên hiện tại. Nếu đã đổi hoặc mất quyền, không dùng verified=true cũ để tuyên bố thành công.
- HTTP timeout/network/5xx chưa có bằng chứng xác minh giữ trạng thái chưa xác định. Nếu backend thực sự ghi thành công nhưng lỗi audit, client vẫn giữ kết quả verified cùng cảnh báo audit; không biến nó thành yêu cầu tạo mới.
- Reload giữa một thao tác không để spinner khóa vô hạn: thẻ chuyển sang khả năng kiểm tra lại cùng hành động nếu không còn request đang chạy trong client.
- Kết quả được cập nhật vào đúng proposal/conversation, kể cả khi người dùng đã đổi conversation. Đổi tài khoản hoặc xóa lịch sử làm vô hiệu kết quả UI cũ, không lẫn phản hồi sang tài khoản khác.
- Thành công đã xác minh yêu cầu hook làm mới dữ liệu. Dashboard, Task List, Calendar và Analytics dùng các subscription Firestore chung; không tự cộng thống kê bằng kết quả AI.
- Kiểm tra xung đột lịch dùng interval theo timezone, gồm cả ngày/nhiều ngày và loại sự kiện hủy. Truy vấn chỉ lọc startDate không còn làm mất sự kiện kéo dài hoặc lệch ngày theo timezone.

## Kiểm thử đã chạy

- `test:ai-proposals`: shared schema, đề xuất legacy, nguồn/sourceMessageId, lọc action lạ, concurrency, xác nhận, allowlist, ownership, task liên kết, payload mismatch, readback sau replay, timezone/multi-day và executor HTTP thực tế với transport giả lập.
- `test:chat-requests`: component Chat/ChatMessages/ActionProposalCard thực tế; AI draft không tự ghi, double confirm chỉ gọi một lần, từ chối không gọi ghi, chỉnh sửa dùng modal cũ, xóa cần xác nhận riêng, calendar plan dùng một execution khi xác nhận lặp, kết quả không lẫn conversation. Kiểm thử schema còn xác nhận cùng sự kiện trong calendarDrafts/calendarPlan được gộp thành một thẻ.
- `test:ai-proposals-ui`: Chrome headless với CSS/component thật, dữ liệu giả lập, tại 320/390/768/1440px; không tràn ngang, checklist/nguồn, bàn phím, trạng thái disable và phục hồi trạng thái đang chờ sau reload. Ảnh tại `artifacts/phase6-action-proposals.local/` đã xem lại.
- Hồi quy `ai-server-actions` (14 test), `ai-calendar-actions`, `ai-actions` (12 test), `ai-action-review` (8 test), `calendar-agent`, `calendar-ui`, `dashboard-sync`, `ai-chat-business`, `ai-chat-provenance`, `api-reliability` và `chat-refactor` đạt.
- ESLint chỉ tập file thay đổi và build production được kiểm tra riêng; không tuyên bố lint toàn bộ các artifacts đã sinh.

Các kiểm thử này dùng transport/Firestore được kiểm soát. Chưa chạy luồng production thật OpenAI → xác nhận → Firestore → đọc lại trên nhiều thiết bị. Chưa deploy Render/Firebase Hosting.

## Giới hạn thực tế

Ledger idempotency ngăn thực thi lặp nhưng không tự chứng minh kết quả của tiến trình server bị ngắt giữa lúc ghi và cập nhật ledger. Trường hợp đó giữ kết quả chưa xác định, không tự retry ghi; cần đối chiếu dữ liệu/ledger trước khi xử lý tiếp. Kiểm tra xung đột thời gian không phải khóa toàn bộ lịch cho mọi hành động khác nhau; mục tiêu chống lặp ở đây là cùng proposal/operation ID.

FCM/job server cho nhắc khi đóng app, OCR, file gốc và đồng bộ lịch ngoài ứng dụng chưa được triển khai trong phase này. Không bổ sung các module đó hoặc hiển thị chúng như khả năng đã hoàn tất.
