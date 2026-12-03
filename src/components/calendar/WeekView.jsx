import { useEffect, useMemo, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { collection, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { auth, db } from "../../firebase/firebase";

import CalendarHeader from "./CalendarHeader";
import CalendarHeaderRow from "./CalendarHeaderRow";
import CalendarBody from "./CalendarBody";
import RightSidebar from "./RightSidebar";
import CalendarEventDialog from "./CalendarEventDialog";
import { normalizeSearchText, toIsoDate } from "../../utils/scheduleUtils";

function getWeekStart(date) {
  const nextDate = new Date(date);
  const day = nextDate.getDay();
  nextDate.setDate(nextDate.getDate() - day);
  nextDate.setHours(0, 0, 0, 0);
  return nextDate;
}

function WeekView({ highlightedTaskId }) {
  const [tasks, setTasks] = useState([]);
  const [calendarEvents, setCalendarEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const currentWeek = useMemo(() => getWeekStart(selectedDate), [selectedDate]);
  const [search, setSearch] = useState("");
  const [syncError, setSyncError] = useState("");
  const [editingEvent, setEditingEvent] = useState(null);

  useEffect(() => {
    let unsubscribeTasks = () => {};
    let unsubscribeEvents = () => {};
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      unsubscribeTasks();
      unsubscribeEvents();
      setTasks([]);
      setCalendarEvents([]);
      setSyncError("");
      if (!user) {
        setLoading(false);
        return;
      }
      setLoading(true);

      const tasksQuery = query(
        collection(db, "tasks"),
        where("userId", "==", user.uid),
        orderBy("createdAt", "desc")
      );

      let tasksLoaded = false;
      let eventsLoaded = false;
      const finishLoading = () => {
        if (tasksLoaded && eventsLoaded) {
          setLoading(false);
        }
      };

      unsubscribeTasks = onSnapshot(
        tasksQuery,
        (snapshot) => {
          const taskList = snapshot.docs.map((taskDoc) => ({
            ...taskDoc.data(),
            id: taskDoc.id,
          }));

          setTasks(taskList);
          tasksLoaded = true;
          finishLoading();
        },
        (error) => {
          console.error("Calendar tasks error:", error);
          setSyncError("Không tải được công việc. Dữ liệu lịch có thể chưa đầy đủ. Hãy tải lại trang để thử lại.");
          tasksLoaded = true;
          finishLoading();
        }
      );

      const eventsQuery = query(
        collection(db, "calendarEvents"),
        where("userId", "==", user.uid)
      );

      unsubscribeEvents = onSnapshot(
        eventsQuery,
        (snapshot) => {
          const eventList = snapshot.docs.map((eventDoc) => ({
            ...eventDoc.data(),
            id: eventDoc.id,
          }));

          setCalendarEvents(eventList);
          eventsLoaded = true;
          finishLoading();
        },
        (error) => {
          console.error("Calendar events error:", error);
          setSyncError("Không đồng bộ được sự kiện. Dữ liệu lịch có thể chưa đầy đủ. Hãy tải lại trang để thử lại.");
          eventsLoaded = true;
          finishLoading();
        }
      );
    });

    return () => {
      unsubscribeAuth();
      unsubscribeTasks();
      unsubscribeEvents();
    };
  }, []);

  useEffect(() => {
    if (!highlightedTaskId || tasks.length === 0) return;

    const highlightedTask = tasks.find((task) => task.id === highlightedTaskId);
    if (!highlightedTask?.startDate) return;

    const [year, month, day] = highlightedTask.startDate.split("-").map(Number);
    setSelectedDate(new Date(year, month - 1, day));
  }, [highlightedTaskId, tasks]);

  const goPrevWeek = () => {
    setSelectedDate((previousWeek) => {
      const nextWeek = new Date(previousWeek);
      nextWeek.setDate(nextWeek.getDate() - 7);
      return nextWeek;
    });
  };

  const goNextWeek = () => {
    setSelectedDate((previousWeek) => {
      const nextWeek = new Date(previousWeek);
      nextWeek.setDate(nextWeek.getDate() + 7);
      return nextWeek;
    });
  };

  const goToday = () => {
    setSelectedDate(new Date());
  };

  function createEvent(date = toIsoDate(selectedDate), startTime = "08:00") {
    const hour = Number(startTime.slice(0, 2));
    setEditingEvent({ startDate: date, endDate: date, startTime, endTime: hour === 23 ? "23:59" : `${String(hour + 1).padStart(2, "0")}:00` });
  }
  const matchesSearch = (item) => normalizeSearchText(`${item.title || ""} ${item.description || ""}`).includes(normalizeSearchText(search));
  const visibleTasks = tasks.filter(matchesSearch);
  const visibleEvents = calendarEvents.filter(matchesSearch);

  if (loading) {
    return <p className="text-gray-500">Đang tải lịch...</p>;
  }

  return (
    <div className="space-y-4">
      {syncError && <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-600">{syncError}</p>}
      <div className="flex flex-col xl:flex-row gap-6 items-start">
      <div className="ui-panel w-full min-w-0 flex-1 p-0 overflow-hidden">
        <CalendarHeader
          currentWeek={currentWeek}
          onPrevWeek={goPrevWeek}
          onNextWeek={goNextWeek}
          onToday={goToday}
          search={search}
          onSearch={setSearch}
          onCreate={() => createEvent()}
        />

        <p className="px-6 py-2 text-sm text-gray-500" role="status">{search
          ? `Đang lọc lịch theo “${search}”.`
          : "Bấm ô giờ trống để tạo lịch; bấm công việc hoặc sự kiện để mở chi tiết."}</p>

        <div className="overflow-x-auto">
        <div className="min-w-[700px]">
        <CalendarHeaderRow currentWeek={currentWeek} selectedDate={selectedDate} onSelectDate={setSelectedDate} />

        <CalendarBody
          tasks={visibleTasks}
          events={visibleEvents}
          currentWeek={currentWeek}
          highlightedTaskId={highlightedTaskId}
          onCreate={createEvent}
          onOpenEvent={setEditingEvent}
        />
        </div>
        </div>
      </div>

      <RightSidebar tasks={tasks} events={calendarEvents} currentWeek={currentWeek} selectedDate={selectedDate} onSelectDate={setSelectedDate} />
      </div>
      {editingEvent && <CalendarEventDialog event={editingEvent} onClose={() => setEditingEvent(null)} />}
    </div>
  );
}

export default WeekView;
