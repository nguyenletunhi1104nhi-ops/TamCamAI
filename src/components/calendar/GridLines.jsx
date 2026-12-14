import { toIsoDate } from "../../utils/scheduleUtils";

function GridLines({ currentWeek, dayCount = 7, onCreate }) {
  return (
    <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${dayCount}, minmax(0,1fr))` }}>
      {Array.from({ length: dayCount }).map((_, dayIndex) => (
        <div key={dayIndex} className="border-r border-gray-200">
          {Array.from({ length: 24 }).map((_, hourIndex) => {
            const date = new Date(currentWeek);
            date.setDate(date.getDate() + dayIndex);
            const iso = toIsoDate(date);
            const time = `${String(hourIndex).padStart(2, "0")}:00`;
            return <button
              type="button"
              key={hourIndex}
              aria-label={`Tạo lịch ${iso} ${time}`}
              onClick={() => onCreate(iso, time)}
              className="block w-full h-[60px] border-b border-pink-50 hover:bg-pink-50 focus-visible:bg-pink-100 focus-visible:outline-pink-400"
            />;
          })}
        </div>
      ))}
    </div>
  );
}

export default GridLines;
