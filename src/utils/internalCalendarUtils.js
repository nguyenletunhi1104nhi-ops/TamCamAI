import { zonedInstant } from "./dateTime.js";
import { isTaskCancelled } from "./taskState.js";
export const DEFAULT_CALENDAR_TIMEZONE = "Asia/Ho_Chi_Minh";
export const DEFAULT_FREE_TIME_START = 8 * 60;
export const DEFAULT_FREE_TIME_END = 22 * 60;

export function toIsoDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function isValidIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return false;

  const [year, month, day] = String(value).split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

export function getExplicitIsoDate(message) {
  const match = String(message || "").match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (!match) return null;
  return isValidIsoDate(match[1]) ? match[1] : "";
}

export function isValidTime(value) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value || ""));
}

export function toMinutes(time) {
  if (!isValidTime(time)) return null;

  const [hour, minute] = String(time).split(":").map(Number);
  return hour * 60 + minute;
}

export function toTime(minutes) {
  const normalized = Math.max(0, Math.min(23 * 60 + 59, Number(minutes) || 0));
  const hour = Math.floor(normalized / 60);
  const minute = normalized % 60;

  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function addMinutes(time, minutesToAdd) {
  const start = toMinutes(time);
  if (start === null) return "";

  return toTime(start + minutesToAdd);
}

export function normalizeCalendarText(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/đ/g, "d")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function getCalendarEventRange(event) {
  const start = toMinutes(event?.startTime);
  const end = toMinutes(event?.endTime);

  if (start === null || end === null) return null;

  return {
    start,
    end,
    duration: end - start,
  };
}

export function validateCalendarEvent(event) {
  const errors = [];
  const title = String(event?.title || "").trim();
  const startDate = String(event?.startDate || "").trim();
  const endDate = String(event?.endDate || event?.startDate || "").trim();
  const startTime = String(event?.startTime || "").trim();
  const endTime = String(event?.endTime || "").trim();

  if (!title) errors.push("CALENDAR_TITLE_REQUIRED");
  if (!isValidIsoDate(startDate)) errors.push("INVALID_START_DATE");
  if (!isValidIsoDate(endDate)) errors.push("INVALID_END_DATE");
  if (!event?.allDay && !isValidTime(startTime)) errors.push("INVALID_START_TIME");
  if (!event?.allDay && !isValidTime(endTime)) errors.push("INVALID_END_TIME");
  if (isValidIsoDate(startDate) && isValidIsoDate(endDate) && endDate < startDate) errors.push("INVALID_DURATION");

  if (errors.length === 0 && !event?.allDay && startDate === endDate) {
    const start = toMinutes(startTime);
    const end = toMinutes(endTime);

    if (end <= start) errors.push("INVALID_DURATION");
    if (end - start > 16 * 60) errors.push("DURATION_TOO_LONG");
    if (end - start < 5) errors.push("DURATION_TOO_SHORT");
  }

  return {
    ok: errors.length === 0,
    errors,
  };
}

export function normalizeCalendarEventDraft(rawEvent = {}, userId = "") {
  const startDate = String(rawEvent.startDate || rawEvent.date || "").trim();
  const startTime = String(rawEvent.startTime || rawEvent.start || "").trim();
  const durationMinutes = Number(rawEvent.durationMinutes) || 60;
  const endTime = String(rawEvent.endTime || rawEvent.end || addMinutes(startTime, durationMinutes)).trim();
  const endDate = String(rawEvent.endDate || startDate).trim();

  return {
    title: String(rawEvent.title || "").trim(),
    description: String(rawEvent.description || "").trim(),
    startDate,
    endDate,
    startTime,
    endTime,
    allDay: Boolean(rawEvent.allDay),
    category: rawEvent.category || "Calendar",
    priority: rawEvent.priority || "Trung bình",
    status: rawEvent.status || "scheduled",
    source: rawEvent.source || "ai",
    taskId: rawEvent.taskId || null,
    recurrence: rawEvent.recurrence || null,
    timezone: rawEvent.timezone || DEFAULT_CALENDAR_TIMEZONE,
    userId,
  };
}

export function calendarEventsOverlap(firstEvent, secondEvent) {
  if (isTaskCancelled(firstEvent) || isTaskCancelled(secondEvent)) return false;
  const range = event => {
    const startDate = event?.startDate || event?.date;
    let endDate = event?.endDate || startDate;
    if (!isValidIsoDate(startDate) || !isValidIsoDate(endDate)) return null;
    if (event.allDay) endDate = new Date(Date.parse(`${endDate}T00:00:00Z`) + 86400000).toISOString().slice(0, 10);
    try {
      const start = zonedInstant(startDate, event.allDay ? "00:00" : event.startTime, event.timezone || DEFAULT_CALENDAR_TIMEZONE);
      const end = zonedInstant(endDate, event.allDay ? "00:00" : event.endTime, event.timezone || DEFAULT_CALENDAR_TIMEZONE);
      return start && end ? { start: start.getTime(), end: end.getTime() } : null;
    } catch { return null; }
  };
  const first = range(firstEvent), second = range(secondEvent);
  return Boolean(first && second && first.start < second.end && second.start < first.end);
}

export function checkCalendarConflict(candidateEvent, existingEvents = [], options = {}) {
  const excludeEventId = options.excludeEventId || candidateEvent?.id || "";
  const conflicts = existingEvents
    .filter((event) => event?.id !== excludeEventId)
    .filter((event) => calendarEventsOverlap(candidateEvent, event));

  return {
    hasConflict: conflicts.length > 0,
    conflicts,
  };
}

export function buildCalendarEventIdentity(userId, event) {
  return [
    userId,
    normalizeCalendarText(event?.title),
    event?.startDate || "",
    event?.startTime || "",
    event?.endDate || event?.startDate || "",
    event?.endTime || "",
  ].join("|");
}

export function isDuplicateCalendarEvent(candidateEvent, existingEvent, userId = "") {
  return (
    buildCalendarEventIdentity(userId, candidateEvent) ===
    buildCalendarEventIdentity(userId, existingEvent)
  );
}

export function mergeBusyRanges(events = []) {
  const ranges = events
    .map(getCalendarEventRange)
    .filter(Boolean)
    .sort((first, second) => first.start - second.start);
  const merged = [];

  for (const range of ranges) {
    const previous = merged[merged.length - 1];

    if (!previous || range.start > previous.end) {
      merged.push({ ...range });
    } else {
      previous.end = Math.max(previous.end, range.end);
      previous.duration = previous.end - previous.start;
    }
  }

  return merged;
}

export function findFreeTime({
  events = [],
  dates = [],
  durationMinutes = 60,
  workStart = DEFAULT_FREE_TIME_START,
  workEnd = DEFAULT_FREE_TIME_END,
  limit = 5,
} = {}) {
  const slots = [];

  for (const date of dates) {
    const dayEvents = events.filter((event) => event.startDate === date);
    const busyRanges = mergeBusyRanges(dayEvents);
    let cursor = workStart;

    for (const busy of busyRanges) {
      if (busy.start - cursor >= durationMinutes) {
        slots.push({
          startDate: date,
          endDate: date,
          startTime: toTime(cursor),
          endTime: toTime(cursor + durationMinutes),
        });
      }

      cursor = Math.max(cursor, busy.end);
    }

    if (workEnd - cursor >= durationMinutes) {
      slots.push({
        startDate: date,
        endDate: date,
        startTime: toTime(cursor),
        endTime: toTime(cursor + durationMinutes),
      });
    }

    if (slots.length >= limit) break;
  }

  return {
    slots: slots.slice(0, limit),
  };
}
