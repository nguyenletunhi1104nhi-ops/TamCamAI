function wallParts(date, timeZone) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date);
  const get = type => parts.find(part => part.type === type).value;
  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}` };
}

export function zonedInstant(date, time, timeZone) {
  const target = Date.parse(`${date}T${time}:00Z`);
  if (!Number.isFinite(target)) return null;
  let instant = target;
  for (let i = 0; i < 4; i++) {
    const parts = wallParts(new Date(instant), timeZone);
    const delta = target - Date.parse(`${parts.date}T${parts.time}:00Z`);
    if (!delta) return new Date(instant);
    instant += delta;
  }
  return null; // A nonexistent DST wall time is not silently invented.
}

export function eventDisplayRange(event, timeZone) {
  const range = { startDate: event.startDate, endDate: event.endDate || event.startDate, startTime: event.startTime, endTime: event.endTime };
  if (event.allDay || !event.timezone || !event.startTime) return range;
  try {
    const start = zonedInstant(range.startDate, range.startTime, event.timezone);
    const end = range.endTime && zonedInstant(range.endDate, range.endTime, event.timezone);
    if (!start) return range;
    const first = wallParts(start, timeZone);
    const last = end ? wallParts(end, timeZone) : first;
    return { startDate: first.date, startTime: first.time, endDate: last.date, endTime: end ? last.time : "" };
  } catch { return range; } // Legacy documents may have an invalid timezone identifier.
}

