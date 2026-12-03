import { Link } from "react-router-dom";
import { isTaskActive, toIsoDate } from "../../utils/scheduleUtils";
export default function PriorityCard({ tasks = [], selectedDate }) {
  const iso = toIsoDate(selectedDate);
  const priorities = { Cao: 0, High: 0, "Trung bình": 1, Medium: 1, Thấp: 2, Low: 2 };
  const selected = tasks.filter((task) => isTaskActive(task) && (task.startDate || task.deadline) === iso)
    .sort((a, b) => (priorities[a.priority] ?? 2) - (priorities[b.priority] ?? 2) || String(a.startTime || "").localeCompare(b.startTime || ""));
  return (
    <section className="bg-white rounded-3xl border border-pink-100 p-5 shadow-sm">
      <h3 className="font-bold mb-4">{iso === toIsoDate(new Date()) ? "Ưu tiên hôm nay" : `Ưu tiên ngày ${selectedDate.toLocaleDateString("vi-VN")}`}</h3>
      <div className="space-y-3">
        {selected.slice(0, 3).map((task, index) => <Link key={task.id} to={`/task/${task.id}`} className="flex gap-3 rounded-lg p-1 text-sm text-gray-700 hover:bg-pink-50">
          <span className="w-6 h-6 shrink-0 rounded-full bg-pink-100 text-pink-500 flex items-center justify-center text-xs font-bold">{index + 1}</span>
          <span>{task.title}{task.startTime && <span className="block text-xs text-gray-500">{task.startTime}</span>}</span>
        </Link>)}
        {!selected.length && <p className="text-sm text-gray-500">Chưa có công việc cần làm trong ngày này.</p>}
      </div>
      <Link to="/tasks" className="mt-5 inline-block bg-pink-500 text-white px-5 py-2 rounded-xl text-sm">Xem tất cả công việc</Link>
    </section>
  );
}
