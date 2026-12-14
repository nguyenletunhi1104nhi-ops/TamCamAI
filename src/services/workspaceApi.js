import { apiRequest, API_TIMEOUTS } from "./apiClient";
export const WORKSPACES_ENABLED = import.meta.env.VITE_WORKSPACES_ENABLED === "true";
export const GROUP_CHAT_ENABLED = import.meta.env.VITE_GROUP_CHAT_ENABLED === "true";
const base = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";
const messages = { REVISION_CONFLICT: "Dữ liệu đã thay đổi. Hãy tải lại trước khi tiếp tục.",
  RECIPIENT_NOT_VERIFIED: "Bạn cần xác minh đúng email nhận lời mời rồi làm mới trạng thái đăng nhập.",
  INVITATION_INVALID: "Lời mời không còn hợp lệ hoặc không dành cho tài khoản này.",
  FEATURE_NOT_SUPPORTED: "Không gian nhóm chưa được bật trên môi trường này.",
  IDENTITY_UNAVAILABLE: "Chưa kiểm tra được danh tính. Hãy thử lại sau.",
  WORKSPACE_ARCHIVED: "Nhóm đã lưu trữ và không nhận thay đổi mới.",
  FORBIDDEN: "Bạn không có quyền thực hiện thao tác này.",
  WORKSPACE_CAPACITY: "Nhóm đã đạt giới hạn 100 thành viên đang hoạt động.",
  ALREADY_MEMBER: "Bạn đã là thành viên của nhóm.",
  VALIDATION_ERROR: "Nội dung chưa hợp lệ. Hãy kiểm tra và thử lại.",
  MESSAGE_DELETED: "Tin nhắn đã bị xóa nên không thể chỉnh sửa.",
  DUPLICATE_REQUEST: "Mã thao tác đã được dùng cho nội dung khác. Hãy tải lại trước khi tiếp tục.",
  CHANNEL_UNAVAILABLE: "Kênh trò chuyện chưa sẵn sàng. Hãy thử kết nối lại.",
  READ_STATE_UNAVAILABLE: "Chưa cập nhật được mốc đã đọc. Hãy thử kết nối lại.",
  RESOURCE_NOT_FOUND: "Không tìm thấy dữ liệu hoặc bạn không còn quyền truy cập." };

export async function workspaceRequest(user, path = "", { signal, body } = {}) {
  if (!user?.uid) throw new Error("Bạn cần đăng nhập.");
  try {
    const authToken = await user.getIdToken();
    const { data } = await apiRequest(`${base}/api/workspaces${path}`, { method: body ? "POST" : "GET", signal,
      headers: { Authorization: `Bearer ${authToken}`, "Content-Type": "application/json" },
      ...(body ? { body: JSON.stringify(body) } : {}), timeoutMs: API_TIMEOUTS.MUTATION,
      source: "workspace", retryPolicy: { maxAttempts: 1 } });
    return data.result;
  } catch (error) {
    let code; try { code = JSON.parse(error.rawBody || "{}").error; } catch { /* Keep transport error. */ }
    if (/^auth\//.test(error.code || "")) error.status = 401;
    error.message = messages[code] || (error.status === 401 ? "Phiên đăng nhập không còn hợp lệ. Bạn hãy đăng nhập lại." :
      error.status === 429 ? "Bạn thao tác quá nhanh. Hãy chờ một lúc rồi thử lại." :
      error.code === "REQUEST_TIMEOUT" ? "Chưa nhận được xác nhận vì yêu cầu chờ quá lâu. Bạn có thể thử lại cùng thao tác." :
      error.code === "NETWORK_ERROR" ? "Kết nối bị gián đoạn. Nội dung vẫn được giữ để bạn thử lại." :
      "Chưa xác nhận được thao tác. Hãy kiểm tra kết nối, quyền truy cập rồi thử lại.");
    throw error;
  }
}
