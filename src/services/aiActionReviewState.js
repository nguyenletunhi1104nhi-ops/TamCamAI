import { effectiveActionStatus } from "../utils/responseProvenance.js";

export const AI_ACTION_STATES = {
  DRAFT: "draft",
  PENDING_CONFIRMATION: "pending_confirmation",
  EDITING: "editing",
  CONFIRMED: "confirmed",
  EXECUTING: "executing",
  COMPLETED: "completed",
  DUPLICATE: "duplicate",
  FAILED: "failed",
  CALENDAR_CONFLICT: "calendar_conflict",
  VERIFICATION_FAILED: "verification_failed",
  EXECUTION_SUCCEEDED_AUDIT_FAILED: "execution_succeeded_audit_failed",
  CANCELLED: "cancelled",
};

const SERVER_SUCCESS_STATUSES = new Set([
  "completed",
  "created",
  "updated",
  "deleted",
]);

export function normalizeServerActionStatus(status) {
  const value = String(status || "").trim();

  if (SERVER_SUCCESS_STATUSES.has(value)) {
    return AI_ACTION_STATES.COMPLETED;
  }

  if (value === "duplicate") {
    return AI_ACTION_STATES.DUPLICATE;
  }

  if (value === "calendar_conflict") {
    return AI_ACTION_STATES.CALENDAR_CONFLICT;
  }

  if (value === "verification_failed") {
    return AI_ACTION_STATES.VERIFICATION_FAILED;
  }

  if (value === "execution_succeeded_audit_failed") {
    return AI_ACTION_STATES.EXECUTION_SUCCEEDED_AUDIT_FAILED;
  }

  if (value === "cancelled") {
    return AI_ACTION_STATES.CANCELLED;
  }

  if (value === "pending_confirmation" || value === "confirmation_required") {
    return AI_ACTION_STATES.PENDING_CONFIRMATION;
  }

  return AI_ACTION_STATES.FAILED;
}

export function isTerminalActionState(status) {
  return [
    AI_ACTION_STATES.COMPLETED,
    AI_ACTION_STATES.DUPLICATE,
    AI_ACTION_STATES.FAILED,
    AI_ACTION_STATES.CALENDAR_CONFLICT,
    AI_ACTION_STATES.VERIFICATION_FAILED,
    AI_ACTION_STATES.EXECUTION_SUCCEEDED_AUDIT_FAILED,
    AI_ACTION_STATES.CANCELLED,
  ].includes(status);
}

export function getActionVerb(actionType = "createTask") {
  const value = String(actionType || "").toLowerCase();

  if (value.includes("delete")) return "xóa";
  if (value.includes("update") || value.includes("complete") || value.includes("reopen")) {
    return "cập nhật";
  }

  return "tạo";
}

function getActionNoun(actionType = "createTask") {
  return String(actionType || "").toLowerCase().includes("calendar")
    ? "lịch"
    : "công việc";
}

export function getExecutingText(actionType = "createTask") {
  const verb = getActionVerb(actionType);
  const noun = getActionNoun(actionType);

  if (verb === "xóa") return `Đang xóa ${noun}...`;
  if (verb === "cập nhật") return `Đang cập nhật ${noun}...`;
  return `Đang tạo ${noun}...`;
}

export function getServerResultMessage({ actionType = "createTask", result = {}, taskTitle = "" } = {}) {
  const status = normalizeServerActionStatus(effectiveActionStatus(result));
  const noun = getActionNoun(actionType);
  const nounLabel = noun;
  const title = taskTitle ? `"${taskTitle}"` : `${nounLabel} này`;
  const verb = getActionVerb(actionType);

  if (status === AI_ACTION_STATES.COMPLETED) {
    if (verb === "xóa") return `Đã xóa ${nounLabel} ${title}.`;
    if (verb === "cập nhật") return `Đã cập nhật và xác minh ${nounLabel} ${title}.`;
    return `Đã tạo ${nounLabel} ${title} thành công.`;
  }

  if (status === AI_ACTION_STATES.DUPLICATE) {
    return `${noun === "lịch" ? "Lịch" : "Công việc"} ${title} đã tồn tại nên Tấm Cám không tạo thêm.`;
  }

  if (status === AI_ACTION_STATES.CALENDAR_CONFLICT) {
    return "Khung giờ này đang trùng với lịch khác. Bạn cần đổi ngày/giờ trước khi lưu.";
  }

  if (status === AI_ACTION_STATES.VERIFICATION_FAILED) {
    return "Tấm Cám đã gửi thao tác nhưng chưa xác minh được kết quả, nên chưa xem là hoàn tất.";
  }

  if (status === AI_ACTION_STATES.EXECUTION_SUCCEEDED_AUDIT_FAILED) {
    return `${noun === "lịch" ? "Lịch" : "Công việc"} ${title} đã được xử lý, nhưng hệ thống chưa ghi nhận được nhật ký thao tác.`;
  }

  if (status === AI_ACTION_STATES.PENDING_CONFIRMATION) {
    return "Kiểm tra thông tin trước khi tạo.";
  }

  if (verb === "xóa") return `Chưa thể xóa ${nounLabel}.`;
  if (verb === "cập nhật") return `Chưa thể cập nhật ${nounLabel}.`;
  return `Chưa thể tạo ${nounLabel}.`;
}

export function createDraftActionReview({ actionType = "createTask", draft = null, resourceId = "", updatedFields = null } = {}) {
  return {
    actionType,
    draft,
    resourceId,
    updatedFields,
    state: AI_ACTION_STATES.DRAFT,
    result: null,
    error: "",
  };
}
