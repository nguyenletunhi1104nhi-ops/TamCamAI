# Phục hồi AI Action khi tiến trình bị ngắt

14/12/2026 — chỉ thay đổi và kiểm thử local, chưa deploy.

## Vấn đề và cách sửa

Trước sửa, backend ghi bản ghi `executing`, thay đổi tài nguyên rồi mới cập nhật kết quả. Nếu tiến trình chết sau khi thay đổi tài nguyên, lần thử lại thấy `executing` và không xác định được kết quả. Không tạo trùng là cần thiết nhưng chưa đủ để khôi phục trải nghiệm.

Bản local mới ghi thay đổi tài nguyên và `mutationReceipt` trong **cùng transaction Firestore**. Receipt có resource ID, fingerprint của yêu cầu, loại hành động và mã lần thực hiện; không chứa toàn bộ dữ liệu công việc hoặc hội thoại. Áp dụng cho cả sáu thao tác tạo/sửa/xóa task và calendar event.

- Nếu có receipt: retry có xác nhận hợp lệ đọc lại tài nguyên đúng tài khoản, đối chiếu trường đã yêu cầu, kiểm tra lại trong transaction đối soát rồi ghi kết quả và audit có ID xác định. Không chạy lại thao tác ghi tài nguyên. Nếu dữ liệu đã đổi, trả `REPLAY_RESULT_CHANGED`, không báo thành công giả.
- Nếu chưa có receipt: bản ghi mới có lease 120 giây. Retry trong thời gian này trả đang xử lý. Sau khi hết lease, transaction có thể cấp attempt ID mới. Mọi mutation và finalize đều kiểm attempt ID; tiến trình cũ không còn được ghi nếu attempt đã bị thay thế.
- Quyền sở hữu task/event được đọc lại **trong transaction ghi**, không chỉ kiểm ở bước đọc trước đó.
- Nếu không xác minh được hoặc đối soát lỗi: giữ trạng thái chưa xác định và báo lỗi; không tự tạo thêm dữ liệu. Không retry vô hạn.
- Bản ghi legacy chưa có protocol/receipt không được tự suy đoán là chưa thực hiện. Cần đối soát có kiểm soát, không replay mutation mù. Không migration dữ liệu cũ trong đợt này.

Không thêm job nền, không tự động thực hiện đề xuất chưa xác nhận. Lease chỉ tính ở backend; nhiều instance cần đồng hồ hệ thống đồng bộ. Không dùng lease để chứng minh mutation đã thành công — transaction receipt mới là bằng chứng commit.

## Bằng chứng mới

`artifacts/stabilization/2026-12-14/emulators-1797264663383/report.json` và báo cáo con `action-recovery-*/report.json` cùng thời điểm:

1. Sáu ca tạo/sửa/xóa task/event: tiến trình con **thực sự thoát sau khi transaction commit**, trước khi ghi audit/kết quả. Retry đối soát thành công, không tăng số tài nguyên; replay tiếp vẫn duplicate.
2. Chết trước mutation: lease đang hiệu lực chặn retry, lease hết hạn cho phép phục hồi một lần. Hai retry đồng thời không tạo trùng. Attempt cũ bị chặn cả mutation và finalize.
3. Dữ liệu thay đổi, chủ sở hữu khác, payload đổi nhưng dùng lại key: không công nhận phục hồi thành công.
4. Ownership đổi sau đọc trước mutation: transaction ghi từ chối, nội dung gốc không bị sửa, không tạo receipt.

Tổng **9 nhóm kiểm thử**, dùng Firestore emulator và dữ liệu tổng hợp. Không gọi provider, không dùng cloud database hoặc token thật. Lần thử đầu có fixture lịch trùng ngày nên chưa chạm fault boundary ở update event; giữ raw log, sau đó tách ngày fixture và chạy lại đủ ca.

14 runtime unit tests task và calendar runtime suite trước đó tiếp tục đạt. Cần giữ các ca này trong regression cuối và xác minh lại trên Staging trước phát hành. Rules không đổi; client vẫn không được ghi ledger/audit trực tiếp.

## Tệp thay đổi

`server/utils/aiActionFirestoreDeps.js`, `server/utils/aiActionServerRuntime.js`, `server/utils/aiActionMutationJournal.js`, `scripts/ai-action-recovery-emulator-test.mjs`, `scripts/fixtures/action-crash-worker.mjs`, local emulator runner.

## Giới hạn còn lại

Reconciliation chỉ dựa vào receipt của backend được ghi atomic; không tự phục dựng receipt cho bản ghi cũ. Xung đột lịch do hai action khác nhau chạy đồng thời cần kiểm riêng; idempotency cùng một yêu cầu không thay thế cơ chế đặt lịch chống xung đột. Audit/replay không chứng minh provider suy luận đúng hoặc đề xuất phù hợp.
