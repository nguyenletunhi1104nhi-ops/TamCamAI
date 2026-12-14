import DashboardSection from "./DashboardSection";
import { completionDateKey, completionSeries, summarizeTasks } from "../../utils/taskState";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

function WeeklyProgress({ tasks = [] }) {
  const summary = summarizeTasks(tasks);
  const completedTotal = summary.completed.length;
  const data = completionSeries(tasks);
  const percent = summary.completionRate;
  const undated = summary.completed.filter(task => !completionDateKey(task)).length;

  return (
    <DashboardSection className="dashboard-progress" title="Tiến độ tuần này" description={`Tổng thể: ${completedTotal}/${summary.eligible.length} công việc đã hoàn thành`} action={<span className="font-bold text-pink-700 text-xl">{percent}%</span>}>
      <div className="dashboard-chart">

        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 12, right: 18, bottom: 4, left: 0 }}>
            <defs>
              <linearGradient id="weeklyPink" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0%" stopColor="#f472b6" />
                <stop offset="100%" stopColor="#ec4899" />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#ffe4ef" vertical={false} />
            <XAxis dataKey="day" axisLine={false} tickLine={false} padding={{ left: 12, right: 12 }} tick={{ fontSize: 12 }} />
            <YAxis width={28} allowDecimals={false} axisLine={false} tickLine={false} />
            <Tooltip />
            <Line
              type="monotone"
              dataKey="tasks"
              stroke="url(#weeklyPink)"
              strokeWidth={3}
              dot={{ r: 5, fill: "#ec4899" }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="dashboard-chart-note">Theo ngày hoàn thành trong 7 ngày gần nhất.{undated > 0 && ` ${undated} công việc chưa có ngày hoàn thành, không đưa vào biểu đồ.`}</p>
    </DashboardSection>
  );
}

export default WeeklyProgress;
