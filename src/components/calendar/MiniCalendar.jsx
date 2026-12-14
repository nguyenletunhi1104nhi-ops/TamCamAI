import { useState } from "react";
import { toIsoDate } from "../../utils/scheduleUtils";
const days = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
export default function MiniCalendar({ selectedDate, onSelectDate }) {
  const [offset, setOffset] = useState(0);
  const month = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + offset, 1);
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const today = toIsoDate(new Date());
  return (
    <section aria-label="Lịch tháng" className="ui-panel">
      <div className="flex items-center justify-between mb-4">
        <button type="button" aria-label="Tháng trước" onClick={() => setOffset((value) => value - 1)} className="rounded-lg px-3 py-2 hover:bg-pink-50">‹</button>
        <h3 className="font-bold capitalize">{month.toLocaleDateString("vi-VN", { month: "long", year: "numeric" })}</h3>
        <button type="button" aria-label="Tháng sau" onClick={() => setOffset((value) => value + 1)} className="rounded-lg px-3 py-2 hover:bg-pink-50">›</button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-sm font-medium text-gray-600 mb-2">{days.map((day) => <div key={day}>{day}</div>)}</div>
      <div className="grid grid-cols-7 gap-1 text-center text-sm">
        {Array.from({ length: month.getDay() }, (_, index) => <div key={`empty-${index}`} />)}
        {Array.from({ length: count }, (_, index) => {
          const date = new Date(month.getFullYear(), month.getMonth(), index + 1);
          const iso = toIsoDate(date);
          const selected = iso === toIsoDate(selectedDate);
          return <button type="button" key={iso} aria-label={`Chọn ngày ${iso}`} aria-pressed={selected} aria-current={iso === today ? "date" : undefined}
            onClick={() => { setOffset(0); onSelectDate(date); }}
            className={`w-full max-w-9 aspect-square mx-auto rounded-full hover:ring-2 hover:ring-pink-200 ${selected ? "bg-pink-500 text-white font-bold" : iso === today ? "border border-pink-400 text-pink-600" : "text-gray-700 hover:bg-pink-50"}`}>{index + 1}</button>;
        })}
      </div>
    </section>
  );
}
