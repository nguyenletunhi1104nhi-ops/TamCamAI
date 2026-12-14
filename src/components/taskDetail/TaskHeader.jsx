import { StatusBadge, PriorityBadge } from "../ui/TaskBadges";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

function TaskHeader({ task }) {
  const navigate = useNavigate();

  return (
    <div className="border-b border-gray-200 pb-6">
      <button
        type="button"
        onClick={() => navigate("/tasks")}
        className="flex items-center gap-2 text-gray-500 hover:text-pink-500 mb-6"
      >
        <ArrowLeft size={20} />
        <span>Quay lại</span>
      </button>

      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-bold leading-tight">
            {task?.title || "Chưa có tiêu đề"}
          </h1>

          <p className="text-gray-500 mt-3 whitespace-pre-line leading-7">
            {task?.description || "Không có mô tả"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <PriorityBadge priority={task?.priority} />
          <StatusBadge task={task} />
        </div>
      </div>
    </div>
  );
}

export default TaskHeader;
