# Kiểm chứng đổi quyền đồng thời

14/12/2026. Một lỗi kiểm thử đã xuất hiện trong lượt khóa nguồn đầu; không bỏ assertion hoặc đổi authorization của sản phẩm để làm test đạt.

## Điều đã quan sát

`final-verification-1797266325753/report.json` có 14/15 top-level checks đạt, emulator lane thất bại ở R02. Assertion cũ dùng field task.updatedAt và membership.roleChangedAt để suy ra thứ tự commit.

Đã bổ sung log chỉ gồm số thời gian và chạy lại Workspace suite ba lần: `emulators-1797266546650/report.json` — cả ba đạt. Trong hai lần action và downgrade đều commit, đã tái hiện:

| Lượt có cả hai commit | Task timestamp field | Role timestamp field | Task document updateTime | Role document updateTime |
|---|---|---|---|---|
| 1 | 1797266578159 | 1797266578127 | 1797266578161 | 1797266578162 |
| 2 | 1797266620383 | 1797266620341 | 1797266620385 | 1797266620386 |

Field timestamp của role có thể sớm hơn field task trong khi **document version cho thấy task được ghi trước role change**. Đây là bằng chứng cụ thể về oracle kiểm thử không phù hợp, không phải bằng chứng action đã ghi sau khi mất quyền.

Firestore định nghĩa server value REQUEST_TIME theo thời điểm server xử lý request, còn document updateTime là metadata lần cập nhật document. Tham chiếu: [Firestore RPC ServerValue](https://docs.cloud.google.com/firestore/docs/reference/rpc/google.firestore.v1beta1), [Firestore DocumentSnapshot metadata](https://github.com/googleapis/nodejs-firestore/blob/main/types/firestore.d.ts).

## Sửa gì

- Các assertion thứ tự ở Workspace downgrade/revoke/archive và Group Chat revoke/archive dùng document updateTime sau cuộc đua, thay cho các timestamp field nghiệp vụ.
- Vẫn kiểm tác vụ commit trước thay đổi quyền; nếu commit metadata cho thấy ngược lại thì test phải thất bại.
- Các yêu cầu mới sau downgrade/revoke vẫn phải bị từ chối; dữ liệu không bị ghi khi authority read thất bại. Giữ transaction/revision/idempotency assertions.
- Không sửa Workspace/Group Chat authorization, Rules hoặc policy; chỉ sửa cách đo thứ tự của các test đang có.

Lượt test lặp riêng không thay cho full verification cuối. Manifest cuối phải tham chiếu lượt chạy đủ suite với code digest trước/sau khớp. Log lỗi ban đầu được giữ nguyên, không ghi đè thành kết quả đạt.

Phạm vi: emulator local và dữ liệu tổng hợp. Không suy ra distributed/cloud acceptance hoặc mọi lịch cạnh tranh có key khác nhau đều được giải quyết.

## Cách ly cache của browser harness

Một lượt khóa tiếp theo có Group Chat browser trang trắng trước khi xuất hiện composer, không có pageerror/auth failure. Các Vite fixture servers chạy song song trước đó dùng cache mặc định chung ở node_modules/.vite; log ghi re-optimizing vì config khác nhau. Workspace browser và Group Chat browser hiện đặt cacheDir riêng trong thư mục fixture của từng run, để không invalidation module của server kiểm thử khác. Không đổi cấu hình Vite hoặc UI của ứng dụng.

Đây là biện pháp cách ly harness; chưa dùng riêng việc đổi cacheDir để kết luận mọi nguyên nhân trang trắng đã được chứng minh. Lượt đầy đủ sau sửa phải thực sự đạt. Các báo cáo thất bại trước đó vẫn được giữ, không tự retry vô hạn hoặc coi test lỗi là PASS.
