# Phase 4 — Trải nghiệm chờ và vòng đời request AI Chat

## Phạm vi

Thay đổi trong mã nguồn local; chưa triển khai Firebase Hosting hoặc Render. Giữ các tuyến xử lý rule, dữ liệu công việc, tài liệu và AI hiện có. Không tách lại toàn bộ Chat.jsx.

## Vòng đời và cách ly hội thoại

- Request manager giữ trạng thái theo conversation: submitting, processing, retrieving_context, success, error, cancelled; không có request tương ứng với idle.
- Khóa đồng bộ ngay trong handleSend, không phụ thuộc chu kỳ render React. Chặn double click, Enter liên tục, phím đang được giữ và Enter trong IME.
- Mỗi lượt có ID tin nhắn người dùng và ID phản hồi ổn định. Retry thay phản hồi tại cùng vị trí; có requestId mới để truy vết từng lần gọi.
- Chụp lịch sử trước lượt gửi, giới hạn context bằng bộ chọn Phase 2. Không đưa lỗi của lần thử trước vào lịch sử yêu cầu mới.
- Bộ nhớ tin nhắn và hàng đợi ghi được chia theo conversation. Phản hồi về ngược thứ tự không cập nhật cuộc trò chuyện đang xem khác. Đổi tài khoản, xóa lịch sử và unmount làm vô hiệu request cũ.
- Đề xuất chỉnh sửa từ server được giữ trong tin nhắn sở hữu nó. Người dùng bấm xem và xác nhận thay vì tự mở modal khi đang ở conversation khác.

## Trạng thái chờ trung thực

Thông báo chỉ thay khi đi vào nhánh thực tế: gửi, xử lý, kiểm tra công việc/lịch, kiểm tra bộ nhớ, lấy context, tìm tài liệu và chờ phản hồi. Không mô phỏng thời lượng, phần trăm, suy luận nội bộ hoặc các bước backend không báo cáo.

Endpoint FastAPI /chat hiện trả JSON hoàn chỉnh; lời gọi provider trong app.py đặt stream=false. Frontend đọc JSON, chưa có SSE hoặc giao thức nhận token từng phần. Phase này dùng loading indicator, không giả lập streaming. Khả năng streaming ở cấp provider không đồng nghĩa endpoint hiện tại hỗ trợ streaming.

Nút **Dừng chờ phản hồi** abort chuỗi request phía trình duyệt và bỏ qua kết quả đến muộn. Không cam kết dừng tiến trình FastAPI hoặc provider đã nhận yêu cầu. Nếu thao tác ghi đã bắt đầu, thông báo nêu rõ kết quả server chưa được xác nhận.

## Lỗi, retry và lưu lịch sử

- Thông báo tiếng Việt cho timeout, mạng, rate limit, provider unavailable, xác thực, thiếu quyền, parse lỗi, phản hồi rỗng, truy xuất context và dữ liệu chưa đồng bộ.
- /chat không tự gửi lại. Tối đa ba lần gọi cho một lượt: ban đầu và hai lần thử lại thủ công. Lỗi xác thực/thiếu quyền không có nút tự thử lại.
- Không chạy lại bước trích bộ nhớ trong retry của cùng lượt. Khi đã gửi thao tác ghi dữ liệu, khóa retry lượt đó; fallback khi lỗi chỉ được đọc dữ liệu, không tạo/sửa/xóa công việc hoặc lịch.
- Hủy trong thời gian backoff của API client ngăn lần gọi kế tiếp.
- Lỗi lưu hội thoại có cảnh báo riêng và nút **Thử lưu lại**. Thao tác này chỉ ghi lại lịch sử, không gọi AI hoặc thực thi action.
- Ghi theo ID conversation cố định, tuần tự theo conversation. Sao lưu local có cờ pendingSync, hợp nhất tin nhắn chưa đồng bộ khi tải lại. Chờ xác nhận ghi tối đa 10 giây; timeout không được coi là bằng chứng server chưa ghi.

## Kiểm chứng

`npm run test:chat-requests` chạy component Chat thực tế cùng ChatChrome, ChatMessages, chatApi và apiClient trong React renderer, với transport/Firestore được kiểm soát. Bao gồm phản hồi đảo thứ tự, gửi trùng, retry giữ ID, hủy và kết quả muộn, Enter/IME, chờ context, lỗi lưu và sáu loại lỗi HTTP/nội dung. Các bộ kiểm thử provenance, nghiệp vụ, action review, refactor và API reliability được chạy hồi quy.

Kết quả: các bộ kiểm thử trên và calendar-ui đều đạt; build production đạt. Kiểm thử request còn xác nhận đổi tài khoản loại bỏ phản hồi của tài khoản cũ và abort trong backoff không gửi thêm request. ESLint kiểm tra tập file thay đổi riêng; lệnh lint toàn repository bị dừng vì quét cả các bản build trong artifacts, không được báo là đã đạt toàn repository.

Đây là kiểm thử tích hợp với dịch vụ được mô phỏng có kiểm soát, không chứng minh embedding/Firestore/OpenAI production hoạt động. Luồng dịch vụ thật upload → hỏi đáp → duyệt → tạo lịch vẫn cần kiểm chứng riêng như đã ghi trong các báo cáo trước.
