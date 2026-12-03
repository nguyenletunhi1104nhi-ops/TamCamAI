import {
  Bot,
  CalendarDays,
  Plus,
  ThumbsDown,
  ThumbsUp,
  User,
} from "lucide-react";

export function ChatMessages({
  messages,
  messagesEndRef,
  feedbackByMessageId,
  renderFormattedMessage,
  renderCalendarPlanPreview,
  getAssistantTraceLabel,
  onAssistantFeedback,
  onOpenCalendarReview,
  getTaskDraftHealth,
  openTaskDraftReview,
  openTaskDraftReviewQueue,
}) {
  return (
    <div className="flex-1 overflow-y-auto p-7 space-y-5 bg-[#FFF9FB]">
      {messages.map((item) => (
        <div
          key={item.id}
          className={`flex gap-3 ${item.role === "user" ? "justify-end" : "justify-start"}`}
        >
          {item.role === "assistant" && (
            <div className="w-9 h-9 rounded-xl bg-pink-500 text-white flex items-center justify-center flex-shrink-0">
              <Bot size={18} />
            </div>
          )}

          <div className="min-w-0 max-w-[min(76%,760px)]">
            <div
              className={`
                px-5
                py-4
                rounded-2xl
                whitespace-pre-line
                break-words
                leading-7
                ${
                  item.role === "user"
                    ? "bg-pink-500 text-white rounded-br-md"
                    : "bg-white border border-pink-100 text-gray-700 rounded-bl-md"
                }
              `}
            >
              {renderFormattedMessage(item.content, item.role)}
            </div>

            {item.role === "assistant" && (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-400">
                {getAssistantTraceLabel(item) && (
                  <span
                    className="max-w-full truncate rounded-full border border-pink-100 bg-white px-2 py-1"
                    title={getAssistantTraceLabel(item)}
                  >
                    {getAssistantTraceLabel(item)}
                  </span>
                )}
                {Array.isArray(item.sources) && item.sources.length > 0 && (
                  <span className="rounded-full border border-pink-100 bg-white px-2 py-1">
                    {item.sources.length} nguồn
                  </span>
                )}
                <span>Phản hồi</span>
                <button
                  type="button"
                  onClick={() => onAssistantFeedback(item, "up")}
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                    feedbackByMessageId[item.id] === "up"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-600"
                      : "border-pink-100 bg-white text-gray-400 hover:text-emerald-600"
                  }`}
                  title="Câu trả lời hữu ích"
                >
                  <ThumbsUp size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => onAssistantFeedback(item, "down")}
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                    feedbackByMessageId[item.id] === "down"
                      ? "border-rose-200 bg-rose-50 text-rose-600"
                      : "border-pink-100 bg-white text-gray-400 hover:text-rose-600"
                  }`}
                  title="Câu trả lời chưa đúng ý"
                >
                  <ThumbsDown size={14} />
                </button>
              </div>
            )}

            {item.role === "assistant" && renderCalendarPlanPreview(item)}

            {item.role === "assistant" &&
              Array.isArray(item.calendarDrafts) &&
              item.calendarDrafts.length > 0 && (
                <div className="mt-3 space-y-2">
                  {item.calendarDrafts.map((eventDraft, index) => (
                    <div
                      key={`${eventDraft.title || "calendar"}-${index}`}
                      className="rounded-2xl border border-pink-100 bg-white px-4 py-3 shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-gray-900">
                            {eventDraft.title || "Lịch nháp"}
                          </p>
                          <p className="mt-1 text-sm text-gray-500">
                            {eventDraft.startDate || "Chưa có ngày"} •{" "}
                            {eventDraft.startTime || "--:--"} -{" "}
                            {eventDraft.endTime || "--:--"}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            eventDraft.hasConflict
                              ? "bg-amber-50 text-amber-700"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {eventDraft.hasConflict ? "Trùng lịch" : "Sẵn sàng"}
                        </span>
                      </div>

                      {eventDraft.hasConflict && (
                        <p className="mt-2 text-xs font-medium text-amber-700">
                          Trùng với "{eventDraft.conflicts?.[0]?.title || "lịch khác"}".
                        </p>
                      )}

                      <button
                        type="button"
                        onClick={() => onOpenCalendarReview(eventDraft)}
                        className="mt-3 inline-flex items-center gap-2 rounded-xl bg-pink-500 px-4 py-2 text-sm font-semibold text-white hover:bg-pink-600 transition"
                      >
                        <CalendarDays size={15} />
                        Xem & tạo lịch
                      </button>
                    </div>
                  ))}
                </div>
              )}

            {item.role === "assistant" &&
              Array.isArray(item.suggestedTasks) &&
              item.suggestedTasks.length > 0 && (
                <div className="mt-3 space-y-2">
                  {item.suggestedTasks.length > 1 && (
                    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-pink-100 bg-pink-50 px-4 py-3">
                      <span className="text-sm font-medium text-gray-700">
                        {item.suggestedTasks.length} task gợi ý từ TamCam AI
                      </span>
                      <button
                        type="button"
                        onClick={() => openTaskDraftReviewQueue(item.suggestedTasks)}
                        className="inline-flex items-center gap-2 rounded-xl bg-pink-500 px-4 py-2 text-sm font-semibold text-white hover:bg-pink-600 transition"
                      >
                        <Plus size={15} />
                        Duyệt tất cả
                      </button>
                    </div>
                  )}
                  {item.suggestedTasks.map((taskDraft, index) => {
                    const draftHealth = getTaskDraftHealth(taskDraft);
                    const previewSteps = draftHealth.checklist.slice(0, 3);

                    return (
                      <div
                        key={`${taskDraft.title || "task"}-${index}`}
                        className="rounded-2xl border border-pink-100 bg-white px-4 py-3 shadow-sm"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <p
                              className="task-title font-semibold text-gray-900"
                              title={taskDraft.title || "Task gợi ý"}
                            >
                              {taskDraft.title || "Task gợi ý"}
                            </p>
                            <p className="text-sm text-gray-500 mt-1">
                              {(taskDraft.deadline || taskDraft.startDate || "Chưa có ngày")}{" "}
                              {taskDraft.startTime ? `• ${taskDraft.startTime}` : ""}{" "}
                              • {taskDraft.priority || "Trung bình"}
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              draftHealth.warnings.length === 0
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {draftHealth.warnings.length === 0 ? "Sẵn sàng" : "Cần duyệt"}
                          </span>
                        </div>

                        {taskDraft.description && (
                          <p className="mt-2 line-clamp-2 text-sm leading-6 text-gray-600">
                            {taskDraft.description}
                          </p>
                        )}

                        {previewSteps.length > 0 && (
                          <ul className="mt-2 space-y-1 rounded-xl bg-pink-50 px-3 py-2 text-sm text-gray-600">
                            {previewSteps.map((step, stepIndex) => (
                              <li key={`${step}-${stepIndex}`} className="line-clamp-1">
                                - {step}
                              </li>
                            ))}
                          </ul>
                        )}

                        {draftHealth.warnings.length > 0 && (
                          <p className="mt-2 text-xs font-medium text-amber-700">
                            {draftHealth.warnings.slice(0, 2).join(" • ")}
                          </p>
                        )}

                        <button
                          type="button"
                          onClick={() => openTaskDraftReview(taskDraft, index)}
                          className="mt-3 inline-flex items-center gap-2 rounded-xl bg-pink-500 px-4 py-2 text-sm font-semibold text-white hover:bg-pink-600 transition"
                        >
                          <Plus size={15} />
                          Xem/sửa rồi tạo
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
          </div>

          {item.role === "user" && (
            <div className="w-9 h-9 rounded-xl bg-gray-100 text-gray-600 flex items-center justify-center flex-shrink-0">
              <User size={18} />
            </div>
          )}
        </div>
      ))}

      <div ref={messagesEndRef} />
    </div>
  );
}
