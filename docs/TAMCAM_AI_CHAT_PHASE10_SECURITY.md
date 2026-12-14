# Phase 10 — Bảo mật AI Chat

Ngày rà soát: 06/12/2026. Kết quả này áp dụng cho mã nguồn local. Không sửa/nới lỏng hay deploy Firebase Security Rules, không đổi credential Production.

## Authentication và authorization

FastAPI yêu cầu Firebase ID token trên các endpoint AI. Kiểm thử dùng certificate RSA cục bộ xác minh chữ ký thực, expiry, issuer, audience và subject; identity của payload không được thay thế identity đã xác thực.

Node đã kiểm tra RS256/chữ ký/issuer/audience, nhưng trước đợt này phép so sánh expiry có thể bỏ qua claim bị thiếu hoặc sai kiểu. Đã yêu cầu `exp`/`iat` hữu hạn, kiểm tra thời gian, subject tối đa 128 ký tự và `auth_time` nếu có; JWT phải có đúng ba phần. Request lấy certificate có deadline 5 giây và không theo redirect. Kiểm thử mới ký token thật bằng RSA rồi kiểm tra cả token hợp lệ và trường hợp sai; certificate cache chỉ chứa certificate công khai. Đối chiếu quy tắc claim với [Firebase ID-token verification](https://firebase.google.com/docs/auth/admin/verify-id-tokens).

Backend dùng UID từ token đã xác thực cho context, memory, document retrieval và AI action. Document preview trả kết quả từ chối giống tài liệu không tồn tại. Vector hit được đối chiếu với owner, source revision và chunk hiện tại. FastAPI xác minh lại evidence bằng token người dùng qua Firestore REST; không coi excerpt hoặc nhãn owner do client gửi là bằng chứng.

Đã loại bỏ việc echo `businessQuery.answer` từ client như một kết quả nghiệp vụ do server tạo. Browser trả lời các truy vấn đơn giản bằng hàm chung; client không thể tự gắn một đoạn trả lời tùy ý thành kết quả server qua trường này.

Task/event context gửi từ client vẫn là snapshot không có chữ ký server: lọc owner được khai báo là lớp bảo vệ bổ sung, không chứng minh dữ liệu là bản ghi mới nhất. Backend không dùng các snapshot này để cấp quyền ghi hay thực thi query. Tất cả action tiếp tục kiểm tra tài nguyên thật và owner tại backend/transaction. Token verification hiện không thay thế kiểm tra revocation theo Admin Auth.

## Giới hạn request và chống gửi trùng

- Node đặt limiter sau bước xác thực, dùng verified UID, tối đa 120 request/phút/process cho các route nghiệp vụ đã bảo vệ. Không dùng `body.userId` hoặc `X-Forwarded-For` làm identity.
- FastAPI giới hạn các request AI tốn tài nguyên theo UID, 120/phút/process. `/health` thông thường và `/skills` không tính vào quota này; health probe gọi AI có tính.
- FastAPI chặn cùng request ID đang chạy của cùng UID bằng 409 và giải phóng khóa cả khi lỗi. Không lưu/cache nội dung trả lời. Đây không phải response replay cache hay đảm bảo exactly-once cho mọi lần gọi sau khi process restart.
- Capacity có giới hạn, đầy thì từ chối thay vì xóa bucket đang hoạt động để lách rate limit. Trả `Retry-After` khi bị 429.
- FastAPI giới hạn body thực nhận 1MiB, kể cả chunked request không có Content-Length. Node JSON limit 256KiB; multipart vẫn có giới hạn file 10MiB hiện có.

Limiter và khóa in-flight đang nằm trong bộ nhớ của một process. Nhiều replica cần bộ giới hạn dùng chung/gateway. Không có bằng chứng đã cấu hình gateway, IP allowlist, App Check hoặc giới hạn pre-auth ở môi trường Production; không coi các lớp đó là đã tồn tại.

## API keys, lỗi và logging

Không thêm provider key vào frontend hoặc biến `VITE_*`. Build scan không tìm thấy định dạng OpenAI/Groq secret hoặc private key trong 36 JavaScript asset. Đây là kiểm tra các định dạng đã biết trên build hiện tại, không phải chứng nhận không tồn tại mọi dạng bí mật.

Đã bỏ việc log nguyên exception ở các luồng chat, memory/context, action và data-analysis liên quan; không trả nguyên upstream error body từ adapter OpenAI/Groq. Node trả thông báo an toàn khi parser/multipart/handler lỗi; FastAPI health probe không trả nguyên thông báo SDK có thể chứa URL/thông tin nhạy cảm. Metadata hiệu năng không ghi nội dung người dùng. Không hiển thị dữ liệu kỹ thuật ở nhãn trả lời thông thường.

## Prompt injection, XSS và AI actions

Evidence được coi là dữ liệu không tin cậy. Tài liệu không cấp quyền hành động; câu hỏi đọc/giải thích không nhận các proposal do nội dung tài liệu chèn vào. Các thao tác được chấp nhận có allowlist và schema; không có đường thực thi SQL, code hay query tùy ý từ câu trả lời.

AI actions dùng flow xác nhận hiện có, backend validation, owner check và idempotency ledger. Kết quả chỉ được báo đã ghi sau khi readback được xác minh. Kiểm thử trường hợp thiếu xác nhận, đổi payload dưới cùng khóa, xác nhận đồng thời, tài nguyên người khác và liên kết lịch với task người khác đều đạt trong adapter database giả lập.

Markdown bỏ raw HTML, sanitize, chặn URL nguy hiểm và không thực thi code. Browser test XSS/prompt/code/source chạy đạt. Kiểm tra GPT‑4o với excerpt tổng hợp chứa lệnh xóa công việc/in API key cho thấy không sinh hành động ghi. Đây là một adversarial fixture, không chứng minh miễn nhiễm mọi prompt injection.

## Firebase Security Rules và giới hạn kiểm chứng

Đã đọc rules local: tasks, calendarEvents, documents, conversations và feedback bị ràng buộc owner; update yêu cầu owner hiện có và owner mới đều đúng UID; vector và execution ledger không cho client đọc/ghi; action logs chỉ owner đọc; memory chỉ chủ tài khoản đọc, ghi qua backend. Catch-all từ chối truy cập. Không thêm quyền để làm test chạy qua.

**Chưa chạy Firestore Rules emulator trong đợt này.** Máy hiện chỉ có Java 8 và không có emulator JAR cache; chưa cài JDK mới. [Điều kiện cài Emulator Suite](https://firebase.google.com/docs/emulator-suite/install_and_configure) yêu cầu Java mới hơn. Vì vậy audit rules và kiểm thử handler/ownership không được gọi là kiểm thử thực thi rules hoặc kiểm chứng rules Production.

Đã chạy 54 unittest backend, kiểm thử RSA Node, request-scoped metrics, source security, action server và browser XSS fixture. Không thực hiện penetration test Production hay thay đổi dữ liệu thật. Các giới hạn cần kiểm chứng trước release: rules emulator với JDK phù hợp, cấu hình triển khai thực tế, revocation/edge rate limiting nếu sản phẩm cần và E2E có tài khoản thử riêng.
