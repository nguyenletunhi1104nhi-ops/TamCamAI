# Giới hạn đọc dữ liệu và khả năng bảo trì

14/12/2026 — thay đổi local, chưa deploy. Mục tiêu là đọc có giới hạn và giữ kết quả đúng; **chưa có số liệu chứng minh app nhanh hơn hoặc giảm chi phí cloud**.

## Đã sửa và kiểm thử

| Đường dữ liệu | Giới hạn mới | Hành vi khi thiếu/vượt giới hạn |
|---|---|---|
| Context task/calendar ở Node | Cursor mặc định theo document ID, 50 bản ghi/lượt, tối đa 2.000 bản ghi và 8 MiB dữ liệu serialize/collection | Đọc thêm tối đa một bản ghi để phát hiện vượt số lượng; trả lỗi rõ, không trả tổng số từ dataset bị cắt |
| Persistent memory | Cùng cơ chế cursor, tối đa 500 bản ghi và 2 MiB trước lọc/xếp hạng | Không gửi phần context chưa xác minh là đầy đủ; source/consent/expiry filters giữ nguyên |
| Kiểm xung đột lịch trước AI Action | Dùng bounded query thay vì get toàn collection không limit | Không tiếp tục ghi khi không xác minh được tập lịch; receipt/claim vẫn ngăn ghi trùng |
| Danh sách hội thoại cá nhân | Tối đa 31 document/SDK query (30 kết quả + một dấu còn trang), cursor; giữ tối đa khoảng 8 MiB nội dung trả cho mỗi trang, giảm số mục nếu hội thoại dài | Có nút tải tiếp, không mất bản ghi. Chỉ sắp theo thời gian **trong phần đã tải**; không tuyên bố đây là newest toàn tài khoản khi chưa quét hết |
| Mở lại hội thoại đang chọn | Get thêm đúng một document nếu ngoài trang đầu | Kiểm UID/Rules và epoch sau await; không ghi phản hồi/history vào account mới |
| Xóa tất cả hội thoại | Chỉ cho phép khi đã tải hết và không còn request tải | Không xóa một phần rồi báo “tất cả”; xóa từng hội thoại vẫn có xác nhận |

Không `orderBy` timestamp tùy chọn ở các truy vấn trên: Firestore sẽ loại bản ghi legacy không có trường đó. Cursor theo document ID giữ chúng và không cần thêm composite index hay migration trong đợt này. Source ID lấy từ document path, không để field `id` trong dữ liệu ghi đè.

8 MiB của trang hội thoại là budget nội dung được giữ/trả cho consumer, **không phải giới hạn cứng byte mạng**: SDK query có thể nhận tối đa 31 Firestore documents trước khi ứng dụng chia trang nhỏ hơn. Từng document vẫn chứa toàn messages theo schema cũ. Không cắt nội dung tin nhắn để đạt budget.

Mỗi trang vẫn có chi phí đọc; pagination không tự làm tổng read thấp hơn nếu người dùng tải hết. Snapshot không là transaction toàn bộ nhiều trang: dữ liệu cập nhật trong lúc quét có thể cần refresh; không tuyên bố consistent snapshot toàn database. Không cache chung giữa tài khoản.

## Bằng chứng

- `emulators-1797265107997/report.json`: bounded Firestore suite 4 nhóm đạt. 55 task legacy/current được đọc qua 8 lượt tối đa 7 records/lượt trong ca budget nhỏ; không trùng, không foreign data. Khi cap 40, đọc 41 rồi từ chối thay vì báo tổng sai. Summary context vẫn đủ 55 records và 27 completed, context gửi đi tối đa 12 tasks.
- `conversation-history-emulator-test` dùng Firebase web SDK và current Rules thật trên local emulator: 75 hội thoại, cursor 30/30/15; khôi phục ID ngoài trang đầu; foreign ID/UID và account epoch bị chặn. Ca hội thoại dài kiểm trang nhỏ hơn mà vẫn đọc đủ 10 records, không sửa dữ liệu. Báo cáo chạy cuối được ghi trong manifest verification.
- `chat-browser-pagination-complete.log`: Chrome kiểm load-more thực, giới hạn query, chặn xóa tất cả khi chưa tải hết, đổi tên/tìm kiếm, active restoration ngoài trang đầu và toàn bộ UX hồi quy.
- `chat-lifecycle-pagination.log`: lifecycle fixture vẫn đạt, bao gồm request trùng, chuyển account/conversation, late response, draft/retry và source action persistence.

## Các file lớn đã tách dần

- `server/index.js`: chuyển parser/spreadsheet sang module core + child-process wrapper/limits/upload. Trước khi tách đã có baseline 9 định dạng, sau tách text/insights khớp và bootstrap HTTP thật đạt.
- `Chat.jsx`: chuyển key contract/cache purge sang helper, text/title/summary sang `chatConversationText.js`, remote history paging sang `conversationHistory.js`. Không thay toàn bộ Chat.
- `app.py`: chuyển hai hàm thuần dựng history/document prompt sang `ai/prompt_context.py`, giữ import tương thích và prefix untrusted document data.
- `extractTasks.js`: chuyển ba hàm chuẩn hóa/tách câu thuần sang `documentText.js`.

`pure-refactor-parity.log` đối chiếu trực tiếp các hàm với archive trước stabilization; 83 FastAPI tests và 25 suite hồi quy sau refactor đạt ở mốc trước pagination. Phải dùng kết quả chạy cuối để chốt artifact. Không coi giảm số dòng là bằng chứng giảm độ phức tạp hoặc tăng tốc.

## Nợ kỹ thuật và thiết kế bước tiếp

`useUserTasks` và `useUserCalendarEvents` hiện vẫn subscribe toàn dữ liệu cá nhân được phép. Các màn hình dùng tập này để tính cùng quy tắc trạng thái legacy, overdue và completedAt. Không tự thêm `limit()` rồi tiếp tục báo KPI như thể đã đọc đủ.

Kế hoạch an toàn cho phần còn lại:

1. Tách read model: task detail đọc document theo ID; task list/calendar đọc window/page; Dashboard/Analytics dùng summary có contract rõ về completeness và timezone.
2. Rà schema legacy/canonical date/status trước khi dùng query theo status/timestamp. So sánh KPI hiện tại trên fixture và emulator; không backfill completedAt giả. Nếu cần normalize hoặc materialized summary thì thiết kế/duyệt migration riêng, không chạy lên Production trong stabilization.
3. Chỉ thêm index có query được review; xác minh effective index Staging trước rollout. Tiêu chí: không thiếu task không deadline, completed legacy, cancelled hoặc spanning events; count không đổi sai khi chuyển trang.
4. Đo actual read/token/latency với synthetic volume và topology. Chỉ cân nhắc shared limiter khi nhiều instance cần nó; không thêm Redis/vector DB theo suy đoán.
5. Với message growth vượt giới hạn document, thiết kế message subcollection/new-write compatibility + legacy reader sau khi có plan được duyệt. Hiện chưa migration hay tự cắt history; write failure vẫn có bản local/pending-sync và lỗi thật.

Phần nợ kỹ thuật này được ghi rõ, không đánh dấu đã chuyển toàn ứng dụng sang truy vấn chọn lọc. Rate limiter hiện vẫn theo process; restart/multiple instances không có enforcement toàn cụm. Group Chat window/cursor/listener lifecycle đã được kiểm riêng, không suy ra throughput production.

Kết quả cuối 15/12: `final-verification-1797267551580/report.json` — 15/15 checks, 27/27 regression, 83 FastAPI và toàn bộ 8 emulator/browser suites đạt cùng code digest. Hai hook personal còn được gắn UID để không lộ state trước passive cleanup và bỏ callback cũ; ProtectedRoute remount private state khi UID thay. Đây là sửa isolation/lifecycle, chưa chuyển listener toàn dữ liệu sang pagination hoặc thêm hạ tầng.
