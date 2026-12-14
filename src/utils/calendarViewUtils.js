import { dailySchedule } from "./dailySchedule.js";
import { toIsoDate } from "./scheduleUtils";

export function calendarDays(start, count = 7) {
  return Array.from({ length: count }, (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index));
}

export function shiftCalendarDate(date, view, direction) {
  if (view === "month") {
    const target = new Date(date.getFullYear(), date.getMonth() + direction, 1);
    target.setDate(Math.min(date.getDate(), new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()));
    return target;
  }
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + direction * (view === "day" ? 1 : 7));
}

export function itemsForDate(date, tasks = [], events = []) {
  const iso = typeof date === "string" ? date : toIsoDate(date);
  return dailySchedule(iso, tasks, events);
}

export function initialCalendarScroll(start, count, tasks = [], events = []) {
  const dates = calendarDays(start, count).map(toIsoDate);
  const times = dates.flatMap(date => dailySchedule(date, tasks, events, { scheduledOnly: true }))
    .filter(item => !item.allDay).map(item => item.startTime).filter(time => /^\d{2}:\d{2}$/.test(time || ""))
    .map(time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3)));
  return Math.max(0, Math.min(420, ...times.map(time => time - 60)));
}
