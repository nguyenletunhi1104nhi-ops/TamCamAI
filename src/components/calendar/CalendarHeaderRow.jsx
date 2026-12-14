const dayLabels = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

import { toIsoDate } from "../../utils/scheduleUtils";

function CalendarHeaderRow({ currentWeek, dayCount = 7, selectedDate, onSelectDate }) {
  const today = new Date();

  const days = Array.from({ length: dayCount }, (_, index) => {
    const date = new Date(currentWeek);
    date.setDate(currentWeek.getDate() + index);

    const isToday =
      date.toDateString() === today.toDateString();

    return {
      label: dayLabels[date.getDay()],
      date: date.getDate(),
      active: isToday,
      value: date,
    };
  });

  return (
    <div className="grid bg-white border-b border-gray-200 calendar-time-grid calendar-day-heading" style={{ "--calendar-days": dayCount }}>
      <div className="h-[76px]" />

      {days.map((day) => (
        <div
          key={`${day.label}-${day.date}`}
          className="h-[76px] flex flex-col items-center justify-center"
        >
          <p className="text-sm text-gray-500">{day.label}</p>

          <button
            type="button"
            onClick={() => onSelectDate(day.value)}
            aria-label={`Xem ngày ${toIsoDate(day.value)}`}
            aria-pressed={toIsoDate(day.value) === toIsoDate(selectedDate)}
            className={
              day.active
                ? "mt-2 w-11 h-11 rounded-full bg-pink-500 text-white flex items-center justify-center font-bold"
                : "mt-2 w-11 h-11 rounded-full hover:bg-pink-50 aria-pressed:ring-2 aria-pressed:ring-pink-300 flex items-center justify-center text-lg font-bold text-gray-900"
            }
          >
            {day.date}
          </button>
        </div>
      ))}
    </div>
  );
}

export default CalendarHeaderRow;
