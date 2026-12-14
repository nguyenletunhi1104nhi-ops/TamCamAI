import { AI_ACTION_STATES } from "../../../services/aiActionReviewState";

export function MutationReviewModal({
  review,
  onClose,
  onExecute,
  getExecutingText,
  getServerResultMessage,
  onEditField,
}) {
  if (!review) {
    return null;
  }

  const normalizedActionType = String(review.actionType || "").toLowerCase();
  const isDelete = normalizedActionType.includes("delete");
  const noun = normalizedActionType.includes("calendar") || normalizedActionType.includes("event") ? "sự kiện lịch" : "công việc";
  const isExecuting = review.state === AI_ACTION_STATES.EXECUTING;
  const isFinal =
    review.state === AI_ACTION_STATES.COMPLETED ||
    review.state === AI_ACTION_STATES.DUPLICATE ||
    review.state === AI_ACTION_STATES.EXECUTION_SUCCEEDED_AUDIT_FAILED;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4 py-6">
      <div className="ui-panel w-full max-w-xl shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Xác nhận thao tác với {noun}
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Tấm Cám chỉ thực hiện sau khi bạn xác nhận.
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

        <div className="mt-5 rounded-2xl border border-gray-200 bg-pink-50 px-4 py-3">
          <p className="text-sm font-semibold text-gray-700">Thông tin được chọn</p>
          <p className="mt-1 font-bold text-gray-900">
            {review.draft?.title || review.resourceId || "Công việc được chọn"}
          </p>
        </div>

        {review.updatedFields && (
          <div className="mt-4 rounded-2xl border border-gray-200 px-4 py-3">
            <p className="text-sm font-semibold text-gray-700">
              Thay đổi sẽ áp dụng
            </p>
            <ul className="mt-2 space-y-1 text-sm text-gray-600">
              {Object.entries(review.updatedFields).map(([field, value]) => (
                <li key={field}>
                  {onEditField && review.proposalRef ? <label className="block py-1">
                    <span className="mb-1 block font-medium">{({ title: "Tiêu đề", description: "Mô tả", deadline: "Hạn hoàn thành", startDate: "Ngày bắt đầu", endDate: "Ngày kết thúc", startTime: "Giờ bắt đầu", endTime: "Giờ kết thúc", priority: "Ưu tiên", reminder: "Nhắc nhở", status: "Trạng thái", completed: "Hoàn thành", checklist: "Checklist", suggestedSteps: "Các bước", timezone: "Múi giờ", allDay: "Cả ngày", recurrence: "Lặp lại" })[field] || "Thông tin bổ sung"}</span>
                    {Array.isArray(value) ? <textarea disabled={isExecuting} className="ui-input w-full" value={value.map(item => typeof item === "string" ? item : item.title).join("\n")}
                      onChange={event => onEditField(field, event.target.value.split("\n").filter(Boolean).map((title, index) => field === "checklist" ? { id: `step-${index}`, title, completed: false } : title))} />
                      : <input disabled={isExecuting} className="ui-input w-full" type={typeof value === "boolean" ? "checkbox" : /Date|deadline/.test(field) ? "date" : /Time$/.test(field) ? "time" : "text"}
                        {...(typeof value === "boolean" ? { checked: value } : { value: value ?? "" })}
                        onChange={event => onEditField(field, typeof value === "boolean" ? event.target.checked : event.target.value)} />}
                  </label> : <>{field}: {Array.isArray(value) ? `${value.length} mục` : String(value)}</>}
                </li>
              ))}
            </ul>
          </div>
        )}

        {isDelete && (
          <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            Bạn muốn xóa {noun} này khỏi danh sách. Thao tác này cần xác nhận rõ ràng.
          </div>
        )}

        {review.state !== AI_ACTION_STATES.PENDING_CONFIRMATION && (
          <div
            className={`mt-4 rounded-2xl border px-4 py-3 text-sm ${
              isExecuting
                ? "border-pink-200 bg-pink-50 text-pink-700"
                : review.state === AI_ACTION_STATES.COMPLETED ||
                    review.state === AI_ACTION_STATES.DUPLICATE
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-amber-200 bg-amber-50 text-amber-900"
            }`}
          >
            {isExecuting
              ? getExecutingText(review.actionType)
              : getServerResultMessage({
                  actionType: review.actionType,
                  result: review.result,
                  taskTitle: review.draft?.title,
                })}
          </div>
        )}

        <div className="mt-6 flex flex-wrap justify-end gap-3">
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
            onClick={onExecute}
            disabled={isExecuting || isFinal}
            className="ui-button ui-button--primary disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isExecuting
              ? getExecutingText(review.actionType)
              : isDelete
                ? "Xác nhận xóa"
                : "Xác nhận cập nhật"}
          </button>
        </div>
      </div>
    </div>
  );
}
