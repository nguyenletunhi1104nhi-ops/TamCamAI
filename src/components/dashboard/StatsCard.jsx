import { CalendarDays, CheckCircle2, ClipboardList, Clock3 } from "lucide-react";
import Card from "../Card/Card";

const icons = { total: ClipboardList, pending: Clock3, completed: CheckCircle2, today: CalendarDays };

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
      <div className="dashboard-stat-main">
        <div
          className={`dashboard-stat-icon ${
            tones[tone] || tones.pink
          }`}
        >
          <Icon size={18} strokeWidth={1.8} />
        </div>

        <div className="dashboard-stat-number">
          <p>{title}</p>
          <h3>{value}</h3>
        </div>
      </div>

      <p className="dashboard-stat-note">
        {trend && <span className="text-green-500 font-semibold">{trend} </span>}
        {note}
      </p>
    </Card>
  );
}

export default StatsCard;
