import { Link } from "react-router-dom";
import { calendarDays, itemsForDate } from "../../utils/calendarViewUtils";
import { toIsoDate } from "../../utils/scheduleUtils";

function CalendarItem({ item, onOpenEvent }) {
  const className = `calendar-date-item ${item.sourceType === "task" ? "calendar-date-item--task" : ""}`;
  const content = <><span className="calendar-date-item__time">{item.allDay ? "Cả ngày" : item.startTime || "Chưa đặt giờ"}</span><span className="truncate">{item.title || "Chưa đặt tên"}</span></>;
  return item.sourceType === "task"
    ? <Link className={className} to={`/task/${item.id}`} title={item.title}>{content}</Link>
    : <button type="button" className={className} onClick={() => onOpenEvent(item.originalEvent)} aria-label={`Mở lịch ${item.title}`}>{content}</button>;
}

export function MonthView({ selectedDate, tasks, events, onSelectDay, onCreate, onOpenEvent }) {
  const first = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
  const start = new Date(first.getFullYear(), first.getMonth(), 1 - first.getDay());
  const count = Math.ceil((first.getDay() + new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()) / 7) * 7;
  const today = toIsoDate(new Date());
  return <div className="overflow-x-auto"><div className="calendar-month-grid" aria-label="Lịch theo tháng">
    {["CN", "T2", "T3", "T4", "T5", "T6", "T7"].map(day => <div className="calendar-month-heading" key={day}>{day}</div>)}
    {calendarDays(start, count).map(date => {
      const iso = toIsoDate(date);
      const items = itemsForDate(date, tasks, events);
      return <div key={iso} className={`calendar-month-day ${date.getMonth() !== first.getMonth() ? "calendar-month-day--outside" : ""}`}>
        <div className="flex items-center justify-between mb-2">
          <button type="button" aria-label={`Xem ngày ${iso}`} aria-current={iso === today ? "date" : undefined} className="calendar-month-number" onClick={() => onSelectDay(date)}>{date.getDate()}</button>
          <button type="button" className="calendar-month-add" aria-label={`Tạo sự kiện ${iso}`} onClick={() => onCreate(iso, "08:00")}>+</button>
        </div>
        {items.length > 0 && <button type="button" className="calendar-month-count" onClick={() => onSelectDay(date)} aria-label={`${items.length} mục lịch ngày ${iso}`}>{items.length} lịch</button>}
        {items.slice(0, 2).map(item => <CalendarItem key={`${item.sourceType}:${item.id}`} item={item} onOpenEvent={onOpenEvent} />)}
        {items.length > 2 && <button type="button" className="calendar-month-more mt-2 text-sm font-semibold text-pink-700" onClick={() => onSelectDay(date)}>+{items.length - 2} mục · Xem ngày</button>}
      </div>;
    })}
  </div></div>;
}

export function AgendaView({ currentWeek, tasks, events, onCreate, onOpenEvent }) {
  const days = calendarDays(currentWeek).map(date => ({ date, items: itemsForDate(date, tasks, events) }));
  if (days.every(day => !day.items.length)) return <p className="p-6 text-gray-600" role="status">Không có công việc hoặc sự kiện phù hợp trong tuần này.</p>;
  return <div className="calendar-agenda p-5 space-y-5" aria-label="Danh sách lịch trong tuần">{days.filter(day => day.items.length > 0).map(({ date, items }) => <section key={toIsoDate(date)}>
    <div className="flex items-center justify-between gap-3 mb-2"><h3 className="font-semibold capitalize">{date.toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "numeric" })}</h3><button type="button" className="text-sm text-pink-700" onClick={() => onCreate(toIsoDate(date), "08:00")}>+ Sự kiện</button></div>
    {items.length ? items.map(item => <CalendarItem key={`${item.sourceType}:${item.id}`} item={item} onOpenEvent={onOpenEvent} />) : <p className="text-sm text-gray-600">Chưa có lịch.</p>}
  </section>)}</div>;
}
