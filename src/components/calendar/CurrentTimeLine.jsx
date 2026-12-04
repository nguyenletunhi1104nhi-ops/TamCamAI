import { useEffect, useState } from "react";
import { calendarDays } from "../../utils/calendarViewUtils";
import { toIsoDate } from "../../utils/scheduleUtils";

function CurrentTimeLine({ currentWeek, dayCount = 7 }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const refresh = () => setNow(new Date());
    const interval = setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    return () => { clearInterval(interval); document.removeEventListener("visibilitychange", refresh); };
  }, []);
  const index = calendarDays(currentWeek, dayCount).findIndex(date => toIsoDate(date) === toIsoDate(now));
  if (index < 0) return null;
  const time = now.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  return <div className="calendar-current-time absolute z-30 pointer-events-none border-t-2 border-pink-600" role="img" aria-label={`Giờ hiện tại ${time}`}
    style={{ top: now.getHours() * 60 + now.getMinutes(), left: `${index * 100 / dayCount}%`, width: `${100 / dayCount}%` }}>
    <span className="absolute -left-1 -top-[5px] h-2 w-2 rounded-full bg-pink-600" />
    <span className="calendar-now-label absolute right-1 bottom-1 rounded bg-white px-1 text-xs font-bold text-pink-700 shadow-sm">{time}</span>
  </div>;
}
export default CurrentTimeLine;