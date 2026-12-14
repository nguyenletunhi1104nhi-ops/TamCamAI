import { StatusBadge, PriorityBadge } from "../ui/TaskBadges";
import { uiLabel } from "../../utils/uiLabels";
import { Link } from "react-router-dom";
import { CalendarDays as FiCalendar, Flag as FiFlag, BookOpen as FiBookOpen } from "lucide-react";

function TaskCard({ task, highlighted = false }) {
  if (!task) return null;

  const checklist =
    task?.checklist?.length > 0
      ? task.checklist.map((item) => item.title || item)
      : (task?.suggestedSteps || []).map((item) => item.title || item);
  const completedChecklist = task?.checklist?.filter?.((item) => item.completed).length || 0;
  const totalChecklist = checklist.length;
  const scheduleText = [
    task.deadline || task.startDate || "Chưa có ngày",
    task.startTime,
  ]
    .filter(Boolean)
    .join(" • ");

  return (
    <Link
      to={`/task/${task.id}`}
      id={`task-${task.id}`}
      className={`block bg-white border rounded-2xl p-6 shadow-sm hover:shadow-md transition ${
        highlighted
          ? "border-pink-400 ring-4 ring-pink-100 shadow-lg"
          : "border-gray-200"
      }`}
    >
      <div className="flex flex-wrap justify-between items-start gap-3">
        <div className="min-w-[min(100%,180px)] flex-1">
          <h3
            className="line-clamp-2 text-xl font-bold leading-7 text-gray-900"
            title={task.title}
          >
            {task.title}
          </h3>
          <p className="mt-2 truncate text-gray-500" title={task.subject}>
            {uiLabel(task.subject || task.category) || "Công việc"}
          </p>
        </div>

        <StatusBadge task={task} />
      </div>

      {task.description && (
        <p className="mt-4 line-clamp-2 text-sm leading-6 text-gray-600">
          {task.description}
        </p>
      )}

      {totalChecklist > 0 && (
        <div className="mt-4 rounded-2xl bg-pink-50 px-4 py-3">
          <div className="mb-2 flex items-center justify-between gap-3 text-sm">
            <span className="font-semibold text-gray-700">Danh sách bước</span>
            <span className="text-pink-600 font-semibold">
              {completedChecklist}/{totalChecklist}
            </span>
          </div>
          <ul className="space-y-1 text-sm text-gray-600">
            {checklist.slice(0, 3).map((step, index) => (
              <li key={`${step}-${index}`} className="line-clamp-1">
                - {step}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-3 gap-4 mt-6 text-sm">
        <div className="flex min-w-0 items-center gap-2 text-gray-500">
          <FiCalendar className="shrink-0"  size={20} />
          <span className="truncate" title={scheduleText}>
            {scheduleText}
          </span>
        </div>

        <div className="flex min-w-0 items-center gap-2">
          <FiFlag className="shrink-0 text-gray-500"  size={20} />
          <PriorityBadge priority={task.priority} />
        </div>

        <div className="flex min-w-0 items-center gap-2 text-gray-500">
          <FiBookOpen className="shrink-0"  size={20} />
          <span className="truncate" title={task.category || task.subject}>
            {uiLabel(task.category || task.subject) || "Chung"}
          </span>
        </div>
      </div>
    </Link>
  );
}

export default TaskCard;
