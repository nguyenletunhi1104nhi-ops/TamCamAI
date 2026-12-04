import { useEffect, useRef } from "react";
import TimeColumn from "./TimeColumn";
import GridLines from "./GridLines";
import TaskLayer from "./TaskLayer";
import CurrentTimeLine from "./CurrentTimeLine";
import { initialCalendarScroll } from "../../utils/calendarViewUtils";

function getMinutes(time) {
  const [hour, minute] = String(time || "08:00").split(":").map(Number);
  return hour * 60 + minute;
}

function CalendarBody({ tasks, events = [], currentWeek, dayCount = 7, highlightedTaskId, onCreate, onOpenEvent }) {
  const bodyRef = useRef(null);
  const initialScroll = useRef(initialCalendarScroll(currentWeek, dayCount, tasks, events));

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = initialScroll.current;
    }
  }, []);

  useEffect(() => {
    if (!bodyRef.current || !highlightedTaskId) return;

    const highlightedTask = tasks.find((task) => task.id === highlightedTaskId);
    if (!highlightedTask?.startTime) return;

    bodyRef.current.scrollTop = Math.max(getMinutes(highlightedTask.startTime) - 120, 0);
  }, [highlightedTaskId, tasks, currentWeek]);

  return (
    <div ref={bodyRef} className="relative h-[520px] overflow-y-auto" aria-label="Khung giờ lịch" data-calendar-scroll="true">
      <div className="relative min-h-[1440px] grid calendar-time-grid" style={{ "--calendar-days": dayCount }}>
        <TimeColumn />

        <div className="relative" style={{ gridColumn: `span ${dayCount}` }}>
          <GridLines currentWeek={currentWeek} dayCount={dayCount} onCreate={onCreate} />
          <TaskLayer
            tasks={tasks}
            events={events}
            currentWeek={currentWeek} dayCount={dayCount}
            highlightedTaskId={highlightedTaskId}
            onOpenEvent={onOpenEvent}
          />
          <CurrentTimeLine currentWeek={currentWeek} dayCount={dayCount} />
        </div>
      </div>
    </div>
  );
}

export default CalendarBody;
