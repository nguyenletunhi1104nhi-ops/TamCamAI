import StateMessage from "../../components/ui/StateMessage";
import DashboardSection from "../../components/dashboard/DashboardSection";
import "./Dashboard.css";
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
    <div className="dashboard-page"><div className="dashboard-layout">
      <div className="dashboard-kpis">
        <StatsCard
          title="Tổng công việc"
          value={dashboardData.total}
          note={`${dashboardData.pending} công việc đang cần xử lý`}
          icon="total"
          tone="pink"
        />

        <StatsCard
          title="Đang chờ"
          value={dashboardData.pending}
          note={
            dashboardData.overdue > 0
              ? `${dashboardData.overdue} công việc đã quá hạn`
              : "Cần hoàn thành sớm"
          }
          icon="pending"
          tone="orange"
        />

        <StatsCard
          title="Hoàn thành"
          value={dashboardData.completed}
          note="công việc đã xử lý xong"
          icon="completed"
          tone="green"
        />

        <StatsCard
          title="Hạn hôm nay"
          value={dashboardData.today}
          note={
            dashboardData.unscheduled > 0
              ? `${dashboardData.unscheduled} công việc chưa có lịch`
              : "Đừng để lỡ hạn nhé"
          }
          icon="today"
          tone="purple"
        />
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-primary">
          <DashboardSection className="dashboard-upcoming" title="Công việc sắp tới" action={<Link to="/tasks">Xem tất cả</Link>}>
            {dashboardData.upcomingTasks.length === 0 ? (
              <div className="dashboard-empty">
                Hiện chưa có nhiệm vụ sắp tới.
              </div>
            ) : (
              <div className="dashboard-task-list">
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
          </DashboardSection>
          <WeeklyProgress tasks={tasks} />
        </div>
        <div className="dashboard-secondary">
          <ScheduleCard tasks={tasks} />
          <AISuggestionCard tasks={tasks} />
        </div>
      </div>
    </div></div>
  );
}

export default Dashboard;
