import { Link } from "react-router-dom";
import { dailySchedule } from "../../utils/dailySchedule";
import { calendarDays } from "../../utils/calendarViewUtils";
import { toIsoDate } from "../../utils/scheduleUtils";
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

  const allDayItems = calendarDays(currentWeek, dayCount).map(date => dailySchedule(toIsoDate(date), tasks, events).filter(item => item.allDay));
  return (
    <>
    {allDayItems.some(items => items.length) && <div className="grid border-y border-gray-200 bg-white" style={{ gridTemplateColumns: `64px repeat(${dayCount}, minmax(0, 1fr))` }} aria-label="Sự kiện cả ngày">
      <span className="p-2 text-xs text-gray-500">Cả ngày</span>
      {allDayItems.map((items, day) => <div key={day} className="min-w-0 p-1 space-y-1 border-l border-gray-200">{items.map(item => item.sourceType === "task"
        ? <Link key={`task:${item.id}`} to={`/task/${encodeURIComponent(item.id)}`} className="block truncate rounded bg-pink-50 px-2 py-1 text-xs text-pink-700">{item.title}</Link>
        : <button key={`event:${item.id}`} type="button" onClick={() => onOpenEvent(item.originalEvent)} className="block w-full truncate rounded bg-pink-50 px-2 py-1 text-left text-xs text-pink-700">{item.title}</button>)}</div>)}
    </div>}
    <div ref={bodyRef} className="relative overflow-y-auto" aria-label="Khung giờ lịch" data-calendar-scroll="true">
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
    </>
  );
}

export default CalendarBody;
