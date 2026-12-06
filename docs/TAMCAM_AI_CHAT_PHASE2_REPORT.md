# Phase 2 — Đồng bộ nghiệp vụ và chọn lọc AI context

Ngày: 05/12/2026. Trạng thái: đã triển khai và kiểm tra trong workspace local; chưa deploy Firebase/Render, chưa sửa dữ liệu Production.

## Trạng thái và số liệu công việc

- Tiếp tục dùng `src/utils/taskState.js` cho Dashboard, Task List, Calendar, Analytics và AI Chat. Bảng alias được chuyển sang `ai-service/shared/task-status.json` để adapter Python đọc đúng cùng quy tắc, không có bộ alias riêng cho Chat.
- Giữ nguyên nhãn hiển thị và các giá trị ghi của API hiện có. Context dùng trạng thái chuẩn `todo/in_progress/completed/cancelled`; dữ liệu legacy vẫn được đọc, không migrate database.
- Đã hủy được ưu tiên hơn completed flag cũ. Công việc đã hủy không nằm trong danh sách cần làm; đã hoàn thành không nằm trong quá hạn; không có hạn không bị suy ra là quá hạn.
- Dùng `completedAt` thật cho thống kê theo ngày/khoảng thời gian. Việc hoàn thành legacy thiếu timestamp vẫn được tính tổng, nhưng không gán vào ngày/tuần giả.
- Các câu hỏi đọc nghiệp vụ được trả lời từ snapshot đã đồng bộ bằng selector chung, không nhờ LLM đếm một danh sách đã rút gọn. Khi đang tải hoặc lỗi đồng bộ, Chat báo chưa xác nhận dữ liệu thay vì trả số 0.
- “Tuần này” dùng CN–T7 theo week view hiện có của Calendar; Task List trước đây dùng 7 ngày kể từ hôm nay đã được đồng bộ lại. Việc chưa có ngày được nhắc riêng, không tự gán vào tuần.
- `taskOccursOn`, `dailySchedule` và helper ngày giờ chung xử lý khoảng nhiều ngày, chuyển múi giờ và mốc kết thúc 00:00. Sự kiện liên kết thay thế slot task cũ, không deduplicate chỉ vì trùng tiêu đề.
- Chat dùng hook lịch realtime hiện có. Các màn hình tiếp tục dùng cùng Firestore subscriptions và helper trạng thái; không tạo store công việc riêng cho Chat.

## Sáu câu hỏi đã kiểm thử

Fixture cố định lúc 08:00 ngày 05/12/2026 giờ Việt Nam, có legacy status, cancelled + completed=true, việc trễ, việc chưa có hạn, công việc nhiều ngày, sự kiện cả ngày, UTC và liên kết task-event.

| Câu hỏi | Kết quả mong đợi và đã đạt |
| --- | --- |
| Hôm nay tôi cần làm gì? | 4 mục cần chú ý: 2 công việc và 2 sự kiện, không có việc đã hủy/đã hoàn thành |
| Tôi có công việc nào quá hạn không? | 1 việc đang thực hiện quá hạn; không lấy việc đã xong hoặc không có hạn |
| Ngày mai tôi có lịch gì? | 5 mục: gồm sự kiện nhiều ngày và sự kiện UTC chuyển sang ngày mai; không lấy sự kiện kết thúc đúng 00:00, không lặp task đã liên kết |
| Tuần này tôi còn bao nhiêu công việc? | 3 công việc có ngày/hạn trong tuần CN–T7; công việc chưa có ngày được nhắc riêng |
| Tôi đã hoàn thành bao nhiêu công việc? | Tổng 2; nếu hỏi hôm nay thì 1 theo completedAt, không suy từ deadline |
| Công việc nào cần ưu tiên trước? | Việc trễ trước, sau đó mức ưu tiên và hạn; JavaScript/Python có cùng thứ tự trong fixture |

Phân biệt số công việc với số mục lịch: KPI công việc không cộng sự kiện riêng; câu hỏi về lịch lấy schedule và có thể gồm sự kiện của công việc đã hoàn thành giống Calendar. Câu hỏi “cần làm” chỉ lấy mục đang chờ.

## Chọn lọc context và quyền riêng tư

Luồng tổng quát: xác thực → dữ liệu theo UID → tính số liệu trên tập đầy đủ → chọn task/event liên quan → RAG cho câu hỏi tài liệu → chọn history liên quan/gần nhất → kiểm tra giới hạn ở browser và FastAPI → LLM.

Giới hạn context mặc định:

| Dữ liệu | Giới hạn |
| --- | --- |
| Công việc | 12, có deadline, giờ, trạng thái chuẩn, ưu tiên và tối đa 8 checklist items; đọc được checklist legacy/suggestedSteps |
| Sự kiện | 12, trong ngày/tuần được hỏi hoặc cửa sổ gần hạn; chỉ trường lịch cần thiết |
| Tài liệu | 3 metadata; không gửi raw text toàn file |
| Evidence | 6 đoạn, mỗi đoạn tối đa 1.000 ký tự |
| History | 6 tin; chọn tin liên quan trong lịch sử local và 2 tin gần nhất, mỗi tin 500 ký tự |
| Memory | Tối đa 6 gửi LLM; chỉ user_explicit/user_confirmed, không opt-out; giá trị structured được allowlist |
| Tổng context dữ liệu | Tối đa 18.000 byte UTF‑8 ở browser và FastAPI; đây là cận bảo thủ cho token dữ liệu, không phải tổng token bao gồm static prompt/message/output |

- Node context builder đọc theo UID đã xác thực; số liệu tổng không được tính lại từ 12 task chọn lọc. Test 200 task và test 50 completed qua Node xác nhận điều này.
- FastAPI loại trường ngoài allowlist, task/document khác UID, raw profile, conversationSummary thô và feedback text trước khi routing/generation. Tổng hợp từ request đầy đủ trước khi cắt context đối với direct caller chưa có summary.
- Không gửi email/profile thô, toàn bộ documents hay toàn bộ chat history trong mỗi request. Câu hỏi không liên quan không tự kéo danh sách tài liệu hoặc task vào context.
- Memory suy đoán hoặc imported_profile không được tự dùng như tùy chọn đã cho phép; `allowAiMemory=false` và `allowAiContext=false` được tôn trọng. Chỉ giữ giá trị lịch học/làm được cho phép như days/startTime/endTime/preferredTime, không gửi toàn bộ object profile.
- Cache conversation/document/feedback được scope UID. Cache key cũ không scope được giữ trên máy nhưng không tự nhập vào tài khoản mới. Kết quả fetch muộn bị bỏ qua sau khi đổi UID.
- LLM prompt đã có calendar context chọn lọc, aggregate task metrics và checklist. Orchestrator dùng calendar context thật đã truy xuất làm ràng buộc xung đột cho bản nháp; không tuyên bố đã lưu lịch.

## Kiểm thử và giới hạn xác minh

Đã qua:

- `npm run test:ai-chat-business`: sáu câu hỏi, legacy/cancelled/overdue, completedAt, timezone/DST/nhiều ngày/00:00, dedup, giới hạn 18 KB và chống lẫn dữ liệu; parity 30 trạng thái JS/Python và parity thứ tự ưu tiên.
- `npm run test:memory-service`: quyền sở hữu, summary trước cap, loại email, memory opt-out.
- `npm run test:dashboard-sync`: trạng thái/thời điểm hoàn thành, schedule và lan truyền cập nhật qua component Dashboard, Task List, Task Detail, Calendar, Analytics bằng fixture/subscription test.
- `npm run test:calendar-ui`, `npm run test:chat-refactor`.
- `npm run test:ai-server-actions`: 14/14; không ghi Firestore Production.
- Python các nhóm `test_phase2_context`, `test_task_date_query`, `test_user_clock`, `test_calendar_draft`: 12 tests pass.
- ESLint các file JS/JSX đã sửa và Vite build.

Toàn bộ Python suite chưa được xác nhận xanh: Python hệ thống thiếu dependency httpx2 của TestClient; chạy lại bằng `.venv` đi vào nhóm Firebase auth nhưng không hoàn tất tại bài expiry/audience/issuer/signature, đã dừng tiến trình. Không kết luận nguyên nhân treo hoặc đánh dấu auth suite pass. Các bài Phase 2/date/calendar ở trên chạy riêng đều qua; dependency auth không được sửa trong đợt này.

Đây là kiểm thử mã/fixture cô lập, chưa phải xác nhận trên dữ liệu tài khoản thật hoặc provider thật sau deploy. Không sử dụng kết quả này để đánh dấu luồng upload → hỏi đáp → duyệt → tạo lịch với embedding thật hoàn tất. Việc gọi provider, model fallback và cơ chế review fallback khác nằm ngoài thay đổi Phase 2 này.

## File chính

- `src/utils/taskState.js`, `dateTime.js`, `dailySchedule.js`, `productivityContext.js`.
- `src/pages/Chat/Chat.jsx`, `src/services/memoryApi.js`.
- `server/utils/contextBuilder.js`, `server/index.js`.
- `ai-service/shared/task-status.json`, `ai/task_state.py`, `ai/request_context.py`, `ai/calendar_context.py`, `app.py` và các planner/context adapter liên quan.
- `src/pages/Dashboard/Dashboard.jsx`, `src/pages/Task/Task.jsx`, `src/components/dashboard/AISuggestionCard.jsx` chỉ thay logic dữ liệu, không thiết kế lại giao diện.
