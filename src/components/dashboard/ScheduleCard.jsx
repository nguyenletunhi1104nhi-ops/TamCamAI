import { useState } from "react";
import { Link } from "react-router-dom";
import { useUserCalendarEvents } from "../../hooks/useUserCalendarEvents";
import { localDateKey } from "../../utils/taskState";
import { dailySchedule } from "../../utils/dailySchedule";
import CalendarEventDialog from "../calendar/CalendarEventDialog";

function ScheduleCard({ tasks = [] }) {
  const { events, loading, error, retry } = useUserCalendarEvents();
  const [editingEventId, setEditingEventId] = useState(null);
  const editingEvent = events.find(event => event.id === editingEventId);
  const schedules = dailySchedule(localDateKey(), tasks, events, { scheduledOnly: true });
  const itemClass = "flex w-full items-center gap-3 rounded-xl border border-pink-100 p-3 text-left hover:bg-pink-50 focus-visible:outline-2 focus-visible:outline-pink-500";

  return (
    <div className="ui-panel"><div className="mb-5 flex items-center justify-between"><h2 className="text-lg font-semibold">📅 Lịch hôm nay</h2><Link className="text-sm text-pink-500" to="/calendar">Xem lịch</Link></div>
      {loading ? <p role="status" className="text-gray-500">Đang tải lịch hôm nay...</p>
        : error ? <div role="alert" className="text-sm text-red-600"><p>{error}</p><button type="button" onClick={retry} className="mt-2 font-semibold underline">Thử lại</button></div>
        : schedules.length === 0 ? <div className="rounded-xl bg-pink-50 p-4 text-sm text-gray-500">Hôm nay chưa có lịch.</div>
        : <div className="space-y-3">{schedules.map(item => {
          const content = <>
            <span className="shrink-0 text-sm font-medium text-pink-600">{item.allDay ? "Cả ngày" : item.startTime}</span>
            <div className="min-w-0 flex-1">
              <p className="break-words font-medium">{item.title}</p>
              <p className="mt-1 text-xs text-gray-500">{item.sourceType === "task" ? "Công việc" : "Sự kiện"}{!item.allDay && ` • ${item.startTime}${item.endTime ? ` - ${item.endTime}` : " - Chưa có giờ kết thúc"}`}</p>
            </div>
          </>;
          return item.sourceType === "task"
            ? <Link key={`task:${item.id}`} to={`/task/${encodeURIComponent(item.id)}`} className={itemClass}>{content}</Link>
            : <button key={`event:${item.id}`} type="button" onClick={() => setEditingEventId(item.id)} aria-label={`Mở lịch ${item.title}`} className={itemClass}>{content}</button>;
        })}</div>}
      {editingEvent && <CalendarEventDialog event={editingEvent} onClose={() => setEditingEventId(null)} />}
    </div>
  );
}
export default ScheduleCard;
