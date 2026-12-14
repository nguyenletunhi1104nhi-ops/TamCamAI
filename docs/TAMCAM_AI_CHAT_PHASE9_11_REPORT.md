# AI Chat — Phase 9, 10 và 11

Đợt kiểm thử local thực hiện ngày 06/12/2026. Sau đó đã phát hành theo yêu cầu người dùng; xem [biên bản deployment](TAMCAM_AI_PHASES_DEPLOYMENT_20261206.md) để biết commit, phạm vi và kiểm chứng Production.

- [Phase 9: hiệu năng, context, chi phí và số liệu đo](TAMCAM_AI_CHAT_PHASE9_PERFORMANCE.md).
- [Phase 10: authentication, authorization, rate limit và giới hạn kiểm chứng](TAMCAM_AI_CHAT_PHASE10_SECURITY.md).
- [Phase 11: dataset, kết quả kiểm thử và đánh giá LLM thật](TAMCAM_AI_CHAT_PHASE11_QUALITY.md).

Đã sửa các lỗi routing được phát hiện khi gọi GPT‑4o thật, bổ sung token/latency/context metrics, giới hạn request và xác thực token chặt hơn. Có 63 tình huống deterministic đạt và 55 test backend đạt. Batch live cuối nhận 16 phản hồi, trong đó 12 request thực gọi OpenAI; không phải toàn bộ câu trả lời đều từ model.

Chưa xác nhận Production E2E hoặc thực thi Firestore Rules bằng emulator. Các chỉ số chất lượng ngữ nghĩa vẫn cần chấm độc lập; không tuyên bố AI chính xác 100% hay an toàn tuyệt đối.
