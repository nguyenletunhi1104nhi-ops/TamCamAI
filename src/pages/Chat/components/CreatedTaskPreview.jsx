export function CreatedTaskPreview({
  preview,
  formatTaskSchedule,
  onClose,
}) {
  if (!preview) {
    return null;
  }

  return (
    <div className="ui-panel fixed bottom-6 right-6 z-40 w-[min(420px,calc(100vw-32px))] shadow-2xl">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-pink-600">
            Công việc vừa được tạo
          </p>
          <h3 className="mt-1 line-clamp-2 font-bold text-gray-900">
            {preview.task.title}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="h-9 w-9 rounded-xl border border-gray-200 text-gray-500 hover:bg-pink-50"
          title="Đóng xem trước"
          aria-label="Đóng xem trước"
        >
          x
        </button>
      </div>

      <p className="mt-2 text-sm text-gray-500">
        {formatTaskSchedule(preview.task)} • {preview.task.priority || "Trung bình"}
      </p>

      {preview.task.description && (
        <p className="mt-3 line-clamp-3 text-sm leading-6 text-gray-700">
          {preview.task.description}
        </p>
      )}

      {Array.isArray(preview.task.checklist) &&
        preview.task.checklist.length > 0 && (
          <div className="mt-3 rounded-2xl bg-pink-50 px-4 py-3">
            <p className="text-sm font-semibold text-gray-700">Danh sách bước</p>
            <ul className="mt-2 space-y-1 text-sm text-gray-600">
              {preview.task.checklist.slice(0, 3).map((step) => (
                <li key={step.id || step.title}>
                  - {step.title || step}
                </li>
              ))}
            </ul>
          </div>
        )}

      {preview.conflicts?.length > 0 && (
        <div className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Có trùng lịch với {preview.conflicts.length} công việc khác.
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            window.location.href = `/tasks?highlightTaskId=${preview.task.id}`;
          }}
          className="ui-button ui-button--primary"
        >
          Xem trong Công việc
        </button>
        <button
          type="button"
          onClick={() => {
            window.location.href = `/calendar?highlightTaskId=${preview.task.id}`;
          }}
          className="rounded-2xl border border-gray-200 px-4 py-2 text-sm font-semibold text-pink-600 hover:bg-pink-50"
        >
          Xem lịch
        </button>
      </div>
    </div>
  );
}
