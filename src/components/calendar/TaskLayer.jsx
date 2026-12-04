import TaskBlock from "./TaskBlock";
import { calendarDays } from "../../utils/calendarViewUtils";
import { toIsoDate } from "../../utils/scheduleUtils";

function getWeekEnd(currentWeek, dayCount = 7) {
  const weekEnd = new Date(currentWeek);
  weekEnd.setDate(weekEnd.getDate() + dayCount - 1);
  weekEnd.setHours(23, 59, 59, 999);

  return weekEnd;
}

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

  const weekStart = new Date(currentWeek);
  weekStart.setHours(0, 0, 0, 0);

  const weekEnd = getWeekEnd(currentWeek, dayCount);

  const dateKeys = calendarDays(currentWeek, dayCount).map(toIsoDate);
  const taskEvents = tasks
    .filter((task) => {
      if (!task.startDate || !task.startTime) {
        return false;
      }

      const [year, month, day] = task.startDate
        .split("-")
        .map(Number);

      const taskDate = new Date(year, month - 1, day);
      taskDate.setHours(0, 0, 0, 0);

      return taskDate >= weekStart && taskDate <= weekEnd;
    })
    .map((task) => ({
      id: task.id,
      title: task.title,
      description: task.description,
      day: dateKeys.indexOf(task.startDate),
      start: task.startTime,
      end: task.endTime || addOneHour(task.startTime),
      priority: task.priority,
      status: task.status,
      category: task.category,
      sourceType: "task",
    }));
  const standaloneEvents = calendarEvents.flatMap((event) => {
    if (!event.startDate || !event.startTime) return [];
    return Array.from({ length: dayCount }, (_, day) => {
      const date = new Date(currentWeek);
      date.setDate(date.getDate() + day);
      const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      if (iso < event.startDate || iso > (event.endDate || event.startDate)) return null;
      return {
      id: event.id,
      viewKey: `${event.id}:${iso}`,
      title: event.title,
      description: event.description,
      day,
      start: iso === event.startDate ? event.startTime : "00:00",
      end: iso === (event.endDate || event.startDate) ? event.endTime || addOneHour(event.startTime) : "24:00",
      priority: event.priority,
      status: event.status,
      category: event.category,
      sourceType: "calendarEvent",
      taskId: event.taskId,
      originalEvent: event,
      };
    }).filter(Boolean);
  });
  const positionedEvents = markOverlaps([...taskEvents, ...standaloneEvents]);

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
