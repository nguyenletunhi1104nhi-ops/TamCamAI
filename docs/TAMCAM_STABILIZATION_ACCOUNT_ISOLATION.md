# Tách dữ liệu khi đổi tài khoản

14/12/2026. Sửa local, không xóa hoặc migration dữ liệu cloud.

## Lỗi đã tái hiện

1. `useUserTasks` và `useUserCalendarEvents` dọn state trong passive effect. Khi chuyển trực tiếp Alice→Bob, lần layout commit đầu của Bob vẫn có thể thấy state Alice trước khi effect chạy. Test mới quan sát layout commit thay vì chỉ xem UI sau khi act đã flush hết effects. Raw failure: `personal-listener-before.log`, task title tổng hợp `ALICE_PRIVATE` xuất hiện trong commit Bob.
2. `ProtectedRoute` trước đó trả nguyên children cho mọi user đã đăng nhập. Component con có private local state vẫn có thể giữ state Alice khi user được thay trực tiếp thành Bob. Raw failure: `protected-scope-before.log`; không có dữ liệu người dùng thật trong test.

Đây là lỗi giữ state trên client, không phải bằng chứng database trả dữ liệu trái Rules. Tình huống thay account trực tiếp cần được bảo vệ cả khi không đi qua một lần logout/unmount rõ ràng.

## Bản sửa

- Hai hook lưu dataset cùng UID sở hữu. Nếu UID render khác UID của store, trả danh sách rỗng và loading ngay, không chờ passive cleanup và không báo empty-state như đã đồng bộ.
- Callback snapshot/error có active flag và scope guard. Setter task bị giữ từ account cũ không được sửa store của account mới. Scope ref cập nhật trong layout effect, không ghi ref khi render hoặc tắt lint rule.
- Subscription phụ thuộc UID và trạng thái khôi phục auth thay vì object user mới cùng UID. Cleanup unsubscribe giữ nguyên; không tạo listener thứ hai vì object identity đổi.
- `ProtectedRoute` đặt Fragment key theo UID. Khi UID đổi, toàn bộ private page state được remount, gồm chat/messages/documents/composer state có thể đã được copy khỏi hook. Cùng UID vẫn giữ trang; không đưa người dùng về Xin chào khi chỉ bấm điều hướng nội bộ.
- Giữ auth/Rules/backend ownership checks; UI isolation không thay authorization.

## Bằng chứng

- `personal-listener-final.log`: actual React hooks, first layout commit, old queued snapshots, stale task setter, logout và unsubscribe đều đạt. Dữ liệu Alice không xuất hiện ở bất kỳ commit Bob được quan sát.
- `protected-scope-after.log`: actual ProtectedRoute, state con được reset khi UID đổi, cùng UID không unmount, auth listener cleanup đúng.
- `dashboard-after-scoped-hooks.log` và `onboarding-after-scoped-hooks.log`: các luồng dữ liệu/trạng thái sẵn có vẫn đạt ở lượt targeted. Phải dùng full verification cuối cho source candidate.
- Native Chrome cache purge/reload/scope test vẫn kiểm riêng bốn UID-scoped keys, guest/legacy/auth key và không ghi cloud. Xóa cache local không phải logout hoặc xóa server history.

Phạm vi first-commit/route tests là actual React components với identity/data fixtures; không gọi đó là real Auth cloud E2E. Group Chat có suite browser riêng dùng Auth/Firestore emulator thật. Cloud account-switch/permission rehearsal vẫn là release gate.
