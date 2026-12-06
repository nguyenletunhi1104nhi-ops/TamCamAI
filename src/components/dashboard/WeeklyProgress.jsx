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
    <div className="ui-panel">
      <div className="flex items-start justify-between mb-5">
        <div>
          <h2 className="text-lg font-semibold">📈 Tiến độ tuần này</h2>
          <p className="text-gray-500 mt-2">
            Bạn đã hoàn thành {completedTotal}/{summary.eligible.length} task
          </p>
        </div>
        <span className="text-pink-500 font-bold text-xl">{percent}%</span>
      </div>

      <div className="h-[220px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <defs>
              <linearGradient id="weeklyPink" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0%" stopColor="#f472b6" />
                <stop offset="100%" stopColor="#ec4899" />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#ffe4ef" vertical={false} />
            <XAxis dataKey="day" axisLine={false} tickLine={false} />
            <YAxis allowDecimals={false} axisLine={false} tickLine={false} />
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
      {undated > 0 && <p className="mt-2 text-xs text-gray-500">{undated} công việc chưa có ngày hoàn thành, không đưa vào biểu đồ.</p>}
    </div>
  );
}

export default WeeklyProgress;
