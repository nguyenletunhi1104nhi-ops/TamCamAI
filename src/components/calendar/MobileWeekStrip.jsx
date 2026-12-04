import { ChevronLeft, ChevronRight } from "lucide-react";
import { calendarDays } from "../../utils/calendarViewUtils";
import { toIsoDate } from "../../utils/scheduleUtils";

export default function MobileWeekStrip({ selectedDate, onSelectDate, onMoveWeek }) {
  const start = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
  start.setDate(start.getDate() - (start.getDay() + 6) % 7);
  const today = toIsoDate(new Date());
  return <div className="calendar-mobile-week" aria-label="Chọn ngày trong tuần">
    <button type="button" className="calendar-week-arrow" aria-label="Dải ngày: tuần trước" onClick={() => onMoveWeek(-1)}><ChevronLeft size={16} /></button>
    {calendarDays(start).map((date, index) => {
      const iso = toIsoDate(date);
      return <button type="button" key={iso} aria-label={`Chọn ngày trên dải ${iso}`} aria-pressed={iso === toIsoDate(selectedDate)} aria-current={iso === today ? "date" : undefined} onClick={() => onSelectDate(date)} className={index > 4 ? "calendar-week-weekend" : ""}>
        <span className="calendar-week-name">{["T2", "T3", "T4", "T5", "T6", "T7", "CN"][index]}</span>
        <span className="calendar-week-number">{date.getDate()}</span>
      </button>;
    })}
    <button type="button" className="calendar-week-arrow" aria-label="Dải ngày: tuần sau" onClick={() => onMoveWeek(1)}><ChevronRight size={16} /></button>
  </div>;
}
