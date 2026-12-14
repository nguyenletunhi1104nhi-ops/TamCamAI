import DashboardSection from "./DashboardSection";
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
  const itemClass = "dashboard-schedule-item";

  return (
    <DashboardSection className="dashboard-schedule" title="Lịch hôm nay" action={<Link to="/calendar">Xem lịch</Link>}>
      {loading ? <p role="status" className="text-gray-500">Đang tải lịch hôm nay...</p>
        : error ? <div role="alert" className="text-sm text-red-600"><p>{error}</p><button type="button" onClick={retry} className="mt-2 font-semibold underline">Thử lại</button></div>
        : schedules.length === 0 ? <div className="dashboard-empty">Hôm nay chưa có lịch.</div>
        : <div className="dashboard-schedule-list">{schedules.map(item => {
          const content = <>
            <span className="dashboard-schedule-time">{item.allDay ? "Cả ngày" : item.startTime}</span>
            <div className="min-w-0 flex-1">
              <p className="dashboard-schedule-title">{item.title}</p>
              <p className="dashboard-schedule-meta">{item.sourceType === "task" ? "Công việc" : "Sự kiện"}{!item.allDay && ` • ${item.startTime}${item.endTime ? ` - ${item.endTime}` : " - Chưa có giờ kết thúc"}`}</p>
            </div>
          </>;
          return item.sourceType === "task"
            ? <Link key={`task:${item.id}`} to={`/task/${encodeURIComponent(item.id)}`} className={itemClass}>{content}</Link>
            : <button key={`event:${item.id}`} type="button" onClick={() => setEditingEventId(item.id)} aria-label={`Mở lịch ${item.title}`} className={itemClass}>{content}</button>;
        })}</div>}
      {editingEvent && <CalendarEventDialog event={editingEvent} onClose={() => setEditingEventId(null)} />}
    </DashboardSection>
  );
}
export default ScheduleCard;
