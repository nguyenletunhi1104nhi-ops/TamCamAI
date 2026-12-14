# Nguồn phát hành và kế hoạch quay lui — đang chuẩn bị

14/12/2026. **Không thực thi deploy trong stabilization.** Kế hoạch này chưa phải phê duyệt phát hành.

## Nguồn hiện tại

| Thành phần | Bằng chứng hiện hành |
|---|---|
| Local | main, HEAD 579627deed39830c04b2a6f0b553a8dfa34ad1d9 + dirty tree; snapshot-before 434 tệp |
| Production Node/FastAPI | Cả hai latest deploy metadata live ở 6d0bdb748630b58d22033e16dac4118192ad3837 |
| Staging Node/FastAPI | Cả hai latest deploy metadata live ở 3f41b4444cfabc58cf6fb13b94c7bf74b2f2075b |
| Firebase alias local | .firebaserc mặc định tamcam---ai (Production); không chạy deploy dựa vào alias mặc định |
| Staging Hosting config local | firebase.staging.json trỏ site tamcam-ai-staging-20261206; public path artifacts/staging-deploy.local/web-build |
| Rules/index local | firestore.rules và firestore.indexes.json; chưa chứng nhận giống policy/index đang vận hành |
| Group flags | Frontend VITE_WORKSPACES_ENABLED/VITE_GROUP_CHAT_ENABLED và backend WORKSPACES_ENABLED/GROUP_CHAT_ENABLED chỉ bật khi bằng true; mặc định tắt trong source. Không đọc .env thật hoặc suy ra cloud flags từ examples |

Artifacts: `artifacts/stabilization/2026-12-14/baseline/manifest-before.json`, `source-before.zip`, `git-status.z`; metadata Render mới ở `render-readonly.json`. Snapshot Rules Production ngày 07/12 trong audit chỉ là lịch sử, không là current snapshot.

## Điều kiện lập release candidate

1. Đối chiếu mọi sửa đổi với snapshot trước stabilization; không đưa generated evidence, credential hoặc dữ liệu thật vào source package.
2. Lập manifest từng path + SHA256, package/lockfile và Python requirements; ghi rõ runtime dùng test, config public, flags, Rules/index digest, tool commands và raw results. SHA Git một mình không đủ khi worktree dirty.
3. Các security P0/P1 local phải có remediation/evidence hoặc quyết định residual risk được phê duyệt; không đánh dấu đã đóng vì audit endpoint reachable.
4. Build/lint/regression phải cùng source digest. Build an toàn với `envDir:false` hiện chỉ chứng minh compilation, không là deployment artifact đã cấu hình Staging. Không đổi model mặc định hoặc đưa key vào bundle.
5. Dựng gói source reviewable riêng từ file đã chọn, không reset/stash/clean working tree của người dùng. Chỉ đánh dấu candidate sau khi kiểm tra nội dung và đầy đủ manifest; trạng thái promotion vẫn PENDING APPROVAL.
6. Ghi project IDs, endpoint origins và Firebase token project expected cho Staging; không dùng dữ liệu/tài khoản Production. Cấu hình bí mật phải được kiểm theo hiện diện/quyền mà không đọc/in giá trị.

## Gate chưa qua

- Effective Staging/Production Firestore Rules, indexes và IAM hiện hành: chưa xác minh trong stabilization. Không dùng bản local hoặc snapshot 07/12 để kết luận cloud an toàn.
- Cloud ENV flags/config và endpoint auth/data flows: chưa xác minh. Metadata live không thay smoke test.
- Synthetic cloud flows, deployment rehearsal và live-provider evaluation: chưa chạy. Provider test cần ngân sách được duyệt; Rules/deploy/cloud mutation cần approval riêng.
- Group Chat và capability chưa nghiệm thu tiếp tục mặc định tắt. Không tự chuyển sang Phase 14A–20.

## Quay lui dự kiến

Trước phát hành, phải chốt manifest frontend/backend/Rules/index/config tương thích và bản artifact trước phát hành còn dùng được. Rollback là một thao tác có phê duyệt, chưa thực hiện trong đợt này.

- Source local: phục hồi chọn lọc đúng file từ snapshot sau khi đối chiếu mọi sửa đổi phát sinh; không giải nén đè toàn thư mục, không reset hoặc xóa tệp người dùng.
- Frontend/backend: dùng đúng artifact/SHA/config đã ghi trong manifest trước phát hành; kiểm tra auto-deploy settings sau rollback. Không giả định rollback backend sẽ hoàn tác dữ liệu hoặc email/job đã gửi.
- Group flags: tắt UI/API không thu hồi quyền Firestore đã cấp. Nếu cần thu hồi quyền đọc, phải có phương án canonical membership/Rules riêng được review; không blanket wildcard hoặc ghi đè toàn personal Rules.
- Dữ liệu: không migration/xóa group/personal records để rollback; giữ operation claims, receipts, retained chat và audit cần thiết. Không dùng backup cũ đè cập nhật hợp lệ.
- Sau rollback: xác minh auth, personal task/calendar/chat và denied group paths theo synthetic scope; ghi raw results. Chưa có rehearsal cloud thì ghi NOT VERIFIED.

## Gói bàn giao local

`scripts/stabilization-final-verification.mjs` khóa code digest trước và sau các lane local. Chỉ khi mọi lane đạt và digest không đổi, `scripts/stabilization-candidate.mjs <final-verification-ID>` mới cho đóng gói source candidate. Không có lệnh deploy, git commit, push hoặc đổi Rules trong hai runner này.

Candidate gồm source/config public/test/docs an toàn, npm locks, vendor SheetJS, exact tested Python constraints, manifest và bằng chứng. Mọi entry ZIP được đọc lại đối chiếu SHA256; source được kiểm lại trong lúc đóng gói. Secrets/generated artifacts và đường dẫn nhạy cảm bị loại trước khi đọc. Constraints Python dùng để khóa các phiên bản đã kiểm khi cài sạch sau này; không có nghĩa tự thêm toàn bộ dev dependencies vào runtime.

Pointer local `artifacts/stabilization/2026-12-14/candidate-current.json` chỉ tới gói đã tạo, manifest và archive verification. Trạng thái đúng là **LOCAL VERIFIED / PROMOTION BLOCKED**, không phải READY FOR PRODUCTION. Bản build envDir:false không phải gói frontend có config Staging hợp lệ. Fresh install/build trên hệ điều hành đích còn cần kiểm riêng; Windows local không thay chứng cứ Linux Render.

Staging public GET mới: Node root 200, FastAPI root 200 sau một lần timeout, health không đăng nhập 401. Hosting có hai connect timeout từ môi trường kiểm tra nên UNVERIFIED; không kết luận website sập. Bằng chứng `public-staging-1797265172880.json`. Không có token, cookie, mutation hoặc paid AI probe trong lượt này.

## Kế hoạch nghiệm thu Staging sau khi được cấp phép

1. Kiểm project IDs và token audience riêng cho Staging, effective Rules/index/IAM/flags theo metadata an toàn. Không đọc hoặc xuất key/token vào báo cáo. Không dùng alias Production mặc định.
2. Cài sạch theo lock/constraints trên runtime đích; build frontend bằng public Staging config được review. Backend keys chỉ ở backend. So sánh artifact digest với candidate.
3. Chạy luồng cá nhân bằng tài khoản tổng hợp: login/reopen, upload → retrieval/source QA → review/confirm → task/calendar → Dashboard/Analytics; kiểm foreign UID và source permission trước/sau revoke. Gọi provider thật chỉ sau khi chốt ngân sách.
4. Chỉ bật slice nhóm đã được duyệt trên Staging, kiểm create/invite/accept/assign/progress/revoke và chat/rejoin/tombstone/vault. Positive Group AI vẫn chưa hỗ trợ: phải deny trước model/database actions.
5. Fault/retry: mất kết nối sau commit, process restart, stale revision và duplicate operation; đối soát DB/UI/audit. Không tạo tài nguyên thật hoặc xóa dữ liệu người dùng để cleanup.
6. Chốt privacy intake/operator, review dữ liệu retained/backup/IAM, human self-review và independent review còn thiếu. Diễn tập rollback source/config/flags/Rules theo kế hoạch riêng; không tự hoàn tác dữ liệu bằng backup overwrite.

Các bước trên là kế hoạch, **chưa được thực thi cloud trong stabilization**. Chỉ local/emulator/synthetic browser đã chạy; cloud gates giữ BLOCKED cho đến khi có bằng chứng và phạm vi được duyệt.
