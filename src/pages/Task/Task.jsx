import { isTaskActive, isTaskCompleted, taskStatusLabel, taskOccursOn, localDateKey } from "../../utils/taskState";
import { queryDateRange, shiftDate } from "../../utils/productivityContext.js";
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useUserTasks } from "../../hooks/useUserTasks";
import TaskSyncError from "../../components/task/TaskSyncError";

import TaskCard from "../../components/task/TaskCard";
import SearchBar from "../../components/task/SearchBar";
import FilterBar from "../../components/task/FilterBar";
import EmptyTask from "../../components/task/EmptyTask";

function Task() {
  const { tasks, loading, error, retry } = useUserTasks();
  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const location = useLocation();
  const highlightedTaskId = new URLSearchParams(location.search).get("highlightTaskId");

  useEffect(() => {
    if (loading || !highlightedTaskId) return undefined;

    const timer = setTimeout(() => {
      document
        .getElementById(`task-${highlightedTaskId}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);

    return () => clearTimeout(timer);
  }, [highlightedTaskId, loading, tasks]);

  const filteredTasks = useMemo(() => {
    const normalizedSearch = normalizeText(searchTerm);
    const todayIso = localDateKey();
    const week = queryDateRange("tuần này", todayIso);

    return tasks.filter((task) => {
      const taskDate = task.startDate || task.deadline || "";
      const searchable = normalizeText(
        [
          task.title,
          task.description,
          task.category,
          task.priority,
          task.status, taskStatusLabel(task),
          ...(task.checklist || []).map((item) => item.title || item),
          ...(task.suggestedSteps || []).map((item) => item.title || item),
        ].join(" ")
      );

      if (normalizedSearch && !searchable.includes(normalizedSearch)) {
        return false;
      }

      if (activeFilter === "today") {
        return isTaskActive(task) && taskOccursOn(task, todayIso);
      }

      if (activeFilter === "week") {
        if (!isTaskActive(task)) return false;
        for (let day = week.start; day <= week.end; day = shiftDate(day, 1)) if (taskOccursOn(task, day)) return true;
        return false;
      }

      if (activeFilter === "active") {
        return isTaskActive(task);
      }

      if (activeFilter === "completed") {
        return isTaskCompleted(task);
      }

      if (activeFilter === "high") {
        return ["cao", "high"].includes(normalizeText(task.priority));
      }

      if (activeFilter === "unscheduled") {
        return !taskDate;
      }

      return true;
    });
  }, [activeFilter, searchTerm, tasks]);

  if (loading) {
    return <p className="text-gray-500">Đang tải công việc...</p>;
  }

  if (error) return <TaskSyncError error={error} onRetry={retry} />;

  return (
    <div className="ui-stack">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-gray-500">
            Quản lý danh sách công việc, mô tả và danh sách bước của bạn
          </p>
        </div>

        <Link
          to="/create-task"
          className="ui-button ui-button--primary transition"
        >
          + Tạo Công việc
        </Link>
      </div>

      <SearchBar value={searchTerm} onChange={setSearchTerm} />
      <FilterBar activeFilter={activeFilter} onChange={setActiveFilter} />

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-gray-500">
        <span>
          Hiển thị {filteredTasks.length}/{tasks.length} công việc
        </span>
        {(searchTerm || activeFilter !== "all") && (
          <button
            type="button"
            onClick={() => {
              setSearchTerm("");
              setActiveFilter("all");
            }}
            className="font-semibold text-pink-500 hover:text-pink-600"
          >
            Xóa bộ lọc
          </button>
        )}
      </div>

      {tasks.length === 0 ? (
        <EmptyTask />
      ) : filteredTasks.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center text-gray-500">
          Không tìm thấy công việc phù hợp với bộ lọc hiện tại.
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {filteredTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              highlighted={task.id === highlightedTaskId}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function normalizeText(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/đ/g, "d")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export default Task;
