import { AI_ACTION_STATES } from "../../../services/aiActionReviewState";

export function CalendarReviewModal({
  review,
  onClose,
  onUpdateField,
  onConfirm,
  getExecutingText,
  getServerResultMessage,
}) {
  if (!review) {
    return null;
  }

  const isExecuting = review.state === AI_ACTION_STATES.EXECUTING;
  const isFinal =
    review.state === AI_ACTION_STATES.COMPLETED ||
    review.state === AI_ACTION_STATES.DUPLICATE ||
    review.state === AI_ACTION_STATES.EXECUTION_SUCCEEDED_AUDIT_FAILED;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4 py-6">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-gray-200 bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-gray-200 bg-white px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Duyệt lịch trước khi tạo
            </h2>
            <p className="text-sm text-gray-500">
              Tấm Cám chỉ lưu lịch nội bộ sau khi bạn xác nhận.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isExecuting}
            className="h-10 w-10 rounded-xl border border-gray-200 text-gray-500 hover:bg-pink-50 disabled:opacity-50"
            title="Đóng"
          >
            x
          </button>
        </div>

        <div className="space-y-4 px-6 py-5">
          <label className="block">
            <span className="text-sm font-semibold text-gray-700">Tên lịch</span>
            <input
              value={review.draft?.title || ""}
              onChange={(event) => onUpdateField("title", event.target.value)}
              className="mt-2 w-full rounded-2xl border border-gray-200 px-4 py-3 outline-none focus:border-pink-400"
              maxLength={90}
            />
          </label>

          <label className="block">
            <span className="text-sm font-semibold text-gray-700">Mô tả</span>
            <textarea
              value={review.draft?.description || ""}
              onChange={(event) => onUpdateField("description", event.target.value)}
              rows={4}
              className="mt-2 w-full resize-none rounded-2xl border border-gray-200 px-4 py-3 outline-none focus:border-pink-400"
            />
          </label>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <label className="block">
              <span className="text-sm font-semibold text-gray-700">Ngày</span>
              <input
                type="date"
                value={review.draft?.startDate || ""}
                onChange={(event) => {
                  onUpdateField("startDate", event.target.value);
                  onUpdateField("endDate", event.target.value);
                }}
                className="mt-2 w-full rounded-2xl border border-gray-200 px-4 py-3 outline-none focus:border-pink-400"
              />
            </label>

            <label className="block">
              <span className="text-sm font-semibold text-gray-700">Giờ bắt đầu</span>
              <input
                type="time"
                value={review.draft?.startTime || ""}
                onChange={(event) => onUpdateField("startTime", event.target.value)}
                className="mt-2 w-full rounded-2xl border border-gray-200 px-4 py-3 outline-none focus:border-pink-400"
              />
            </label>

            <label className="block">
              <span className="text-sm font-semibold text-gray-700">Giờ kết thúc</span>
              <input
                type="time"
                value={review.draft?.endTime || ""}
                onChange={(event) => onUpdateField("endTime", event.target.value)}
                className="mt-2 w-full rounded-2xl border border-gray-200 px-4 py-3 outline-none focus:border-pink-400"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <label className="block">
              <span className="text-sm font-semibold text-gray-700">Nhóm lịch</span>
              <input
                value={review.draft?.category || "Calendar"}
                onChange={(event) => onUpdateField("category", event.target.value)}
                className="mt-2 w-full rounded-2xl border border-gray-200 px-4 py-3 outline-none focus:border-pink-400"
              />
            </label>

            <label className="block">
              <span className="text-sm font-semibold text-gray-700">Ưu tiên</span>
              <select
                value={review.draft?.priority || "Trung bình"}
                onChange={(event) => onUpdateField("priority", event.target.value)}
                className="mt-2 w-full rounded-2xl border border-gray-200 px-4 py-3 outline-none focus:border-pink-400"
              >
                <option>Thấp</option>
                <option>Trung bình</option>
                <option>Cao</option>
              </select>
            </label>
          </div>

          {review.draft?.hasConflict && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <p className="font-semibold">Lịch nháp này đang bị trùng</p>
              <div className="mt-2 space-y-1">
                {(review.draft.conflicts || []).slice(0, 3).map((event) => (
                  <p key={event.id || `${event.title}-${event.startTime}`}>
                    {event.title || "Lịch khác"} - {event.startDate} {event.startTime}-{event.endTime}
                  </p>
                ))}
              </div>
              <p className="mt-2">Bạn có thể đổi ngày hoặc giờ trước khi tạo lịch.</p>
            </div>
          )}

          {review.state !== AI_ACTION_STATES.PENDING_CONFIRMATION &&
            review.state !== AI_ACTION_STATES.EDITING && (
              <div
                className={`rounded-2xl border px-4 py-3 text-sm ${
                  isExecuting
                    ? "border-pink-200 bg-pink-50 text-pink-700"
                    : review.state === AI_ACTION_STATES.COMPLETED ||
                        review.state === AI_ACTION_STATES.DUPLICATE
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-amber-200 bg-amber-50 text-amber-900"
                }`}
              >
                {isExecuting
                  ? getExecutingText("createCalendarEvent")
                  : getServerResultMessage({
                      actionType: "createCalendarEvent",
                      result: review.result,
                      taskTitle: review.draft?.title,
                    })}
              </div>
            )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-gray-200 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={isExecuting}
            className="rounded-2xl border border-gray-200 px-5 py-3 font-semibold text-gray-600 hover:bg-pink-50 disabled:opacity-50"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isExecuting || isFinal}
            className="ui-button ui-button--primary disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isExecuting ? getExecutingText("createCalendarEvent") : "Tạo lịch"}
          </button>
        </div>
      </div>
    </div>
  );
}
