export function getApiErrorKind(error) {
  const rawText = [
    error?.message,
    error?.code,
    error?.errorKind,
    error?.status,
    error?.details,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (
    rawText.includes("403") ||
    rawText.includes("permission-denied") ||
    rawText.includes("permission denied") ||
    rawText.includes("denied access")
  ) {
    return "permission-denied";
  }

  if (
    rawText.includes("429") ||
    rawText.includes("rate_limited") ||
    rawText.includes("rate-limited") ||
    rawText.includes("quota") ||
    rawText.includes("rate limit") ||
    rawText.includes("rate-limit")
  ) {
    return "quota-or-rate-limit";
  }

  if (
    rawText.includes("failed to fetch") ||
    rawText.includes("fetch failed") ||
    rawText.includes("econnrefused") ||
    rawText.includes("networkerror") ||
    rawText.includes("network_error") ||
    rawText.includes("request_timeout") ||
    rawText.includes("request-timeout")
  ) {
    return "network";
  }

  return "unknown";
}

export function createFriendlyChatErrorMessage(error) {
  const kind = getApiErrorKind(error);
  if (kind === "permission-denied") return "Dịch vụ AI chưa sẵn sàng phục vụ yêu cầu này. Bạn hãy thử lại sau hoặc liên hệ hỗ trợ.";
  if (kind === "quota-or-rate-limit") return "Dịch vụ AI đang tạm giới hạn số yêu cầu. Mình chỉ có thể hỗ trợ cơ bản bằng dữ liệu hiện có; bạn hãy thử lại sau.";
  if (kind === "network") return "Chưa kết nối được dịch vụ AI. Chưa có kết quả phân tích được xác nhận; bạn hãy kiểm tra kết nối và thử lại.";
  return "Chưa xử lý được yêu cầu này. Bạn hãy thử lại sau; hiện chưa có kết quả được xác nhận.";
}
