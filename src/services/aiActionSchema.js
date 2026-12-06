import { validateTaskForExecution, stableStringify } from "./aiActionRuntimeCore.js";
import { isValidIsoDate, isValidTime, validateCalendarEvent, normalizeCalendarEventDraft } from "../utils/internalCalendarUtils.js";
import { TASK_STATUS } from "../utils/taskState.js";

export const ACTION_TYPES = Object.freeze(["createTask", "updateTask", "deleteTask", "createCalendarEvent", "updateCalendarEvent", "deleteCalendarEvent"]);
export const TASK_ACTION_FIELDS = ["title", "description", "category", "type", "domain", "difficulty", "necessity", "priority", "startDate", "endDate", "deadline", "startTime", "endTime", "estimate", "reminder", "recurrence", "assignee", "status", "completed", "checklist", "suggestedSteps", "timezone", "allDay", "durationMinutes"];
export const EVENT_ACTION_FIELDS = ["title", "description", "startDate", "endDate", "startTime", "endTime", "allDay", "category", "priority", "status", "taskId", "recurrence", "timezone"];
export const isActionObject = value => value !== null && typeof value === "object" && !Array.isArray(value) && [Object.prototype, null].includes(Object.getPrototypeOf(value));
export const pickActionFields = (value, fields) => Object.fromEntries(fields.filter(key => Object.hasOwn(value || {}, key) && value[key] !== undefined).map(key => [key, value[key]]));

// Shared structural validation; authorization and merged-record validation remain on the server.
export function validateActionArguments(actionType, args) {
  const errors = [];
  if (!ACTION_TYPES.includes(actionType)) return { ok: false, errors: ["Hành động này chưa được hỗ trợ."] };
  if (!isActionObject(args)) return { ok: false, errors: ["Dữ liệu hành động phải là một đối tượng."] };
  const calendar = actionType.includes("Calendar"), create = actionType.startsWith("create"), remove = actionType.startsWith("delete");
  const idKey = calendar ? "eventId" : "taskId";
  if (!create && (typeof args[idKey] !== "string" || !args[idKey] || args[idKey].length > 128 || args[idKey].includes("/"))) errors.push("Thiếu mã công việc hoặc sự kiện hợp lệ.");
  if (remove) return { ok: !errors.length, errors };
  const payload = create ? args[calendar ? "event" : "task"] || args : args.updatedFields;
  if (!isActionObject(payload)) return { ok: false, errors: [...errors, "Nội dung thay đổi không hợp lệ."] };
  const fields = calendar ? EVENT_ACTION_FIELDS : TASK_ACTION_FIELDS;
  const selected = pickActionFields(payload, fields);
  if (!Object.keys(selected).length) errors.push("Không có thay đổi hợp lệ.");
  for (const [key, value] of Object.entries(selected)) {
    if (value === null && ["taskId", "recurrence"].includes(key)) continue;
    if (["completed", "allDay"].includes(key)) { if (typeof value !== "boolean") errors.push(`${key}: cần giá trị đúng/sai.`); }
    else if (key === "durationMinutes") { if (!Number.isFinite(value) || value < 0 || value > 10080) errors.push("Thời lượng không hợp lệ."); }
    else if (["checklist", "suggestedSteps"].includes(key)) {
      if (!Array.isArray(value) || value.length > 100 || value.some(item => typeof item === "string" ? item.length > 500 : !isActionObject(item) || typeof item.title !== "string" || item.title.length > 500 || (item.completed !== undefined && typeof item.completed !== "boolean"))) errors.push("Checklist không hợp lệ hoặc quá dài.");
    } else if (typeof value !== "string" || value.length > (key === "description" ? 5000 : key === "title" ? (calendar ? 160 : 90) : 200)) errors.push(`${key}: giá trị không hợp lệ hoặc quá dài.`);
  }
  if (errors.length) return { ok: false, errors: [...new Set(errors)], payload: selected };
  for (const key of ["startDate", "endDate", "deadline"]) if (selected[key] && !isValidIsoDate(selected[key])) errors.push("Ngày không hợp lệ, cần định dạng YYYY-MM-DD.");
  for (const key of ["startTime", "endTime"]) if (selected[key] && !isValidTime(selected[key])) errors.push("Giờ không hợp lệ, cần định dạng HH:mm.");
  if (selected.startDate && selected.deadline && selected.deadline < selected.startDate) errors.push("Hạn hoàn thành phải từ ngày bắt đầu trở đi.");
  if (!selected.allDay && selected.startTime && selected.endTime && (!selected.endDate || selected.endDate === selected.startDate) && selected.endTime <= selected.startTime) errors.push("Giờ kết thúc phải sau giờ bắt đầu hoặc cần đặt ngày kết thúc phù hợp.");
  if (selected.timezone) { try { new Intl.DateTimeFormat("vi", { timeZone: selected.timezone }); } catch { errors.push("Múi giờ không hợp lệ."); } }
  if (typeof selected.taskId === "string" && (selected.taskId.length > 128 || selected.taskId.includes("/"))) errors.push("Mã công việc liên kết không hợp lệ.");
  if (typeof selected.title === "string" && !selected.title.trim()) errors.push("Tiêu đề không được để trống.");
  if (create) {
    const validation = calendar ? validateCalendarEvent(selected) : validateTaskForExecution(selected);
    if (!validation.ok) errors.push(...validation.errors.map(error => ({
      "Missing task title.": "Cần nhập tiêu đề công việc.", "Task title is too long. Shorten it before creating.": "Tiêu đề công việc tối đa 90 ký tự.",
      "Invalid date. Expected YYYY-MM-DD.": "Ngày không hợp lệ.", "Invalid time. Expected HH:mm.": "Giờ không hợp lệ.",
      CALENDAR_TITLE_REQUIRED: "Cần nhập tên sự kiện.", INVALID_START_DATE: "Cần ngày bắt đầu hợp lệ.", INVALID_END_DATE: "Cần ngày kết thúc hợp lệ.",
      INVALID_START_TIME: "Cần giờ bắt đầu hợp lệ.", INVALID_END_TIME: "Cần giờ kết thúc hợp lệ.", INVALID_DURATION: "Thời điểm kết thúc phải sau bắt đầu.",
      DURATION_TOO_LONG: "Sự kiện quá dài; hãy chia thành các buổi phù hợp.", DURATION_TOO_SHORT: "Sự kiện cần dài ít nhất 5 phút.",
    })[error] || "Thông tin hành động chưa hợp lệ."));
  }
  return { ok: !errors.length, errors: [...new Set(errors)], payload: selected };
}

export function proposalsForMessage(message) {
  if (["error", "cancelled"].includes(message.requestStatus) || message.metadata?.responseType === "action_result") return [];
  if (Array.isArray(message.actionProposals)) return message.actionProposals.filter(item => isActionObject(item) && ACTION_TYPES.includes(item.actionType) &&
    typeof item.actionId === "string" && item.actionId.startsWith(`${message.id}:proposal:`) && isActionObject(item.payload)).slice(0, 24).map(item => ({ ...item,
      sourceMessageId: String(message.id), requiresConfirmation: true,
      executionStatus: ["completed", "duplicate", "execution_succeeded_audit_failed"].includes(item.executionStatus) && item.result?.verified !== true ? "verification_failed" : item.executionStatus || "pending_confirmation",
      validationErrors: Array.isArray(item.validationErrors) ? item.validationErrors.filter(error => typeof error === "string").slice(0, 20) : [],
      sources: Array.isArray(item.sources) ? item.sources.slice(0, 6) : [],
    }));
  const drafts = [];
  const items = value => Array.isArray(value) ? value.slice(0, 24) : [];
  const eventIdentity = payload => {
    const event = normalizeCalendarEventDraft(payload);
    return stableStringify([event.title.toLocaleLowerCase(), event.startDate, event.endDate, event.startTime, event.endTime, event.allDay, event.timezone, event.taskId]);
  };
  const add = (actionType, payload, targetId = "") => {
    if (!ACTION_TYPES.includes(actionType) || !isActionObject(payload)) return;
    const fields = actionType.includes("Calendar") ? EVENT_ACTION_FIELDS : TASK_ACTION_FIELDS;
    const clean = pickActionFields(payload, fields);
    if (actionType === "createCalendarEvent" && validateActionArguments(actionType, { event: clean }).ok &&
        drafts.some(item => item.actionType === actionType && validateActionArguments(actionType, { event: item.payload }).ok && eventIdentity(item.payload) === eventIdentity(clean))) return;
    if (drafts.some(item => item.actionType === actionType && item.targetId === targetId && stableStringify(item.payload) === stableStringify(clean))) return;
    const args = actionType.startsWith("create") ? { [actionType.includes("Calendar") ? "event" : "task"]: clean } : { [actionType.includes("Calendar") ? "eventId" : "taskId"]: targetId, updatedFields: clean };
    const validation = validateActionArguments(actionType, args);
    drafts.push({ actionId: `${message.id}:proposal:${drafts.length}`, actionType, payload: clean, targetId,
      sourceMessageId: String(message.id), requiresConfirmation: true, executionStatus: "pending_confirmation",
      validationErrors: validation.errors, sources: message.metadata?.sources || [] });
  };
  for (const task of items(message.suggestedTasks)) add("createTask", task);
  for (const event of items(message.calendarDrafts)) add("createCalendarEvent", event);
  const calendarPlan = message.calendarPlan?.events || items(message.structuredActions).find(item => item?.type === "CREATE_CALENDAR_EVENTS")?.payload?.events;
  for (const event of items(calendarPlan)) add("createCalendarEvent", event);
  const aliases = { CREATE_TASK: "createTask", UPDATE_TASK: "updateTask", DELETE_TASK: "deleteTask", CREATE_CALENDAR_EVENT: "createCalendarEvent", UPDATE_CALENDAR_EVENT: "updateCalendarEvent", DELETE_CALENDAR_EVENT: "deleteCalendarEvent" };
  for (const action of items(message.structuredActions).filter(isActionObject)) {
    const type = aliases[action.type || action.actionType] || action.actionType;
    const body = action.payload;
    if (!isActionObject(body)) continue;
    if (type === "createTask") add(type, body.task || body);
    else if (type === "createCalendarEvent") add(type, body.event || body);
    else if (ACTION_TYPES.includes(type)) add(type, body.updatedFields || {}, body.taskId || body.eventId || "");
  }
  if (message.mutationProposal) {
    const mutation = message.mutationProposal;
    const type = { UPDATE_TASK: "updateTask", COMPLETE_TASK: "updateTask", REOPEN_TASK: "updateTask", GENERATE_CHECKLIST: "updateTask", DELETE_TASK: "deleteTask", UPDATE_CALENDAR_EVENT: "updateCalendarEvent", DELETE_CALENDAR_EVENT: "deleteCalendarEvent" }[mutation.actionType] || mutation.actionType;
    const fields = mutation.updatedFields || (mutation.actionType === "COMPLETE_TASK" ? { status: TASK_STATUS.COMPLETED, completed: true } : mutation.actionType === "REOPEN_TASK" ? { status: TASK_STATUS.TODO, completed: false } : {});
    add(type, fields, mutation.taskId || mutation.eventId || "");
  }
  return drafts.slice(0, 24);
}
