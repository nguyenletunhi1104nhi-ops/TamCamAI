import { CalendarDays, CheckCircle2, ClipboardList, Clock3 } from "lucide-react";
import Card from "../Card/Card";

const icons = { "📋": ClipboardList, "⏰": Clock3, "✅": CheckCircle2, "🗓️": CalendarDays };

function StatsCard({ title, value, note, icon, tone = "pink", trend }) {
  const Icon = icons[icon] || ClipboardList;
  const tones = {
    pink: "bg-pink-100 text-pink-500",
    orange: "bg-orange-100 text-orange-500",
    green: "bg-green-100 text-green-500",
    purple: "bg-purple-100 text-purple-500",
  };

  return (
    <Card className="dashboard-stat">
      <div className="flex items-center justify-between gap-2">
        <div
          className={`w-8 h-8 sm:w-11 sm:h-11 shrink-0 rounded-lg sm:rounded-xl ${
            tones[tone] || tones.pink
          } flex items-center justify-center text-3xl`}
        >
          <Icon size={22} strokeWidth={1.8} />
        </div>

        <div className="text-right">
          <p className="text-xs sm:text-sm text-gray-600">{title}</p>
          <h3 className="text-2xl sm:text-3xl font-bold mt-1">{value}</h3>
        </div>
      </div>

      <p className="text-gray-600 text-xs sm:text-sm mt-2 sm:mt-5">
        {trend && <span className="text-green-500 font-semibold">{trend} </span>}
        {note}
      </p>
    </Card>
  );
}

export default StatsCard;
