# Xử lý yêu cầu dữ liệu, báo cáo vi phạm và truy cập quản trị

14/12/2026. **Quy trình đề xuất để duyệt trước khi mở beta nhóm.** Không có dữ liệu thật nào được đọc, xóa hoặc chỉnh trong đợt stabilization. Chưa có API gửi yêu cầu dữ liệu hoặc báo cáo vi phạm trong ứng dụng; không trình bày chúng như tính năng đã hoàn thiện.

## Chính sách đã được duyệt và đã có trong mã

- Thành viên đang hoạt động được đọc toàn bộ lịch sử human Group Chat, kể cả trước khi tham gia hoặc tham gia lại. Mất membership thì không còn quyền đọc; dữ liệu đã được người khác đọc/chụp trước đó không thể bị thu hồi.
- Người gửi được xóa tin của mình. Tin công khai chuyển thành “Tin nhắn đã xóa”; bản sao nội dung cuối cùng tại thời điểm xóa được lưu **vô thời hạn** ở `workspaces/{wid}/chatRetention/{mid}`.
- Sender, Member, Leader và Workspace Owner không được đọc vault qua ứng dụng/SDK. Owner của nhóm không đồng nghĩa quản trị IAM của dự án cloud. Admin SDK có IAM phù hợp có thể truy cập; IAM hiệu lực và backup chưa được xác minh trong đợt này.
- Không có TTL, restore, export vault, moderation API hoặc AI ingestion cho retained chat. Group AI/RAG/actions chưa hỗ trợ vẫn bị từ chối. Không tự đổi các chính sách trên.
- Thông báo trong Group Chat và hộp xác nhận xóa nêu rõ thời hạn vô thời hạn, quyền quản trị hạ tầng và việc không sử dụng vault làm ngữ cảnh AI.

## Tiếp nhận yêu cầu — chưa vận hành khi chưa chốt kênh

Chủ sản phẩm cần chỉ định kênh hỗ trợ riêng tư, người tiếp nhận và người phê duyệt; không tự đặt email, tên người phụ trách hoặc thời hạn cam kết. Trước khi chốt, trạng thái là PENDING APPROVAL, không tạo nút hỗ trợ giả.

1. Tạo mã hồ sơ, ghi loại yêu cầu (bản lưu local / dữ liệu cloud cá nhân / membership / tin nhắn / báo cáo vi phạm), thời điểm, tài nguyên liên quan và trạng thái. Chỉ giữ metadata cần thiết; không sao chép toàn nội dung tin vào ticket/log công khai.
2. Xác minh người yêu cầu bằng cơ chế hỗ trợ có xác thực được duyệt. Không xin password, ID token, API key, JSON service account hoặc ảnh chụp chứa token. Không dùng `userId` trong nội dung người dùng gửi như bằng chứng quyền sở hữu.
3. Đối chiếu UID và workspace/resource canonical, quyền hiện hành và phạm vi yêu cầu. Không tiết lộ có hay không tài nguyên của người khác trong phản hồi từ chối. Việc rời nhóm không cho phép yêu cầu đọc lại lịch sử/vault.
4. Phân công người có thẩm quyền phù hợp; giữ người xử lý và người duyệt riêng cho thao tác quản trị nhạy cảm theo phương án ở dưới. Không thực thi mutation thật trong stabilization.
5. Trả lời đúng kết quả và giới hạn: dữ liệu nào đã được xử lý, dữ liệu nào vẫn giữ, lý do đang chờ quyết định, backup nào chưa kiểm chứng. Không tuyên bố “đã xóa vĩnh viễn” chỉ vì giao diện không còn hiển thị.

## Xử lý từng phạm vi

| Yêu cầu | Hành vi hiện có / cách xử lý đề xuất | Gate và bằng chứng |
|---|---|---|
| Xóa cache cá nhân trên trình duyệt | Settings xóa đúng bốn UID keys: conversations, documents, feedback và active selection. Giữ tài khoản khác, guest/legacy không xác định owner và dữ liệu máy chủ. Báo lỗi khi storage không cho xóa | Đã có utility/component fixture; browser reload/isolation cần kiểm tiếp. Không hứa xóa cloud |
| Xóa dữ liệu cá nhân trên cloud / tài khoản | Chưa có account erasure/export workflow hoàn chỉnh. Lập danh mục owned task, calendar, document/chunk/vector, conversation, feedback, memory, execution/audit; phân biệt ownership với resource nhóm | Cần phê duyệt danh mục và mutation riêng, kiểm backup/retention; không chạy xóa thật hoặc migration trong stabilization |
| Xóa tin nhóm của chính người gửi | Dùng hành vi hiện có: public tombstone + private indefinite vault trong transaction, current membership/revision/operation claim | Kiểm sender/Owner vault deny, retry không ghi đè bản gốc, reply/source/task reference không lộ retained text |
| Yêu cầu xóa bản lưu vault | Giữ hồ sơ chờ quyết định sản phẩm/quyền riêng tư. Policy hiện hành là vô thời hạn, chưa có ngoại lệ được duyệt hoặc API xóa vault | Không tự xóa, đặt TTL hoặc hứa erasure; thay đổi retention cần quyết định riêng và kiểm cả backup |
| Thu hồi membership | Chỉ Owner theo quyền hiện có; dữ liệu và công việc của nhóm tiếp tục tồn tại. Revoke không tự xóa task/chat/retention | Backend kiểm quyền hiện hành/transaction/revision; browser dọn listener/cache khi quyền mất; không tự cấp moderator role |
| Xem/xuất dữ liệu retained cho một yêu cầu | Workspace roles không có quyền này; không tạo endpoint bỏ qua ACL | Chỉ xem xét vận hành cloud khi có case được phê duyệt và IAM tối thiểu; không gửi retained text sang AI hoặc log |

## Báo cáo vi phạm — quy trình đề xuất, chưa có module mới

1. Tiếp nhận riêng tư mã workspace/message và mô tả ngắn. Không buộc người báo cáo tải lại toàn hội thoại hoặc cung cấp credential.
2. Xác minh quyền của người báo cáo đối với tài nguyên đang còn được truy cập. Dữ liệu đã bị thu hồi quyền không được mở lại qua citation/link cũ để “thu thập bằng chứng”.
3. Phân loại nội dung, mức độ khẩn và thao tác có thẩm quyền; không tự xóa tin người khác, bật moderation hoặc cho Leader quyền revoke. Trong MVP, Sender xóa tin mình và Owner quản lý membership theo policy đã duyệt.
4. Nếu cần hành động vượt quyền MVP, đưa vào approval gate của chủ sản phẩm/quản trị có thẩm quyền, ghi phạm vi thao tác và lý do. Không thực thi query/code tùy ý do tin nhắn hoặc AI gợi ý.
5. Ghi kết quả, thông báo giới hạn xử lý và kênh phản hồi sau khi được chốt. Không tự cam kết SLA hoặc quy định pháp lý chưa được đánh giá.

## Truy cập quản trị — kiểm soát đề xuất cần duyệt

- Không dùng credential chia sẻ trong mã nguồn, frontend, ticket hoặc chat. Runtime và tài khoản quản trị cần IAM riêng; kiểm metadata principals/roles, không xuất private keys.
- Mỗi lần đọc/xuất retained data cần mã hồ sơ, mục đích, resource IDs, người yêu cầu, người duyệt, operator và thời điểm. Quyền đủ để chạy backend không đồng nghĩa quyền đọc tùy tiện nội dung retained.
- Đề xuất hai người duyệt/thực hiện riêng và quyền tạm thời tối thiểu cho thao tác nhạy cảm. Đây là phương án PENDING APPROVAL, chưa tuyên bố IAM/audit logging đã được cấu hình trên cloud.
- Diagnostic logs chỉ chứa event code, resource/case ID và outcome cần thiết; không ghi token, private key, invitation secret hoặc plaintext message/vault. Rà quyền đọc logs và backups riêng.
- Không có AI context, search index, export job hay restore tự động đọc vault. Mọi tính năng tương lai phải có thiết kế và kiểm thử quyền mới trước khi bật.
- Sau thao tác có thẩm quyền: kiểm quyền được thu hồi, readback trong đúng scope và log kết quả tối thiểu. Rollback không ghi đè dữ liệu hợp lệ hoặc xóa retained data tùy tiện.

## Quyết định còn chờ và release gates

| Gate | Trạng thái | Người cần quyết định / bằng chứng cần có |
|---|---|---|
| Kênh tiếp nhận, người phụ trách và quy trình xác thực người yêu cầu | PENDING APPROVAL | Chủ sản phẩm chỉ định kênh thật và trách nhiệm |
| Thời hạn xử lý/lưu hồ sơ yêu cầu và báo cáo vi phạm | PENDING APPROVAL | Chốt yêu cầu sản phẩm/quyền riêng tư; chưa tự đặt số ngày |
| Ngoại lệ erasure/export của retained chat, nếu cần | PENDING APPROVAL | Quyết định riêng; policy vô thời hạn hiện tại giữ nguyên |
| IAM thực tế, khả năng audit access và backup lifecycle | BLOCKED cho nghiệm thu cloud | Cần kiểm metadata cloud an toàn và người có thẩm quyền; không đọc credential hoặc tự đổi cloud |
| Quy trình hai người và quyền quản trị tối thiểu | PENDING APPROVAL | Chốt operators/approvers, review IAM và kiểm rehearsal trong staging tổng hợp |
| Tests sender/Owner vault deny, account/workspace/revoke và tombstone | VERIFIED local | emulators-1797264089358: 17 Group Chat và 19 Workspace groups; emulators-1797264386703: 14 browser groups có notice và delete dialog. RAG/source fixtures không có đường ingestion vault; không chứng nhận cloud IAM/log/backup |

Không mở beta Group Chat chỉ nhờ đã bổ sung notice. Cần đủ nguồn phát hành, security, IAM/Rules, runbook được duyệt và synthetic staging evidence. Thông báo UI không thay việc kiểm quyền ở backend.

Người dùng chưa xác định kênh tiếp nhận/người phụ trách trong lượt hỏi mới nhất; phản hồi cho thấy câu hỏi chưa rõ. Giữ trạng thái “chưa thiết lập”, không tự tạo email liên hệ, SLA hoặc coi im lặng là phê duyệt. Đã giải thích lại bằng ngôn ngữ thông thường trong chat; không chặn các kiểm thử local độc lập.
