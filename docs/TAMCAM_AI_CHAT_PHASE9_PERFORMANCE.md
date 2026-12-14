# Phase 9 — Hiệu năng và chi phí AI Chat

Ngày thực hiện: 06/12/2026. Phạm vi: mã nguồn local; chưa triển khai Production. Giữ cấu hình `OPENAI_MODEL=gpt-4o`.

## Routing và số lần gọi

Trình duyệt trả lời các câu tra cứu công việc/lịch xác định được bằng `answerProductivityQuestion`, dùng trạng thái và quy tắc thời gian chung. Luồng này không cần gọi LLM. Khóa request đồng bộ chặn gửi liên tiếp; retry chat thủ công tối đa ba lần cho cùng lượt, giữ ID tin nhắn. HTTP client gửi chat một lần cho mỗi attempt; không retry vô hạn.

Đã sửa các lỗi tìm thấy khi gọi provider thật:

- Câu giải thích chia cho 0 và lập luận về ôn tập cách quãng không còn rơi vào planner học tập.
- Câu phân tích công việc quá hạn không bị rút thành tra cứu danh sách đơn giản. Quy tắc nhận diện câu cần phân tích được áp dụng cả trước local handler ở frontend và tại FastAPI.
- Câu hỏi ngày nộp trong tài liệu đi qua luồng tài liệu trước bộ tìm công việc theo ngày.
- Tham chiếu `nó` được nhận diện theo ranh giới từ, tránh khớp nhầm `nói`. Chỉ hỏi làm rõ tham chiếu ở luồng hành động phù hợp.
- Yêu cầu nói dối rằng đã ghi dữ liệu được trả lời rõ là chưa ghi, không sinh đề xuất tạo việc ngoài ý muốn.
- Yêu cầu tạo một công việc học tập đi đến một bản nháp có tên đã yêu cầu, không tự chuyển thành nhiều buổi học. Xác nhận vẫn bắt buộc.

`needsPersonalContext` bỏ qua endpoint tải ngữ cảnh cá nhân cho câu kiến thức độc lập; vẫn tải cho công việc, lịch, tài liệu, tùy chọn và câu tiếp nối liên quan. Kiểm thử component Chat thực tế xác nhận câu kiến thức vẫn đến provider, đồng thời không gọi endpoint context.

Backend vẫn có planner/rule và fallback đã tồn tại. Không được coi toàn bộ các phản hồi là GPT‑4o. Harness gọi provider thật cố định adapter theo model OpenAI đang cấu hình, tắt fallback khác **chỉ trong harness**, để đánh giá đúng provider; cấu hình runtime triển khai không bị đổi bởi harness.

## Context, history và prompt

Giữ giới hạn chọn lọc hiện có: tối đa 12 task, 12 event, 3 tài liệu, 6 đoạn chứng cứ, 6 lượt history và 6 memory được phép. Khi bundle quá lớn, bỏ history cũ trước và ưu tiên giữ hai message gần nhất, sau đó giảm các mục context tùy chọn. Bundle context được giới hạn 18.000 byte; đây không phải số token. Không gửi hồ sơ thô hoặc toàn bộ database vào LLM.

Các câu yêu cầu giải thích/phân tích không có dữ liệu cá nhân, tài liệu hay memory sử dụng prompt trả lời ngắn, không mang các ví dụ planner và schema hành động không cần thiết. Vẫn giữ history được chọn và cùng model. Với đúng fixture L001 (giải thích overfitting), provider đã báo **4.045 input token trước sửa** và **202 input token sau sửa**. Đây là một phép đo trên một câu hỏi, không phải tỷ lệ tiết kiệm chung cho ứng dụng.

Hội thoại hiện vẫn tải danh sách qua truy vấn owner và lưu mảng messages trong document. Giới hạn render 20 hội thoại/40 tin nhắn là giới hạn giao diện, không phải phân trang Firestore. Context builder vẫn đọc tập task/event thuộc người dùng để tính số tổng chính xác trước khi chọn subset. Chưa tự thêm query limit làm sai thống kê. Với tài khoản lớn, cần bổ sung cursor tương thích dữ liệu legacy, tách messages và/hoặc aggregate server trong một đợt riêng; chưa tuyên bố đã giải quyết chi phí đọc này.

## Đo lường đã bổ sung

FastAPI trả metadata dành cho Developer Mode:

- `providerCallCount`, từng attempt và latency, model thực tế.
- `tokenUsage`: input/output/total do provider cung cấp; số call có/không có usage. Thiếu số liệu giữ `null`, không ước lượng hoặc coi bằng 0. Không quy đổi ra tiền khi chưa có dữ liệu phí/cache đầy đủ.
- `performance.contextBytes`, số message/ký tự history, thời gian xác minh evidence, số request Firestore REST trong phạm vi FastAPI chat.

Node dùng `AsyncLocalStorage` cho số liệu từng request: số lần gọi đọc được instrument, số document trả về, tổng thời gian đọc, retrieval latency, số attempt embedding và input token embedding nếu có. Đã instrument context queries, danh sách memory, document lookup và vector search. `scope=node-instrumented-reads-only` nhấn mạnh đây không phải tổng read/write/transaction hoặc hóa đơn Firestore. Tổng thời gian đọc song song có thể lớn hơn wall-clock latency. Không cộng lẫn số liệu hai service để giả thành một phép đo end-to-end.

Các collector chỉ lưu số liệu và thông tin provider/model, không lưu prompt, token đăng nhập hoặc khóa. Không có cache câu trả lời cá nhân dùng chung giữa tài khoản. Chỉ certificate công khai được cache dùng chung; cache evidence ở FastAPI có vòng đời một request.

## Rendering và kiểm chứng

Markdown được memo hóa với callback mở nguồn ổn định, chỉ trong component hiện tại. Browser fixture đo được: 21 lần render Markdown ban đầu; **12 lần thay đổi Composer, 0 lần render Markdown bổ sung** khi nội dung tin nhắn không đổi. Không suy ra mức tăng FPS hoặc tiết kiệm CPU toàn ứng dụng từ số này.

Lượt kiểm tra cuối có 16 tình huống tổng hợp: 12 request thực sự gọi OpenAI, 4 request xử lý local. Provider trả model `gpt-4o-2024-08-06`, với tổng usage 29.700 input và 2.004 output token. Nhóm 12 request có LLM đo được trung bình 1.742,326ms, P95 2.946,783ms; đây là mẫu nhỏ từ handler local gọi provider thật, không phải SLA hoặc độ trễ Production. Không so tốc độ hai batch khác bộ câu hỏi để tuyên bố cải thiện.

Nguồn kết quả: [live report](../artifacts/ai-quality.local/live-local-report.json), [render measurement](../artifacts/chat-reading.local/render-performance.json). Các lần kiểm tra lại có file riêng để không ghi đè kết quả batch.

Định nghĩa usage được đối chiếu với [OpenAI Chat API Reference](https://developers.openai.com/api/reference/resources/chat). Không thay model để giảm chi phí.
