import { useEffect, useMemo, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { collection, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { auth, db } from "../../firebase/firebase";

import CalendarHeader from "./CalendarHeader";
import MobileWeekStrip from "./MobileWeekStrip";
import { CalendarDays, X } from "lucide-react";
import CalendarHeaderRow from "./CalendarHeaderRow";
import CalendarBody from "./CalendarBody";
import RightSidebar from "./RightSidebar";
import CalendarEventDialog from "./CalendarEventDialog";
import { MonthView, AgendaView } from "./CalendarDateViews";
import { shiftCalendarDate } from "../../utils/calendarViewUtils";
import "./Calendar.css";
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
  const [view, setView] = useState(() => typeof window !== "undefined" && window.matchMedia("(max-width: 639px)").matches ? "day" : "week");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [kind, setKind] = useState("all");
  const [scrollRequest, setScrollRequest] = useState(0);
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

  const goPrevWeek = () => setSelectedDate(date => shiftCalendarDate(date, view, -1));
  const goNextWeek = () => setSelectedDate(date => shiftCalendarDate(date, view, 1));
  const goToday = () => { setSelectedDate(new Date()); setScrollRequest(value => value + 1); };
  const openDay = date => { setSelectedDate(date); setView("day"); };
  const timeStart = view === "day" ? selectedDate : currentWeek;
  const dayCount = view === "day" ? 1 : 7;
  function createEvent(date = toIsoDate(selectedDate), startTime = "08:00") {
    const hour = Number(startTime.slice(0, 2));
    setEditingEvent({ startDate: date, endDate: date, startTime, endTime: hour === 23 ? "23:59" : `${String(hour + 1).padStart(2, "0")}:00` });
  }
  const matchesSearch = (item) => normalizeSearchText(`${item.title || ""} ${item.description || ""}`).includes(normalizeSearchText(search));
  const visibleTasks = kind === "events" ? [] : tasks.filter(matchesSearch);
  const visibleEvents = kind === "tasks" ? [] : calendarEvents.filter(matchesSearch);

  if (loading) {
    return <p className="text-gray-500">Đang tải lịch...</p>;
  }

  return (
    <div className={`calendar-page calendar-${view}-mode space-y-4`}>
      {syncError && <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-600">{syncError}</p>}
      <div className="calendar-workspace flex flex-col xl:flex-row gap-6 items-start">
      <div className="calendar-main ui-panel w-full min-w-0 flex-1 p-0">
        <CalendarHeader
          currentWeek={currentWeek}
          selectedDate={selectedDate} view={view} onView={setView} kind={kind} onKind={setKind}
          onPrevWeek={goPrevWeek}
          onNextWeek={goNextWeek}
          onToday={goToday}
          search={search}
          onSearch={setSearch}
          onCreate={() => createEvent()}
        />

        {(view === "day" || view === "agenda") && <MobileWeekStrip selectedDate={selectedDate} onSelectDate={openDay} onMoveWeek={direction => setSelectedDate(date => shiftCalendarDate(date, "week", direction))} />}
        {view === "day" && <h2 className="calendar-mobile-date">{["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"][selectedDate.getDay()]} – {selectedDate.getDate()} tháng {selectedDate.getMonth() + 1}, {selectedDate.getFullYear()}</h2>}
        <p className="calendar-instructions px-6 py-2 text-sm text-gray-600" role="status"><span className="calendar-help-full">{search
          ? `Đang lọc lịch theo “${search}”.`
          : view === "month" ? "Bấm ngày để xem chi tiết; bấm dấu + để tạo sự kiện." : view === "agenda" ? "Bấm công việc hoặc sự kiện để mở chi tiết; dùng Tạo mới để thêm lịch." : "Bấm ô giờ trống để tạo sự kiện; bấm công việc hoặc sự kiện để mở chi tiết."}</span><span className="calendar-help-short">{search ? `Đang lọc: “${search}”` : view === "month" ? "Bấm ngày để xem lịch chi tiết." : view === "agenda" ? "Lịch sắp xếp theo ngày." : "Bấm ô trống để thêm sự kiện."}</span></p>

        {view === "month" ? <MonthView selectedDate={selectedDate} tasks={visibleTasks} events={visibleEvents} onSelectDay={openDay} onCreate={createEvent} onOpenEvent={setEditingEvent} />
          : view === "agenda" ? <AgendaView currentWeek={currentWeek} tasks={visibleTasks} events={visibleEvents} onCreate={createEvent} onOpenEvent={setEditingEvent} />
          : <div className="calendar-time-viewport overflow-x-auto rounded-b-[20px]">
            <div className="calendar-time-inner" style={{ minWidth: dayCount === 1 ? 0 : 700 }}>
              <CalendarHeaderRow currentWeek={timeStart} dayCount={dayCount} selectedDate={selectedDate} onSelectDate={setSelectedDate} />
              <CalendarBody key={`${view}:${toIsoDate(timeStart)}:${scrollRequest}`} tasks={visibleTasks} events={visibleEvents} currentWeek={timeStart} dayCount={dayCount} highlightedTaskId={highlightedTaskId} onCreate={createEvent} onOpenEvent={setEditingEvent} />
            </div>
          </div>}
      </div>
      <div className="calendar-sidebar">
        <button type="button" className="calendar-sidebar-toggle" aria-expanded={sidebarOpen} aria-controls="calendar-day-info" onClick={() => setSidebarOpen(value => !value)}>{sidebarOpen ? "Ẩn thông tin trong ngày" : "Xem lịch tháng & tiến độ"}<span aria-hidden="true">{sidebarOpen ? "−" : "+"}</span></button>
        <div id="calendar-day-info" className="calendar-sidebar-body" data-open={sidebarOpen}>
          <button type="button" className="calendar-sidebar-close" aria-label="Đóng thông tin lịch" onClick={() => setSidebarOpen(false)}><X size={20} /></button>
      <RightSidebar view={view} tasks={tasks} events={calendarEvents} currentWeek={currentWeek} selectedDate={selectedDate} onSelectDate={setSelectedDate} />
        </div>
      </div>
      </div>
      <div className="calendar-mobile-dock"><button type="button" onClick={goToday}>Hôm nay</button><button type="button" aria-label="Lịch tháng và tiến độ" aria-expanded={sidebarOpen} aria-controls="calendar-day-info" onClick={() => setSidebarOpen(value => !value)}><CalendarDays size={23} /></button></div>
      {editingEvent && <CalendarEventDialog event={editingEvent} onClose={() => setEditingEvent(null)} />}
    </div>
  );
}

export default WeekView;
