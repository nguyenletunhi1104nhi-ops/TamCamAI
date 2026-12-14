import { isTaskActive, localDateKey, isTaskOverdue, taskOccursOn, taskPriorityRank } from "../../utils/taskState";
import { Link } from "react-router-dom";
import { AlertTriangle, CalendarPlus, CheckCircle2, Sparkles } from "lucide-react";
import DashboardSection from "./DashboardSection";

function buildInsight(tasks) {
  const today = localDateKey();
  const activeTasks = tasks.filter(isTaskActive);
  const overdueTasks = activeTasks
    .filter((task) => isTaskOverdue(task, today))
    .sort((first, second) => first.deadline.localeCompare(second.deadline));
  const todayTasks = activeTasks
    .filter((task) => taskOccursOn(task, today))
    .sort((first, second) => {
      const priorityDiff = taskPriorityRank(second) - taskPriorityRank(first);
      if (priorityDiff !== 0) return priorityDiff;
      return String(first.startTime || "23:59").localeCompare(
        String(second.startTime || "23:59")
      );
    });
  const unscheduledTasks = activeTasks.filter(
    (task) => !task.deadline && !task.startDate
  );
  const upcomingTasks = activeTasks
    .filter((task) => (task.deadline || task.startDate) > today)
    .sort((first, second) => {
      const dateDiff = (first.deadline || first.startDate).localeCompare(second.deadline || second.startDate);
      if (dateDiff !== 0) return dateDiff;
      return taskPriorityRank(second) - taskPriorityRank(first);
    });

  if (overdueTasks.length > 0) {
    return {
      tone: "risk",
      icon: AlertTriangle,
      title: "Có việc đang quá hạn",
      message: `Ưu tiên xử lý "${overdueTasks[0].title}" trước, vì đã quá hạn từ ${overdueTasks[0].deadline}.`,
      bullets: [
        `Quá hạn: ${overdueTasks.length} công việc`,
        todayTasks.length ? `Hôm nay còn ${todayTasks.length} công việc cần chú ý` : "Sau đó rà lại lịch hôm nay",
        unscheduledTasks.length ? `${unscheduledTasks.length} công việc chưa có lịch` : "Các công việc đều đã có ngày",
      ],
      actionLabel: "Xem công việc quá hạn",
      actionPath: "/tasks",
    };
  }

  if (todayTasks.length > 0) {
    return {
      tone: "today",
      icon: Sparkles,
      title: "Nên làm việc quan trọng nhất trước",
      message: `Bắt đầu với "${todayTasks[0].title}"${
        todayTasks[0].startTime ? ` lúc ${todayTasks[0].startTime}` : ""
      }. Đây là công việc đáng ưu tiên nhất hôm nay.`,
      bullets: [
        `Hôm nay có ${todayTasks.length} công việc`,
        todayTasks.some((task) => taskPriorityRank(task) === 3)
          ? "Có công việc ưu tiên cao"
          : "Chưa có công việc ưu tiên cao",
        unscheduledTasks.length ? `${unscheduledTasks.length} công việc chưa có lịch` : "Các công việc đều đã có ngày",
      ],
      actionLabel: "Mở lịch hôm nay",
      actionPath: "/calendar",
    };
  }

  if (unscheduledTasks.length > 0) {
    return {
      tone: "schedule",
      icon: CalendarPlus,
      title: "Có công việc chưa được xếp lịch",
      message: `Bạn nên xếp lịch cho "${unscheduledTasks[0].title}" để Tấm Cám nhắc đúng thời điểm.`,
      bullets: [
        `${unscheduledTasks.length} công việc chưa có ngày`,
        upcomingTasks.length
          ? `Hạn hoàn thành gần nhất: ${upcomingTasks[0].deadline || upcomingTasks[0].startDate}`
          : "Chưa có hạn hoàn thành gần",
        "Xếp lịch giúp Dashboard và Calendar chính xác hơn",
      ],
      actionLabel: "Xem danh sách công việc",
      actionPath: "/tasks",
    };
  }

  if (upcomingTasks.length > 0) {
    return {
      tone: "ready",
      icon: CheckCircle2,
      title: "Có công việc sắp đến hạn",
      message: `Bạn có thể chuẩn bị trước cho "${upcomingTasks[0].title}", hạn ${upcomingTasks[0].deadline || upcomingTasks[0].startDate}.`,
      bullets: [
        `Có ${upcomingTasks.length} công việc sắp tới`,
        "Nên làm trước phần khó hoặc cần nhiều thời gian",
        "Có thể hỏi AI để chia nhỏ checklist",
      ],
      actionLabel: "Chat với AI",
      actionPath: "/chat",
    };
  }

  if (activeTasks.length) return {
    icon: CalendarPlus,
    title: "Cần rà lại kế hoạch công việc",
    message: `Còn ${activeTasks.length} công việc đang chờ. Kiểm tra ngày bắt đầu và hạn hoàn thành để cập nhật kế hoạch.`,
    bullets: ["Chỉ dựa trên ngày và trạng thái đang lưu"],
    actionLabel: "Xem danh sách công việc", actionPath: "/tasks",
  };

  return {
    tone: "empty",
    icon: CheckCircle2,
    title: "Không còn công việc đang chờ",
    message: "Các công việc hiện có đã hoàn thành hoặc được hủy. Bạn có thể thêm kế hoạch mới khi cần.",
    bullets: [
      "Chưa có công việc đang chờ",
      "Có thể tạo công việc mới bằng ngôn ngữ tự nhiên",
      "Upload tài liệu để AI phân tích và gợi ý việc cần làm",
    ],
    actionLabel: "Tạo công việc mới",
    actionPath: "/create-task",
  };
}

function AISuggestionCard({ tasks = [], loading = false, error = "", onRetry }) {
  const insight = !loading && !error && tasks.length ? buildInsight(tasks) : null;
  const Icon = insight?.icon;
  return <DashboardSection className="dashboard-suggestions" title="Gợi ý công việc" description="Theo quy tắc từ dữ liệu công việc.">
    {loading ? <p role="status" className="dashboard-empty">Đang tải dữ liệu để gợi ý...</p>
      : error ? <div role="alert" className="dashboard-error"><p>Chưa thể tạo gợi ý vì dữ liệu chưa được đồng bộ.</p>{onRetry && <button type="button" onClick={onRetry}>Thử lại</button>}</div>
      : !insight ? <p className="dashboard-empty">Chưa có công việc để gợi ý. Thêm công việc đầu tiên để bắt đầu.</p>
      : <>
        <h3 className="dashboard-insight-title"><Icon size={18} aria-hidden="true" />{insight.title}</h3>
        <p className="dashboard-insight-message">{insight.message}</p>
        <details className="dashboard-insight-details"><summary>Xem thêm căn cứ</summary><ul>{[...new Set(insight.bullets)].map(bullet => <li key={bullet}>{bullet}</li>)}</ul></details>
      </>}
    <div className="dashboard-insight-actions">
      {!loading && !error && <Link to={insight?.actionPath || "/create-task"} className="ui-button ui-button--secondary">{insight?.actionLabel || "Tạo công việc đầu tiên"}</Link>}
      {insight?.actionPath !== "/chat" && <Link to="/chat" className="ui-button ui-button--primary">Hỏi AI về công việc</Link>}
    </div>
  </DashboardSection>;
}
export default AISuggestionCard;
