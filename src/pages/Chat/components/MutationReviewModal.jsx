import { AI_ACTION_STATES } from "../../../services/aiActionReviewState";

export function MutationReviewModal({
  review,
  onClose,
  onExecute,
  getExecutingText,
  getServerResultMessage,
}) {
  if (!review) {
    return null;
  }

  const normalizedActionType = String(review.actionType || "").toLowerCase();
  const isDelete = normalizedActionType.includes("delete");
  const isExecuting = review.state === AI_ACTION_STATES.EXECUTING;
  const isFinal =
    review.state === AI_ACTION_STATES.COMPLETED ||
    review.state === AI_ACTION_STATES.DUPLICATE ||
    review.state === AI_ACTION_STATES.EXECUTION_SUCCEEDED_AUDIT_FAILED;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4 py-6">
      <div className="w-full max-w-xl rounded-3xl border border-pink-100 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Xác nhận thao tác với task
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Tấm Cám chỉ thực hiện sau khi bạn xác nhận.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isExecuting}
            className="h-10 w-10 rounded-xl border border-pink-100 text-gray-500 hover:bg-pink-50 disabled:opacity-50"
            title="Đóng"
          >
            x
          </button>
        </div>

        <div className="mt-5 rounded-2xl border border-pink-100 bg-pink-50 px-4 py-3">
          <p className="text-sm font-semibold text-gray-700">Task</p>
          <p className="mt-1 font-bold text-gray-900">
            {review.draft?.title || review.resourceId || "Task được chọn"}
          </p>
        </div>

        {review.updatedFields && (
          <div className="mt-4 rounded-2xl border border-pink-100 px-4 py-3">
            <p className="text-sm font-semibold text-gray-700">
              Thay đổi sẽ áp dụng
            </p>
            <ul className="mt-2 space-y-1 text-sm text-gray-600">
              {Object.entries(review.updatedFields).map(([field, value]) => (
                <li key={field}>
                  {field}: {Array.isArray(value) ? `${value.length} mục` : String(value)}
                </li>
              ))}
            </ul>
          </div>
        )}

        {isDelete && (
          <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            Bạn muốn xóa task này khỏi danh sách. Thao tác này cần xác nhận rõ ràng.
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
            className="rounded-2xl border border-pink-100 px-5 py-3 font-semibold text-gray-600 hover:bg-pink-50 disabled:opacity-50"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={onExecute}
            disabled={isExecuting || isFinal}
            className="rounded-2xl bg-pink-500 px-5 py-3 font-semibold text-white hover:bg-pink-600 disabled:cursor-not-allowed disabled:opacity-60"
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
