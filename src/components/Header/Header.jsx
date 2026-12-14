import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Bell, CalendarClock, ListTodo, Search, Menu } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";

import { db } from "../../firebase/firebase";
import { useAuthUser } from "../../hooks/useAuthUser";
import Button from "../Button/Button";
import {
  detectScheduleConflicts,
  getEffectiveTaskDate,
  getReminderMinutes,
  getTaskDateTime,
  getUnscheduledTasks,
  isTaskActive,
  toIsoDate,
} from "../../utils/scheduleUtils";

function buildNotificationItems(tasks, currentTime) {
  const todayIso = toIsoDate(currentTime);
  const activeTasks = tasks.filter(isTaskActive);
  const todayTasks = activeTasks
    .filter((task) => getEffectiveTaskDate(task, currentTime) === todayIso)
    .sort((first, second) =>
      String(first.startTime || "23:59").localeCompare(
        String(second.startTime || "23:59")
      )
    );
  const reminderItems = activeTasks
    .filter((task) => {
      const reminderMinutes = getReminderMinutes(task.reminder);
      const taskDateTime = getTaskDateTime(task);

      if (reminderMinutes === null || !taskDateTime) return false;

      const diffMinutes =
        (taskDateTime.getTime() - currentTime.getTime()) / 60000;

      return diffMinutes >= 0 && diffMinutes <= reminderMinutes;
    })
    .sort(
      (taskA, taskB) =>
        getTaskDateTime(taskA).getTime() - getTaskDateTime(taskB).getTime()
    );
  const conflictItems = detectScheduleConflicts(activeTasks, { today: currentTime });
  const unscheduledTasks = getUnscheduledTasks(activeTasks, 4);

  return [
    ...reminderItems.map((task) => ({
      id: `reminder-${task.id}`,
      type: "reminder",
      icon: Bell,
      title: task.title || "Công việc sắp đến giờ",
      message: `Sắp đến giờ lúc ${task.startTime || "trong ngày"}`,
      meta: getEffectiveTaskDate(task, currentTime),
      path: `/task/${task.id}`,
    })),
    ...conflictItems.slice(0, 4).map((conflict, index) => ({
      id: `conflict-${conflict.first.id}-${conflict.second.id}-${index}`,
      type: "conflict",
      icon: AlertTriangle,
      title: "Có lịch bị trùng",
      message: `${conflict.first.title || "Công việc 1"} trùng với ${
        conflict.second.title || "Công việc 2"
      }`,
      meta: `${conflict.first.effectiveDate} • ${
        conflict.first.startTime || "--:--"
      }`,
      path: "/calendar",
    })),
    ...unscheduledTasks.map((task) => ({
      id: `unscheduled-${task.id}`,
      type: "unscheduled",
      icon: ListTodo,
      title: task.title || "Công việc chưa có lịch",
      message: "Chưa có ngày/giờ, cần xếp lịch để không bị bỏ sót.",
      meta: task.priority || "Chưa xếp lịch",
      path: `/task/${task.id}`,
    })),
    ...(todayTasks.length > 0
      ? [
          {
            id: "today-summary",
            type: "summary",
            icon: CalendarClock,
            title: `Hôm nay có ${todayTasks.length} việc`,
            message: todayTasks
              .slice(0, 3)
              .map((task) => task.title)
              .filter(Boolean)
              .join(", "),
            meta: todayIso,
            path: "/tasks",
          },
        ]
      : []),
  ];
}
function Header({ onToggleMenu, menuOpen = false }) {
  const navigate = useNavigate();
  const user = useAuthUser();
  const location = useLocation();

  const [tasks, setTasks] = useState([]);
  const [openNotifications, setOpenNotifications] = useState(false);
  const [userName, setUserName] = useState("");
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setUserName(user?.displayName?.trim() || "");
    if (!user) return;
    return onSnapshot(doc(db, "users", user.uid), (snapshot) => {
      const profile = snapshot.data();
      setUserName(user.displayName?.trim() || profile?.fullName?.trim() || "");
    }, () => setUserName(user.displayName?.trim() || ""));
  }, [user]);

  useEffect(() => {
    setTasks([]);
    if (!user || location.pathname.startsWith("/workspaces")) return;
    return onSnapshot(
      query(collection(db, "tasks"), where("userId", "==", user.uid)),
      (snapshot) => setTasks(snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))),
      () => setTasks([])
    );
  }, [user, location.pathname]);

  const pageTitleMap = {
    "/": "Tổng quan",
    "/dashboard": "Tổng quan",
    "/tasks": "Công việc",
    "/calendar": "Lịch",
    "/upload": "Tài liệu",
    "/chat": "Trò chuyện AI",
    "/analytics": "Thống kê",
    "/profile": "Hồ sơ",
    "/settings": "Cài đặt",
    "/health": "Tình trạng hệ thống",
    "/create-task": "Tạo công việc",
  };

  const pageTitle = location.pathname.startsWith("/workspaces") ? "Nhóm học tập" : pageTitleMap[location.pathname] || (location.pathname.startsWith("/task/")
    ? location.pathname.endsWith("/edit") ? "Chỉnh sửa công việc" : "Chi tiết công việc"
    : location.pathname.includes("analysis") ? "Phân tích tài liệu" : "TamCam AI");

  const notifications = useMemo(() => {
    return buildNotificationItems(tasks, currentTime);
  }, [tasks, currentTime]);

  function handleOpenNotification(path) {
    setOpenNotifications(false);
    navigate(path);
  }

  const notificationTypeClass = {
    reminder: "bg-pink-100 text-pink-500",
    conflict: "bg-red-100 text-red-500",
    unscheduled: "bg-amber-100 text-amber-600",
    summary: "bg-emerald-100 text-emerald-600",
  };

  return (
    <header className="ui-panel app-header">
      <div className="app-header__leading flex min-w-0 items-center gap-3">
        {onToggleMenu && <Button id="app-menu-toggle" iconOnly variant="secondary" className="app-menu-toggle" aria-label="Mở menu" aria-expanded={menuOpen} aria-controls="app-navigation" onClick={onToggleMenu}><Menu size={20} /></Button>}
      <div className="min-w-0">
        <h1>{pageTitle}</h1>
        <p className="app-header__subtitle" style={location.pathname === "/calendar" ? { fontSize: 14, color: "#4b5563" } : undefined}>
          {userName ? `Chào ${userName}!` : "Chào bạn"}
        </p>
      </div>
      </div>

      <div className="app-header__actions flex items-center gap-3">
        {location.pathname !== "/calendar" && <Button to="/tasks" variant="secondary" className="app-header__search"><Search size={18} />Tìm công việc</Button>}

        <div className="relative">
          <button
            aria-label="Thông báo"
            aria-expanded={openNotifications}
            type="button"
            onClick={() => setOpenNotifications((currentValue) => !currentValue)}
            className="ui-button ui-button--secondary ui-button--icon relative"
          >
            <Bell size={22} />

            {notifications.length > 0 && (
              <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 bg-pink-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                {notifications.length > 9 ? "9+" : notifications.length}
              </span>
            )}
          </button>

          {openNotifications && (
            <div className="absolute right-0 top-[56px] w-[min(380px,calc(100vw-32px))] bg-white border border-gray-200 rounded-2xl shadow-xl overflow-hidden z-50">
              <div className="px-5 py-4 border-b border-gray-200">
                <h2 className="text-lg font-bold">Thông báo</h2>
                <p className="text-sm text-gray-500 mt-1">
                  Nhắc việc, trùng lịch và công việc cần xếp lịch
                </p>
              </div>

              <div className="max-h-[420px] overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-gray-500">
                    Chưa có thông báo mới.
                  </div>
                ) : (
                  notifications.map((task) => (
                    <button
                      type="button"
                      key={task.id}
                      onClick={() => handleOpenNotification(task.path)}
                      className="w-full text-left px-5 py-4 border-b border-pink-50 hover:bg-pink-50 transition"
                    >
                      <div className="flex gap-3">
                        <div
                          className={`w-10 h-10 flex-shrink-0 rounded-xl flex items-center justify-center ${
                            notificationTypeClass[task.type] ||
                            "bg-pink-100 text-pink-500"
                          }`}
                        >
                          <task.icon size={18} />
                        </div>

                        <div className="min-w-0">
                          <p className="font-semibold text-gray-900 truncate">
                            {task.title}
                          </p>
                          <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                            {task.message || "Bấm để xem chi tiết."}
                          </p>
                          <p className="text-xs text-pink-500 mt-2">
                            {task.meta}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate("/profile")}
          className="ui-button ui-button--secondary app-header__profile gap-3 py-1.5"
        >
          <div className="w-8 h-8 shrink-0 rounded-full bg-pink-100 text-pink-600 flex items-center justify-center font-bold">
            {userName ? userName.charAt(0).toUpperCase() : "U"}
          </div>
          <div className="min-w-0 text-left">
            <p className="font-semibold leading-5 truncate">{userName || "Bạn"}</p>
            <p className="text-xs text-gray-500">Hồ sơ cá nhân</p>
          </div>
        </button>
      </div>
    </header>
  );
}

export default Header;

