import { isTaskActive, toIsoDate } from "../../utils/scheduleUtils";
export default function ProgressCard({ tasks = [], selectedDate }) {
  const iso = toIsoDate(selectedDate);
  const selected = tasks.filter((task) => (task.startDate || task.deadline) === iso);
  const completed = selected.filter((task) => !isTaskActive(task)).length;
  const percent = selected.length ? Math.round(completed / selected.length * 100) : 0;
  return (
    <section className="bg-white rounded-3xl border border-pink-100 p-5 shadow-sm">
      <h3 className="font-bold mb-3">{iso === toIsoDate(new Date()) ? "Tiến độ hôm nay" : "Tiến độ ngày đã chọn"}</h3>
      <p className="text-3xl font-bold mb-3">{percent}%</p>
      <div role="progressbar" aria-label="Tiến độ công việc" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="w-full h-2 bg-pink-100 rounded-full overflow-hidden">
        <div className="h-full bg-pink-500 rounded-full" style={{ width: `${percent}%` }} />
      </div>
      <p className="text-sm text-gray-500 mt-3">{selected.length ? `${completed}/${selected.length} công việc đã hoàn thành` : "Chưa có công việc trong ngày này."}</p>
    </section>
  );
}
