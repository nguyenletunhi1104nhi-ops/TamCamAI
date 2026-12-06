import StateMessage from "../../components/ui/StateMessage";
import { localDateKey, summarizeTasks, isTaskCompleted, taskOccursOn } from "../../utils/taskState";
import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useUserTasks } from "../../hooks/useUserTasks";
import TaskSyncError from "../../components/task/TaskSyncError";

import StatsCard from "../../components/dashboard/StatsCard";
import TaskCard from "../../components/dashboard/TaskCard";
import ScheduleCard from "../../components/dashboard/ScheduleCard";
import AISuggestionCard from "../../components/dashboard/AISuggestionCard";
import WeeklyProgress from "../../components/dashboard/WeeklyProgress";

function Dashboard() {
  const { tasks, loading, error, retry } = useUserTasks();

  const dashboardData = useMemo(() => {
    const today = localDateKey();
    const summary = summarizeTasks(tasks, today);
    const completedTasks = summary.completed;
    const pendingTasks = summary.active;
    const todayTasks = pendingTasks.filter(
      (task) => taskOccursOn(task, today)
    );
    const overdueTasks = summary.overdue;
    const unscheduledTasks = summary.unscheduled;
    const upcomingTasks = [...pendingTasks]
      .filter((task) => task.deadline || task.startDate)
      .sort((taskA, taskB) =>
        String(taskA.deadline || taskA.startDate).localeCompare(
          String(taskB.deadline || taskB.startDate)
        )
      )
      .slice(0, 4);

    return {
      total: tasks.length,
      pending: pendingTasks.length,
      completed: completedTasks.length,
      today: todayTasks.length,
      overdue: overdueTasks.length,
      unscheduled: unscheduledTasks.length,
      upcomingTasks,
    };
  }, [tasks]);

  if (loading) {
    return (
      <div className="dashboard-page"><div className="dashboard-layout"><StateMessage variant="loading" title="Đang tải tổng quan..." /><AISuggestionCard loading /></div></div>
    );
  }

  if (error) return <div className="dashboard-page"><div className="dashboard-layout"><TaskSyncError error={error} onRetry={retry} /><AISuggestionCard error={error} onRetry={retry} /></div></div>;

  return (
    <div className="ui-stack">
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-6">
        <StatsCard
          title="Tổng task"
          value={dashboardData.total}
          note={`${dashboardData.pending} task đang cần xử lý`}
          icon="📋"
          tone="pink"
        />

        <StatsCard
          title="Đang chờ"
          value={dashboardData.pending}
          note={
            dashboardData.overdue > 0
              ? `${dashboardData.overdue} task đã quá hạn`
              : "Cần hoàn thành sớm"
          }
          icon="⏰"
          tone="orange"
        />

        <StatsCard
          title="Hoàn thành"
          value={dashboardData.completed}
          note="task đã xử lý xong"
          icon="✅"
          tone="green"
        />

        <StatsCard
          title="Hạn hôm nay"
          value={dashboardData.today}
          note={
            dashboardData.unscheduled > 0
              ? `${dashboardData.unscheduled} task chưa có lịch`
              : "Đừng để lỡ hạn nhé"
          }
          icon="🗓️"
          tone="purple"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          <div className="ui-panel">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold">Task sắp tới</h2>

              <Link to="/tasks" className="text-pink-500 font-semibold">
                Xem tất cả
              </Link>
            </div>

            {dashboardData.upcomingTasks.length === 0 ? (
              <div className="border border-dashed border-pink-200 bg-pink-50 rounded-2xl p-6 text-gray-500">
                Hiện chưa có nhiệm vụ sắp tới.
              </div>
            ) : (
              <div className="space-y-4">
                {dashboardData.upcomingTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    id={task.id}
                    title={task.title}
                    subject={task.category}
                    deadline={task.deadline || task.startDate}
                    priority={task.priority}
                    status={task.status}
                    progress={isTaskCompleted(task) ? 100 : task.progress || 0}
                  />
                ))}
              </div>
            )}
          </div>

          <WeeklyProgress tasks={tasks} />
        </div>

        <div className="space-y-6">
          <ScheduleCard tasks={tasks} />
          <AISuggestionCard tasks={tasks} />
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
