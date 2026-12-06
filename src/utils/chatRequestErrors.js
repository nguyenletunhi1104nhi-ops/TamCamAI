export class ChatRequestError extends Error {
  constructor(code, message, { retryable = true } = {}) {
    super(message); this.code = code; this.retryable = retryable;
  }
}
export function chatRequestError(error) {
  const code = error?.code === "INVALID_RESPONSE" ? "response_parsing" : error?.code === "AI_PROVIDER_UNAVAILABLE" ? "provider_unavailable" : error?.code || "";
  const status = error?.status;
  if (status === 401 || /^AUTH_|auth\/(?:id-token-expired|user-token-expired|invalid-user-token|user-disabled)/i.test(code)) return { code: "authentication", retryable: false, message: "Phiên đăng nhập đã hết hạn hoặc chưa được xác thực. Bạn hãy đăng nhập lại rồi thử gửi tin nhắn." };
  if (status === 403) return { code: "permission", retryable: false, message: "Chưa có quyền truy cập dữ liệu cần thiết. Chưa có thay đổi nào được xác nhận từ lượt phản hồi này." };
  if (status === 429 || /RATE_LIMIT|quota/i.test(code)) return { code: "rate_limit", retryable: true, message: "Dịch vụ đang giới hạn số yêu cầu. Bạn hãy chờ một lúc rồi bấm Thử lại." };
  if (/TIMEOUT|timed.out/i.test(code || error?.message || "")) return { code: "timeout", retryable: true, message: "Yêu cầu chờ quá lâu nên chưa nhận được phản hồi. Bạn có thể thử lại; tin nhắn đã gửi sẽ được giữ nguyên." };
  const messages = {
    response_parsing: "Chưa đọc được phản hồi từ dịch vụ. Bạn có thể thử lại cùng tin nhắn.",
    empty_response: "Dịch vụ chưa trả về nội dung phản hồi. Bạn có thể thử lại cùng tin nhắn.",
    context_retrieval: "Chưa lấy được dữ liệu liên quan nên chưa thể trả lời đầy đủ. Bạn hãy kiểm tra kết nối và thử lại.",
    database: "Chưa xác nhận được dữ liệu công việc hoặc lịch mới nhất. Bạn hãy chờ đồng bộ rồi thử lại.",
    provider_unavailable: "Dịch vụ AI chưa sẵn sàng trả lời. Bạn có thể thử lại sau.",
  };
  if (messages[code]) return { code, message: messages[code], retryable: code === "response_parsing" || error.retryable !== false };
  if (/NETWORK|network|fetch/i.test(code || error?.message || "")) return { code: "network", retryable: true, message: "Kết nối bị gián đoạn nên chưa nhận được phản hồi. Bạn có thể thử lại mà không gửi thêm một tin nhắn giống hệt." };
  return { code: "unknown", retryable: error?.retryable !== false, message: "Chưa xử lý được yêu cầu này. Tin nhắn vẫn được giữ lại; bạn có thể thử lại." };
}
