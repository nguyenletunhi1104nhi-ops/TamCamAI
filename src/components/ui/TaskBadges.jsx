import { getTaskStatus, taskStatusLabel } from "../../utils/taskState";
import { uiLabel } from "../../utils/uiLabels";

export function StatusBadge({ task }) {
  return <span className={`ui-badge ui-badge--${getTaskStatus(task)}`}>{taskStatusLabel(task)}</span>;
}
export function PriorityBadge({ priority }) {
  const label = uiLabel(priority) || "Thấp";
  const tone = label === "Cao" ? "high" : label === "Trung bình" ? "medium" : label === "Thấp" ? "low" : "todo";
  return <span className={`ui-badge ui-badge--${tone}`}>{label}</span>;
}
