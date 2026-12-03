import { useEffect, useRef, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";

import { db } from "../firebase/firebase";
import { useAuthUser } from "../hooks/useAuthUser";
import {
  showDailyTaskSummaryNotification,
  showScheduleConflictNotification,
  showTaskNotification,
  showUnscheduledTasksNotification,
} from "../services/notificationService";
import {
  detectScheduleConflicts,
  getEffectiveTaskDate,
  getReminderMinutes,
  getTaskDateTime,
  getUnscheduledTasks,
  isTaskActive,
  toIsoDate,
} from "../utils/scheduleUtils";

function rememberNotification(notifiedSet, key) {
  notifiedSet.add(key);
  try {
    localStorage.setItem("tamcam-notified-tasks", JSON.stringify(Array.from(notifiedSet)));
  } catch { /* Notifications still work when browser storage is unavailable. */ }
}

function loadNotifiedTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem("tamcam-notified-tasks") || "[]");
    return new Set(Array.isArray(saved) ? saved : []);
  } catch {
    return new Set();
  }
}

function NotificationManager() {
  const user = useAuthUser();
  const [permission, setPermission] = useState(() =>
    "Notification" in window ? Notification.permission : "unsupported"
  );
  const tasksRef = useRef([]);
  const notifiedTasksRef = useRef(loadNotifiedTasks());

  useEffect(() => {
    let disposed = false;
    let permissionStatus;
    const refresh = () => setPermission("Notification" in window ? Notification.permission : "unsupported");
    window.addEventListener("focus", refresh);
    window.addEventListener("tamcam-notification-permission", refresh);
    document.addEventListener("visibilitychange", refresh);
    navigator.permissions?.query({ name: "notifications" }).then((status) => {
      if (disposed) return;
      permissionStatus = status;
      permissionStatus.addEventListener("change", refresh);
      refresh();
    }).catch(() => {});
    return () => {
      disposed = true;
      window.removeEventListener("focus", refresh);
      window.removeEventListener("tamcam-notification-permission", refresh);
      document.removeEventListener("visibilitychange", refresh);
      permissionStatus?.removeEventListener("change", refresh);
    };
  }, []);

  useEffect(() => {
    tasksRef.current = [];
    if (!user || permission !== "granted") return;
    let active = true;
    let unsubscribe = () => {};
    let timer = null;

    function startNotificationWatcher() {
      const tasksQuery = query(
        collection(db, "tasks"),
        where("userId", "==", user.uid)
      );

      unsubscribe = onSnapshot(tasksQuery, (snapshot) => {
        if (!active) return;
        const today = new Date();
        const todayIso = toIsoDate(today);

        tasksRef.current = snapshot.docs.map((taskDoc) => ({
          ...taskDoc.data(),
          id: taskDoc.id,
        }));

        const todayTasks = tasksRef.current
          .filter(isTaskActive)
          .filter((task) => getEffectiveTaskDate(task, today) === todayIso)
          .sort((first, second) =>
            String(first.startTime || "23:59").localeCompare(
              String(second.startTime || "23:59")
            )
          );

        const summaryKey = ["daily-summary", user.uid, todayIso].join("-");

        if (todayTasks.length > 0 && !notifiedTasksRef.current.has(summaryKey)) {
          showDailyTaskSummaryNotification(todayTasks);
          rememberNotification(notifiedTasksRef.current, summaryKey);
        }

        const conflicts = detectScheduleConflicts(tasksRef.current, { today });
        const conflictKey = ["daily-conflicts", user.uid, todayIso].join("-");

        if (conflicts.length > 0 && !notifiedTasksRef.current.has(conflictKey)) {
          showScheduleConflictNotification(conflicts);
          rememberNotification(notifiedTasksRef.current, conflictKey);
        }

        const unscheduledTasks = getUnscheduledTasks(tasksRef.current);
        const unscheduledKey = ["daily-unscheduled", user.uid, todayIso].join("-");

        if (
          unscheduledTasks.length > 0 &&
          !notifiedTasksRef.current.has(unscheduledKey)
        ) {
          showUnscheduledTasksNotification(unscheduledTasks);
          rememberNotification(notifiedTasksRef.current, unscheduledKey);
        }
      }, () => { tasksRef.current = []; });

      timer = setInterval(() => {
        const now = new Date();

        tasksRef.current.forEach((task) => {
          if (!isTaskActive(task) || !task.startTime) {
            return;
          }

          const reminderMinutes = getReminderMinutes(task.reminder);

          if (reminderMinutes === null) {
            return;
          }

          const taskDateTime = getTaskDateTime(task, now);
          if (!taskDateTime) {
            return;
          }

          const diff = (taskDateTime.getTime() - now.getTime()) / 60000;
          const notificationKey = [
            user.uid,
            task.id,
            getEffectiveTaskDate(task, now),
            task.startTime,
            task.reminder,
          ].join("-");

          if (
            diff >= 0 &&
            diff <= reminderMinutes &&
            !notifiedTasksRef.current.has(notificationKey)
          ) {
            showTaskNotification(task);
            rememberNotification(notifiedTasksRef.current, notificationKey);
          }
        });
      }, 5000);
    }

    startNotificationWatcher();

    return () => {
      active = false;
      tasksRef.current = [];
      unsubscribe();
      if (timer) {
        clearInterval(timer);
      }
    };
  }, [user, permission]);

  return null;
}

export default NotificationManager;
