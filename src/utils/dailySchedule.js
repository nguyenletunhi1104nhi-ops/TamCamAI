import { isTaskCancelled, getTaskStatus, taskDateKey } from "./taskState.js";

import { eventDisplayRange } from "./dateTime.js";
export { eventDisplayRange } from "./dateTime.js";

export function dailySchedule(date, tasks = [], events = [], { scheduledOnly = false, timeZone } = {}) {
  const validEvents = events.filter(event => !isTaskCancelled(event) && event.startDate && (event.allDay || event.startTime));
  const taskMap = new Map(tasks.map(task => [task.id, task]));
  const eventItems = validEvents.flatMap(event => {
    const linkedTask = taskMap.get(event.taskId);
    if (linkedTask && isTaskCancelled(linkedTask)) return [];
    const range = eventDisplayRange(event, timeZone);
    if (date < range.startDate || date > range.endDate) return [];
    // A timed event ending at midnight does not occupy the next day.
    if (!event.allDay && range.endDate > range.startDate && date === range.endDate && range.endTime === "00:00") return [];
    return [{ ...event, ...range, sourceType: "calendarEvent", originalEvent: event,
      status: linkedTask ? getTaskStatus(linkedTask) : event.status,
      completed: linkedTask ? getTaskStatus(linkedTask) === "completed" : event.completed,
      startTime: event.allDay ? "00:00" : date === range.startDate ? range.startTime : "00:00",
      endTime: event.allDay ? "24:00" : date === range.endDate ? range.endTime : "24:00" }];
  });
  // A linked event is authoritative even after rescheduling to a different day.
  const linkedIds = new Set(validEvents.map(event => event.taskId).filter(Boolean));
  const taskItems = tasks.flatMap(task => {
    if (isTaskCancelled(task) || linkedIds.has(task.id) || (scheduledOnly && !task.allDay && !task.startTime)) return [];
    const range = eventDisplayRange({ ...task, startDate: taskDateKey(task.startDate || task.deadline, timeZone), endDate: taskDateKey(task.endDate, timeZone) }, timeZone);
    if (!range.startDate || date < range.startDate || date > range.endDate) return [];
    if (!task.allDay && range.endDate > range.startDate && date === range.endDate && range.endTime === "00:00") return [];
    return [{ ...task, ...range, sourceType: "task", startTime: date === range.startDate ? range.startTime : "00:00" }];
  });
  return [...taskItems, ...eventItems].sort((a, b) => Number(Boolean(b.allDay)) - Number(Boolean(a.allDay)) ||
    String(a.startTime || "24:00").localeCompare(String(b.startTime || "24:00")) || String(a.title).localeCompare(String(b.title)));
}
