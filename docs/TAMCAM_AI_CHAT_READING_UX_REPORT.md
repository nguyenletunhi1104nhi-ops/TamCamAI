# AI Chat: không gian đọc và trải nghiệm hội thoại

Ngày kiểm tra: 06/12/2026. Thay đổi trong mã nguồn local, chưa triển khai Production.

## Bố cục tự co giãn

- Shell sử dụng `100dvh`, cập nhật theo Visual Viewport ở tỷ lệ bình thường; không vô hiệu hóa thao tác zoom của trình duyệt.
- Vùng đọc dùng Flexbox với `flex: 1` và `min-height: 0`, nhận phần chiều cao còn lại. Không khóa trang ở kích thước 614×678 hoặc áp chiều cao tối thiểu 520px.
- Container query thu gọn thanh tab khi không gian thấp. Header, cảnh báo và gợi ý được thu gọn; Composer giữ ở cuối vùng chat. Safe area được tính cho thiết bị phù hợp.
- Một vùng cuộn chính cho tin nhắn. Bảng và code dài có vùng cuộn ngang riêng, không kéo tràn trang.
- Giữ vị trí khi người dùng đọc tin nhắn cũ; có nút về tin nhắn mới nhất. Mở thêm tin nhắn cũ giữ điểm đọc.

Trong fixture kiểm thử có cảnh báo AI thu gọn, viewport 614×678 cho vùng đọc **403px**. Đây là kết quả đo, không phải chiều cao được gán trong CSS; mốc 243px do người dùng cung cấp không phải phép đo baseline Production trong đợt này.

| Viewport kiểm thử | Chiều cao vùng đọc đo được |
| --- | ---: |
| 320×568 | 299px |
| 390×844 | 575px |
| 614×678 | 403px |
| 768×800 | 513px |
| 1024×768 | 481px |
| 1440×900 | 613px |
| 307×339 | 106px |
| 1228×1356 | 1069px |

Hai kích thước cuối mô phỏng không gian CSS tương đương phóng to 200% và thu nhỏ 50%; không phải kiểm thử thao tác zoom vật lý trên mọi trình duyệt. Không phát hiện tràn ngang hoặc cuộn dọc ngoài khung chat trong các fixture này.

## Nhập và xử lý tin nhắn

Textarea mở rộng theo nội dung và chiều rộng thực tế, có giới hạn theo viewport. Desktop hỗ trợ Enter gửi, Shift+Enter xuống dòng, bảo vệ IME; trên thiết bị cảm ứng Enter xuống dòng và dùng nút gửi. Gợi ý nằm trong menu mở khi cần, dựa trên công việc/tài liệu đã tải được.

Giữ cơ chế khóa request, hủy và thử lại từ phase trước. Nội dung nhập được khôi phục khi lỗi nếu người dùng chưa nhập bản nháp khác. Backend hiện trả JSON, không giả lập streaming. Trạng thái dừng là hủy request phía client theo kiến trúc hiện tại.

## Hiển thị và thao tác

Markdown hỗ trợ heading, danh sách, checklist, trích dẫn, bảng, code có tô màu, công thức toán và liên kết. Code có nút sao chép; nguồn thực tế mở qua Source Preview hiện có.

Sử dụng `react-markdown`, `remark-gfm`, `remark-math`, `rehype-sanitize`, `rehype-highlight`, `rehype-katex`. Bỏ qua HTML thô, giới hạn giao thức liên kết, không hiển thị ảnh từ xa trong Markdown. Sanitize chạy trước các plugin tạo markup được tin cậy; KaTeX dùng `trust: false` và giới hạn mở rộng. Không thực thi code từ câu trả lời. Tham khảo cơ chế của [react-markdown](https://github.com/remarkjs/react-markdown) và [rehype-sanitize](https://github.com/rehypejs/rehype-sanitize).

Sao chép câu trả lời, đánh giá hữu ích, mở nguồn và thử lại dùng callback thực tế. Sửa câu hỏi/tạo lại chỉ áp dụng cho lượt cuối đủ điều kiện đọc, không có đề xuất hành động hoặc thao tác ghi bộ nhớ. Giữ phiên bản câu hỏi/câu trả lời trước đó; không dùng tạo lại để phát lại hành động. Không thêm tính năng lưu đánh dấu chưa có trong hệ thống.

## Quản lý hội thoại và tương thích

Quản lý hội thoại hiện có được bổ sung tìm theo tên, đổi tên, xem thêm, xóa có xác nhận, trạng thái tải/lỗi và thử lại. Tên tự đặt được giữ khi có tin nhắn mới. Khôi phục hội thoại đã chọn theo tài khoản. Xóa thất bại giữ lịch sử; không xóa tài liệu hay công việc khi xóa hội thoại.

Giữ cơ chế cache và hàng đợi ghi hiện tại, loại bỏ giới hạn cắt cache 20 hội thoại. Các trường tên tùy chỉnh và phiên bản tin nhắn được bổ sung tương thích với dữ liệu cũ.

Giới hạn render ban đầu 20 hội thoại và 40 tin nhắn, có mở thêm. Đây là phân trang **giao diện**: truy vấn Firestore vẫn tải hội thoại thuộc tài khoản như hiện tại, chưa dùng cursor phía server để tránh bỏ sót dữ liệu legacy thiếu `updatedAt`. Không tuyên bố đã tối ưu phân trang mạng.

## Kiểm chứng và giới hạn

- Build và ESLint cho các file thay đổi đạt.
- Kiểm thử browser `npm run test:chat-reading-ui`: layout tám viewport, Markdown/XSS fixture, sao chép code, nguồn, giữ điểm đọc, nhập liệu, thử lại, sửa/tạo lại và quản lý hội thoại.
- Các kiểm thử hồi quy request, proposal, provenance, nghiệp vụ chat, refactor, Dashboard sync và Calendar đã chạy đạt trong đợt này.
- Browser test sử dụng Firebase/AI transport có kiểm soát, không phải dịch vụ Production. Bàn phím ảo được mô phỏng qua Visual Viewport; cần kiểm tra thêm trên iPhone/Android thật trước khi xác nhận tương thích thiết bị hoàn toàn.
- Không triển khai, đẩy Git hoặc thay đổi dữ liệu người dùng thật trong đợt này.
