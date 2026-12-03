import { ChevronLeft, ChevronRight, Search, Plus } from "lucide-react";
import Button from "../Button/Button";

function CalendarHeader({ currentWeek, onPrevWeek, onNextWeek, onToday, search = "", onSearch, onCreate }) {
  const weekEnd = new Date(currentWeek);
  weekEnd.setDate(weekEnd.getDate() + 6);
  const monthFormat = new Intl.DateTimeFormat("vi-VN", {
    month: "long",
    year: "numeric",
  });
  const spansMonths =
    currentWeek.getMonth() !== weekEnd.getMonth() ||
    currentWeek.getFullYear() !== weekEnd.getFullYear();
  const monthTitle = spansMonths
    ? `${monthFormat.format(currentWeek)} – ${monthFormat.format(weekEnd)}`
    : monthFormat.format(currentWeek);

  return (
    <div className="border-b border-pink-100 p-5 space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="mr-auto text-lg font-semibold capitalize">{monthTitle}</h2>
        <Button
          variant="secondary"
          onClick={onToday}
        >
          Hôm nay
        </Button>

        <div className="flex items-center gap-2">
          <Button variant="secondary" iconOnly
            aria-label="Tuần trước"
            onClick={onPrevWeek}
          >
            <ChevronLeft size={18} />
          </Button>

          <Button variant="secondary" iconOnly
            aria-label="Tuần sau"
            onClick={onNextWeek}
          >
            <ChevronRight size={18} />
          </Button>
        </div>

        <Button onClick={onCreate}><Plus size={18} />Tạo lịch</Button>
      </div>

      <div className="relative max-w-md">
        <input
          aria-label="Tìm trong lịch"
          placeholder="Tìm công việc, sự kiện..."
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          className="ui-input pl-10"
        />
        <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
      </div>
    </div>
  );
}

export default CalendarHeader;
