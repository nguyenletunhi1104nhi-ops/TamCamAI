import { useState } from "react";
import { ChevronLeft, ChevronRight, Search, Plus, ChevronDown, List } from "lucide-react";
import { Link } from "react-router-dom";
import Button from "../Button/Button";

function CalendarHeader({ currentWeek, selectedDate = currentWeek, view = "week", onView, onPrevWeek, onNextWeek, onToday, search = "", onSearch, onCreate, kind = "all", onKind }) {
  const [viewsOpen, setViewsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const chooseView = next => { onView?.(next); setViewsOpen(false); };
  const end = new Date(currentWeek);
  end.setDate(end.getDate() + 6);
  const monthFormat = new Intl.DateTimeFormat("vi-VN", { month: "long", year: "numeric" });
  const monthTitle = view === "day" ? selectedDate.toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
    : view === "month" ? monthFormat.format(selectedDate)
    : currentWeek.getMonth() !== end.getMonth() || currentWeek.getFullYear() !== end.getFullYear()
      ? `${monthFormat.format(currentWeek)} – ${monthFormat.format(end)}` : monthFormat.format(currentWeek);
  const compactTitle = view === "day" ? selectedDate.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }) : view === "month" ? `Tháng ${selectedDate.getMonth() + 1}/${selectedDate.getFullYear()}` : `${currentWeek.getDate()}/${currentWeek.getMonth() + 1} – ${end.getDate()}/${end.getMonth() + 1}`;
  const unit = view === "day" ? "Ngày" : view === "month" ? "Tháng" : "Tuần";
  return <div className="calendar-toolbar border-b border-gray-200 p-5 space-y-4" data-view={view}>
    <div className="calendar-toolbar-main flex flex-wrap items-center gap-3">
      <h2 className="mr-auto text-lg font-semibold capitalize" aria-live="polite"><span className="calendar-title-full">{monthTitle}</span><span className="calendar-title-short">{compactTitle}</span></h2>
      <button type="button" className="calendar-mobile-month" onClick={() => chooseView(view === "month" ? "day" : "month")} aria-label={view === "month" ? "Xem ngày đã chọn" : "Xem lịch tháng"}><ChevronLeft size={18} />Tháng {selectedDate.getMonth() + 1}</button>
      <Button className="calendar-desktop-today" variant="secondary" onClick={onToday}>Hôm nay</Button>
      <div className="calendar-period-nav flex items-center gap-2">
        <Button variant="secondary" iconOnly aria-label={`${unit} trước`} onClick={onPrevWeek}><ChevronLeft size={18} /></Button>
        <Button variant="secondary" iconOnly aria-label={`${unit} sau`} onClick={onNextWeek}><ChevronRight size={18} /></Button>
      </div>
      <div className="calendar-header-actions">
        <button type="button" className="calendar-mobile-icon" aria-label="Chọn chế độ xem" aria-expanded={viewsOpen} onClick={() => { setViewsOpen(value => !value); setSearchOpen(false); }}><List size={23} /></button>
        <button type="button" className="calendar-mobile-icon" aria-label="Tìm và lọc lịch" aria-expanded={searchOpen} data-active={Boolean(search || kind !== "all")} onClick={() => { setSearchOpen(value => !value); setViewsOpen(false); }}><Search size={23} /></button>
      <details className="calendar-create" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false; }} onKeyDown={event => { if (event.key === "Escape") event.currentTarget.open = false; }}>
        <summary aria-label="Tạo mới" className="ui-button ui-button--primary"><Plus size={18} /><span className="calendar-create-label">Tạo mới</span><ChevronDown className="calendar-create-chevron" size={16} /></summary>
        <div className="calendar-create-menu">
          <Link to="/create-task"><strong>Công việc</strong><small>Việc cần làm, có trạng thái và hạn hoàn thành.</small></Link>
          <button type="button" onClick={event => { event.currentTarget.closest("details").open = false; onCreate(); }}><strong>Sự kiện</strong><small>Lịch học hoặc cuộc hẹn theo ngày, giờ.</small></button>
        </div>
      </details>
      </div>
    </div>
    {view === "month" && <div className="calendar-mobile-period"><button type="button" aria-label="Lịch tháng: tháng trước" onClick={onPrevWeek}><ChevronLeft size={18} /></button><span>{selectedDate.getFullYear()}</span><button type="button" aria-label="Lịch tháng: tháng sau" onClick={onNextWeek}><ChevronRight size={18} /></button></div>}
    <div className="calendar-toolbar-filters flex flex-wrap items-center gap-3" data-views-open={viewsOpen} data-search-open={searchOpen}>
      <div className="calendar-view-switch" role="group" aria-label="Chế độ xem lịch">{[["day", "Ngày"], ["week", "Tuần"], ["month", "Tháng"], ["agenda", "Danh sách"]].map(([key, label]) => <button type="button" key={key} aria-pressed={view === key} onClick={() => chooseView(key)}>{label}</button>)}</div>
      <label className="sr-only" htmlFor="calendar-kind">Loại mục lịch</label>
      <select id="calendar-kind" value={kind} onChange={event => onKind?.(event.target.value)} className="ui-input w-auto"><option value="all">Tất cả loại</option><option value="tasks">Công việc</option><option value="events">Sự kiện</option></select>
      <div className="calendar-search relative flex-1 min-w-[200px]">
        <input aria-label="Lọc trong lịch" placeholder="Lọc lịch theo tên..." value={search} onChange={event => onSearch(event.target.value)} className="ui-input pl-10" />
        <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
      </div>
    </div>
  </div>;
}
export default CalendarHeader;