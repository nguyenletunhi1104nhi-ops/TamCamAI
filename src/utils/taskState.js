import { eventDisplayRange } from "./dateTime.js";
import statusPolicy from "../../ai-service/shared/task-status.json" with { type: "json" };
// Shared with Python; business values are independent of translated labels.
export const TASK_STATUS = { TODO: "todo", IN_PROGRESS: "in_progress", COMPLETED: "completed", CANCELLED: "cancelled" };
export const TASK_STATUS_LABELS = { todo: "Chưa bắt đầu", in_progress: "Đang thực hiện", completed: "Đã hoàn thành", cancelled: "Đã hủy" };

function normalize(value) {
  return String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").toLowerCase().replace(/[_-]/g, " ").replace(/\s+/g, " ").trim();
}

export function getTaskStatus(task = {}) {
  const status = normalize(task.status);
  // Cancellation takes precedence over a stale legacy completed flag.
  if (statusPolicy.cancelled.includes(status)) return TASK_STATUS.CANCELLED;
  if (task.completed === true || statusPolicy.completed.includes(status)) return TASK_STATUS.COMPLETED;
  if (statusPolicy.in_progress.includes(status)) return TASK_STATUS.IN_PROGRESS;
  return TASK_STATUS.TODO;
}

export const isTaskCompleted = task => getTaskStatus(task) === TASK_STATUS.COMPLETED;
export const isTaskCancelled = task => getTaskStatus(task) === TASK_STATUS.CANCELLED;
export const isTaskActive = task => !isTaskCompleted(task) && !isTaskCancelled(task);
export const taskPriorityRank = task => statusPolicy.priority[normalize(task?.priority || task?.necessity)] || 1;
export const taskStatusLabel = task => getTaskStatus(task) === TASK_STATUS.TODO && normalize(task?.status) === "pending" ? "Đang chờ" : TASK_STATUS_LABELS[getTaskStatus(task)];

export function localDateKey(value = new Date(), timeZone) {
  const date = toDate(value);
  if (!date) return "";
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  return ["year", "month", "day"].map(type => parts.find(part => part.type === type).value).join("-");
}

// Date-only fields are wall dates, never UTC instants. Preserve them across zones.
export function taskDateKey(value, timeZone) {
  if (!value) return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = toDate(value);
    return date && date.toISOString().slice(0, 10) === value ? value : "";
  }
  return localDateKey(value, timeZone);
}

export const isTaskOverdue = (task, today = localDateKey(), timeZone) =>
  isTaskActive(task) && Boolean(taskDateKey(task.deadline, timeZone)) && taskDateKey(task.deadline, timeZone) < today;

export function taskOccursOn(task, date, timeZone) {
  const range = eventDisplayRange({ ...task, startDate: taskDateKey(task.startDate, timeZone), endDate: taskDateKey(task.endDate, timeZone) }, timeZone);
  const start = range.startDate;
  const end = range.endDate || start;
  const endsAtMidnight = !task.allDay && end > start && date === end && range.endTime === "00:00";
  return Boolean((start && date >= start && date <= end && !endsAtMidnight) || taskDateKey(task.deadline, timeZone) === date);
}

export function rankActiveTasks(tasks, today = localDateKey(), timeZone) {
  return tasks.filter(isTaskActive).sort((a, b) =>
    Number(isTaskOverdue(b, today, timeZone)) - Number(isTaskOverdue(a, today, timeZone)) ||
    (isTaskOverdue(a, today, timeZone) ? taskDateKey(a.deadline, timeZone).localeCompare(taskDateKey(b.deadline, timeZone)) : 0) ||
    taskPriorityRank(b) - taskPriorityRank(a) ||
    (taskDateKey(a.deadline, timeZone) || "9999-12-31").localeCompare(taskDateKey(b.deadline, timeZone) || "9999-12-31") ||
    String(a.id || a.title).localeCompare(String(b.id || b.title)));
}

export function toDate(value) {
  if (value == null || value === "") return null;
  let date;
  if (typeof value.toDate === "function") date = value.toDate();
  else if (typeof value === "object" && Number.isFinite(value.seconds)) date = new Date(value.seconds * 1000 + (value.nanoseconds || 0) / 1e6);
  else date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function completionDateKey(task, timeZone) {
  // Never infer completion from deadline, startDate or updatedAt.
  return isTaskCompleted(task) && task.completedAt != null ? taskDateKey(task.completedAt, timeZone) : "";
}

export function summarizeTasks(tasks, today = localDateKey(), timeZone) {
  const completed = tasks.filter(isTaskCompleted);
  const active = tasks.filter(isTaskActive);
  const eligible = tasks.filter(task => !isTaskCancelled(task));
  return { completed, active, eligible, overdue: active.filter(task => isTaskOverdue(task, today, timeZone)),
    unscheduled: active.filter(task => !task.startDate && !task.deadline),
    completionRate: eligible.length ? Math.round(completed.length / eligible.length * 100) : 0 };
}

export function completionSeries(tasks, { now = new Date(), timeZone, days = 7 } = {}) {
  const today = localDateKey(now, timeZone);
  const [year, month, day] = today.split("-").map(Number);
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 1, day - days + 1 + index));
    const key = date.toISOString().slice(0, 10);
    return { date: key, day: ["CN", "T2", "T3", "T4", "T5", "T6", "T7"][date.getUTCDay()], tasks: tasks.filter(task => completionDateKey(task, timeZone) === key).length };
  });
}

// Only actual transitions create timestamps. Editing legacy completed tasks does not backfill dates.
export function taskLifecycleFields(previous = {}, changes = {}, timestamp) {
  const candidate = { ...previous, ...changes };
  if (Object.hasOwn(changes, "status")) candidate.completed = changes.completed === true;
  if (changes.completed === false && !Object.hasOwn(changes, "status")) candidate.status = TASK_STATUS.TODO;
  const status = getTaskStatus(candidate);
  const completed = status === TASK_STATUS.COMPLETED;
  return { status, completed, completedAt: completed ? (isTaskCompleted(previous) ? previous.completedAt ?? null : timestamp) : null };
}
