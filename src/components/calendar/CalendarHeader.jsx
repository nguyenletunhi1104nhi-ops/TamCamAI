import { FiChevronLeft, FiChevronRight, FiSearch } from "react-icons/fi";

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
    <div className="bg-white rounded-3xl p-6 border border-pink-100 shadow-sm flex flex-wrap gap-4 items-center justify-between">
      <div className="flex flex-wrap items-center gap-4">
        <button
          onClick={onToday}
          className="px-5 py-3 rounded-2xl border border-pink-100 font-semibold hover:bg-pink-50"
        >
          Hôm nay
        </button>

        <div className="flex items-center gap-2">
          <button
            aria-label="Tuần trước"
            onClick={onPrevWeek}
            className="w-12 h-12 rounded-2xl border border-pink-100 flex items-center justify-center hover:bg-pink-50"
          >
            <FiChevronLeft />
          </button>

          <button
            aria-label="Tuần sau"
            onClick={onNextWeek}
            className="w-12 h-12 rounded-2xl border border-pink-100 flex items-center justify-center hover:bg-pink-50"
          >
            <FiChevronRight />
          </button>
        </div>

        <h1 className="text-2xl font-bold ml-4 capitalize">
          {monthTitle}
        </h1>
      </div>

      <button type="button" onClick={onCreate} className="rounded-xl bg-pink-500 px-4 py-3 font-semibold text-white hover:bg-pink-600">+ Tạo lịch</button>

      <div className="flex items-center gap-3 w-full max-w-[360px] border border-pink-100 rounded-2xl px-5 py-3">
        <input
          aria-label="Tìm trong lịch"
          placeholder="Tìm công việc, sự kiện..."
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          className="w-full outline-none text-gray-600"
        />
        <FiSearch className="text-gray-500 text-xl" />
      </div>
    </div>
  );
}

export default CalendarHeader;
