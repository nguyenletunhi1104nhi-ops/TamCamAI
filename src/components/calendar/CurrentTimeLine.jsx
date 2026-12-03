import { useEffect, useState } from "react";

function CurrentTimeLine({ currentWeek }) {
  const getCurrentTop = () => {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();

    return hours * 60 + minutes;
  };

  const [top, setTop] = useState(getCurrentTop());

  useEffect(() => {
    const interval = setInterval(() => {
      setTop(getCurrentTop());
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  const today = new Date();
  const end = new Date(currentWeek);
  end.setDate(end.getDate() + 7);
  if (today < currentWeek || today >= end) return null;

  return (
    <div
      className="absolute z-20 flex items-center pointer-events-none"
      style={{ top: `${top}px`, left: `${today.getDay() * 100 / 7}%`, width: `${100 / 7}%` }}
    >
      <div className="w-3 h-3 rounded-full bg-pink-500 -ml-[6px]" />
      <div className="h-[2px] flex-1 bg-pink-500" />
    </div>
  );
}

export default CurrentTimeLine;
