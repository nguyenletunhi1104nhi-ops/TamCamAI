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
  return [
    ...tasks.filter(item => (item.startDate || item.deadline) === iso).map(item => ({ ...item, sourceType: "task" })),
    ...events.filter(item => item.startDate <= iso && (item.endDate || item.startDate) >= iso).map(item => ({
      ...item, sourceType: "calendarEvent", originalEvent: item,
      startTime: item.startDate === iso ? item.startTime : "00:00",
      endTime: (item.endDate || item.startDate) === iso ? item.endTime : "24:00",
    })),
  ].sort((a, b) => String(a.startTime || "24:00").localeCompare(b.startTime || "24:00"));
}

export function initialCalendarScroll(start, count, tasks = [], events = []) {
  const dates = calendarDays(start, count).map(toIsoDate);
  const times = [...tasks, ...events].filter(item => dates.includes(item.startDate))
    .map(item => item.startTime).filter(time => /^\d{2}:\d{2}$/.test(time || ""))
    .map(time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3)));
  return Math.max(0, Math.min(420, ...times.map(time => time - 60)));
}
