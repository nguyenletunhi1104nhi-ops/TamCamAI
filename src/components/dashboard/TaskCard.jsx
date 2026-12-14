import { StatusBadge, PriorityBadge } from "../ui/TaskBadges";
import { uiLabel } from "../../utils/uiLabels";
import { Link } from "react-router-dom";
import { BookOpen, CalendarDays } from "lucide-react";
import { isTaskCompleted } from "../../utils/taskState";

function TaskCard({ id, title, subject, deadline, priority, status, progress = 0 }) {
  const displayProgress = isTaskCompleted({ status }) ? 100 : Math.min(100, Math.max(0, Number(progress) || 0));
  return <Link to={`/task/${encodeURIComponent(id)}`} aria-label={`Mở chi tiết công việc ${title}`} className="dashboard-task">
    <span className="dashboard-task-icon" aria-hidden="true"><BookOpen size={18} /></span>
    <div className="dashboard-task-body">
      <h3 className="dashboard-task-title">{title}</h3>
      <p className="dashboard-task-category">{uiLabel(subject) || "Chưa phân loại"}</p>
    </div>
    <span className="dashboard-task-progress" role="progressbar" aria-label={`Tiến độ ${title}`} aria-valuenow={displayProgress} aria-valuemin={0} aria-valuemax={100}>{displayProgress}%</span>
    <div className="dashboard-task-meta">
      <span className="dashboard-task-date"><CalendarDays size={14} aria-hidden="true" />{deadline || "Chưa có hạn hoàn thành"}</span>
      <PriorityBadge priority={priority} />
      <StatusBadge task={{ status }} />
    </div>
  </Link>;
}
export default TaskCard;
