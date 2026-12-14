# Ghi lịch từ hội thoại — 07/12/2026

Đã sửa và triển khai commit `6d0bdb748630b58d22033e16dac4118192ad3837` từ nhánh `codex/fix-calendar-notes-20261207` qua staging rồi lên `https://tamcam---ai.web.app`. Giữ nguyên giao diện hồng, GPT-4o, Rules và environment Production.

## Nguyên nhân và thay đổi

- Câu khai báo lịch có thể bị nhánh frontend cũ biến thành task với tên gồm cả “bạn note lại cho tôi”, ngày/giờ/thời lượng mặc định; câu tiếp theo lại vào nhánh hội thoại chung. Dùng tín hiệu chia sẻ giữa JS/Python để chuyển các khai báo lịch rõ ngày/giờ sang handler đề xuất lịch, không qua bộ tạo task cũ hoặc truy vấn “lịch gì”.
- Đọc ngày tương đối theo múi giờ người dùng: “mai 9h sáng” → 09:00 ngày mai; “chiều nay 5h” → 17:00 hôm nay. Không lấy ngày UTC của server, không tự gán 90 phút hoặc nhắc trước 30 phút.
- Tách tiêu đề khỏi yêu cầu thao tác: “Thi”, “Kiểm tra”. Khi thiếu giờ kết thúc/thời lượng thì hỏi lại, không ghi database. Câu trả lời “1 tiếng” hoặc “đến 6h” chỉ nối với câu hỏi lịch gần nhất; ngày đã làm rõ được giữ qua thời điểm nửa đêm.
- Trả một `calendarDrafts` chờ xác nhận, không đồng thời tạo task trùng. Dùng Card và backend validation/idempotency hiện có. Nhắc nhở/xung đột chưa xác minh được nói rõ; không giả định đã kiểm tra hoặc đã ghi thành công.
- Trích xuất lịch literal chạy bằng local rule và hiển thị metadata đúng nguồn; không gắn nhãn GPT-4o cho lượt không gọi model. Các yêu cầu suy luận khác tiếp tục dùng router/model cũ.
- Sửa race khi tải lịch sử hội thoại: nội dung người dùng vừa gõ không bị `restore()` xóa. Không thay đổi CSS/bố cục hoặc refactor Chat.

## Kiểm thử

- 8 unit tests mới, gồm hai câu trong ảnh, duration/end follow-up, ranh giới UTC/giờ Việt Nam, qua nửa đêm, giờ không hợp lệ/mơ hồ, không dấu, câu hỏi/điều kiện/phủ định/trích dẫn không cấp quyền ghi, và handler thật đi qua action guard.
- Full backend regression: 82 tests đạt với provider keys bị tắt trong môi trường unit. Một lượt test chạy từ shell đã phải dừng vì chờ; lượt xác minh cuối truyền rõ empty provider keys, không lấy kết quả lượt dừng làm bằng chứng đạt.
- Browser/server routing parity, response normalization và schema: một đề xuất calendar hợp lệ, không task trùng. Actual Chat VM tests kiểm tra bypass bộ tạo task cũ, không tự thực hiện action và giữ câu đang nhập khi history tải chậm. Hồi quy build, 63 deterministic cases, context, parser, business, source guards và action/calendar suites đạt ở `artifacts/phase12.local/regression-1796634907190/report.json`; test thêm composer và unit thứ 82 chạy sau đó riêng.
- Public staging: 7 bước đạt ở `artifacts/staging-deploy.local/calendar-note-1796640487898/report.json`, cleanup `verify-1796640484111/report.json`. Tạo đúng một event “Thi” ngày mai 09:00–10:00 khi double confirm, không tạo task; từ chối event “Kiểm tra” hôm nay 17:00–18:00 không ghi thêm; Calendar hiển thị và business query đọc lại đúng event.

Lượt staging trước giữ nguyên failure artifact vì composer bị xóa nội dung khi history restore. Firebase Hosting cũng có một lượt finalize lỗi kết nối, được retry có giới hạn trước khi xác minh bản mới. Không sửa expected output hoặc giả lập phản hồi để bỏ qua các lỗi này.

## Rollout và giới hạn

Production Node deploy `dep-dcb8uo8ae00c73esblog`, FastAPI deploy `dep-dcb8uo0ae00c73esbl10` đều Live đúng commit. Hosting publish thành công; HTML public đã đối chiếu khớp bundle mới. Bundle không chứa key backend hoặc URL staging. Rollback và log nằm trong `artifacts/calendar-note-production-20261207.local/`, được ignore khỏi Git.

Production smoke sử dụng tài khoản thử riêng và không xác nhận ghi task/event/document; kết quả cuối được lưu trong thư mục smoke của `artifacts/production-phase12-20261207.local/`. Không sửa dữ liệu của tài khoản người dùng thật, không tự đổi các công việc/lịch đã tạo sai trước bản sửa này.

Handler literal có phạm vi giới hạn. Câu hỏi, trích dẫn, giả định, lịch lặp và khung giờ mơ hồ không được tự coi là lệnh ghi. Khung qua ngày hoặc thiếu thông tin cần làm rõ; không công bố đây là benchmark chất lượng AI tổng quát hay giải quyết mọi cách diễn đạt lịch.
