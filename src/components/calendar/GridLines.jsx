import { toIsoDate } from "../../utils/scheduleUtils";

function GridLines({ currentWeek, onCreate }) {
  return (
    <div className="absolute inset-0 grid grid-cols-7">
      {Array.from({ length: 7 }).map((_, dayIndex) => (
        <div key={dayIndex} className="border-r border-pink-100">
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
