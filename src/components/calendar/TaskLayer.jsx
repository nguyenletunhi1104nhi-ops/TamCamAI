import TaskBlock from "./TaskBlock";
import { calendarDays } from "../../utils/calendarViewUtils";
import { toIsoDate } from "../../utils/scheduleUtils";
import { dailySchedule } from "../../utils/dailySchedule";

function addOneHour(time) {
  const [hour, minute] = time.split(":").map(Number);
  const nextHour = Math.min(hour + 1, 23);

  return `${String(nextHour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function getMinutes(time) {
  const [hour, minute] = String(time || "00:00").split(":").map(Number);
  return hour * 60 + minute;
}

function markOverlaps(events) {
  const groupedByDay = events.reduce((groups, event) => {
    const dayEvents = groups.get(event.day) || [];
    dayEvents.push(event);
    groups.set(event.day, dayEvents);
    return groups;
  }, new Map());

  const positionedEvents = [];

  groupedByDay.forEach((dayEvents) => {
    const sortedEvents = [...dayEvents].sort(
      (first, second) => getMinutes(first.start) - getMinutes(second.start)
    );
    const clusters = [];

    sortedEvents.forEach((event) => {
      const start = getMinutes(event.start);
      const end = getMinutes(event.end);
      let targetCluster = clusters.find((cluster) => start < cluster.end);

      if (!targetCluster) {
        targetCluster = {
          end,
          events: [],
        };
        clusters.push(targetCluster);
      }

      targetCluster.end = Math.max(targetCluster.end, end);
      targetCluster.events.push(event);
    });

    clusters.forEach((cluster) => {
      const columns = [];
      const positionedCluster = [];

      cluster.events.forEach((event) => {
        const start = getMinutes(event.start);
        const end = getMinutes(event.end);
        let columnIndex = columns.findIndex((columnEnd) => columnEnd <= start);

        if (columnIndex === -1) {
          columnIndex = columns.length;
          columns.push(end);
        } else {
          columns[columnIndex] = end;
        }

        positionedCluster.push({
          ...event,
          overlapCount: columns.length,
          overlapIndex: columnIndex,
          hasConflict: cluster.events.length > 1,
        });
      });
      positionedEvents.push(...positionedCluster.map((event) => ({ ...event, overlapCount: columns.length })));
    });
  });

  return positionedEvents;
}

function TaskLayer({ tasks = [], events: calendarEvents = [], currentWeek, dayCount = 7, highlightedTaskId, onOpenEvent }) {
  if (!currentWeek) {
    return null;
  }

  const combined = calendarDays(currentWeek, dayCount).flatMap((date, day) =>
    dailySchedule(toIsoDate(date), tasks, calendarEvents, { scheduledOnly: true }).filter(item => !item.allDay).map(item => ({
      ...item, day, viewKey: `${item.sourceType}:${item.id}:${toIsoDate(date)}`,
      start: item.startTime,
      end: item.endTime || addOneHour(item.startTime),
    }))
  );
  const positionedEvents = markOverlaps(combined);

  return (
    <div className="absolute inset-0 pointer-events-none">
      {positionedEvents.map((event) => (
        <TaskBlock
          key={event.viewKey || event.id}
          event={event} dayCount={dayCount}
          highlighted={event.id === highlightedTaskId}
          onOpenEvent={onOpenEvent}
        />
      ))}
    </div>
  );
}

export default TaskLayer;
