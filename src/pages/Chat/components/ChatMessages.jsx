import {
  CalendarDays,
  Plus,
  ThumbsDown,
  ThumbsUp,
  LoaderCircle,
} from "lucide-react";
import { sourceLabel, developerTrace, visibleAssistantContent } from "../../../utils/responseProvenance.js";
import { isChatRequestBusy, REQUEST_STAGE_LABELS } from "../../../utils/chatRequestLifecycle.js";
import { SourceReferences } from "./SourceReferences.jsx";
import { ActionProposalCard } from "./ActionProposalCard.jsx";
import { proposalsForMessage } from "../../../services/aiActionSchema.js";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChatMarkdown } from "./ChatMarkdown.jsx";
import { copyPlainText } from "../../../utils/clipboard.js";

const EMPTY_SOURCES = Object.freeze([]);

function CopyAnswer({ content }) {
  const [status, setStatus] = useState("");
  return <><button type="button" className="min-h-9 rounded-lg px-2 text-gray-500 hover:bg-gray-50" aria-label="Sao chép câu trả lời" onClick={async () => {
    try { await copyPlainText(content); setStatus("Đã sao chép"); } catch { setStatus("Chưa sao chép được. Hãy cho phép truy cập clipboard."); }
  }}>Sao chép</button><span role="status" className="text-xs text-gray-500">{status}</span></>;
}
function PreviousVersions({ versions }) {
  const [open, setOpen] = useState(false), [selected, setSelected] = useState(versions.length - 1);
  const version = versions[Math.min(selected, versions.length - 1)];
  return <details className="mt-2 text-sm text-gray-500" onToggle={event => setOpen(event.currentTarget.open)}><summary className="min-h-9 cursor-pointer py-1">Phiên bản trước ({versions.length})</summary>
    {open && <><select className="ui-input mb-2 max-w-full" aria-label="Chọn phiên bản câu trả lời" value={Math.min(selected, versions.length - 1)} onChange={event => setSelected(Number(event.target.value))}>{versions.map((_, index) => <option key={index} value={index}>Phiên bản {index + 1}</option>)}</select>
      <SourceReferences sources={version.metadata?.sources || []}>{onCitation => <ChatMarkdown content={version.content} sources={version.metadata?.sources || []} onCitation={onCitation} />}</SourceReferences></>}
  </details>;
}

export function ChatMessages({
  messages,
  messagesEndRef,
  feedbackByMessageId,
  renderFormattedMessage,
  renderCalendarPlanPreview,
  developerMode = false,
  onAssistantFeedback,
  onOpenCalendarReview,
  getTaskDraftHealth,
  openTaskDraftReview,
  openTaskDraftReviewQueue,
  requestState,
  onRetryRequest,
  onOpenMutationProposal,
  persistenceError = "",
  onRetrySave,
  actionTargets = { tasks: [], calendarEvents: [] }, onConfirmProposal, onEditProposal, onRejectProposal,
  executingProposalIds = [],
  conversationId = "",
  onRegenerate, onEditQuestion,
  revisableUserId, revisableReplyId,
}) {
  const busy = isChatRequestBusy(requestState);
  const feedRef = useRef(null), contentRef = useRef(null), sticky = useRef(true), previousConversation = useRef(conversationId), prepend = useRef(null);
  const previousLength = useRef(messages.length);
  const [showLatest, setShowLatest] = useState(false), [visibleCount, setVisibleCount] = useState(40);
  const jump = () => { const feed = feedRef.current; if (feed && typeof feed.scrollHeight === "number") feed.scrollTop = feed.scrollHeight; sticky.current = true; setShowLatest(false); };
  useLayoutEffect(() => {
    const feed = feedRef.current;
    if (!feed || typeof feed.scrollHeight !== "number") return;
    if (previousConversation.current !== conversationId) {
      previousConversation.current = conversationId; previousLength.current = messages.length; sticky.current = true; setVisibleCount(40); setShowLatest(false);
    }
    const added = messages.length - previousLength.current;
    if (added > 0 && !sticky.current) setVisibleCount(value => value + added);
    previousLength.current = messages.length;
    if (prepend.current) { feed.scrollTop = prepend.current.top + feed.scrollHeight - prepend.current.height; prepend.current = null; sticky.current = false; return; }
    if (sticky.current) feed.scrollTop = feed.scrollHeight; else setShowLatest(true);
  }, [messages, requestState?.status, requestState?.stage, conversationId, visibleCount]);
  useEffect(() => {
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => { if (sticky.current && feedRef.current) feedRef.current.scrollTop = feedRef.current.scrollHeight; });
    if (feedRef.current) observer.observe(feedRef.current);
    if (contentRef.current) observer.observe(contentRef.current);
    return () => observer.disconnect();
  }, []);
  const shown = messages.filter(item => !(busy && item.id === requestState.replyId));
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
    <div ref={feedRef} onScroll={event => { const feed = event.currentTarget; sticky.current = feed.scrollHeight - feed.clientHeight - feed.scrollTop < 72; setShowLatest(!sticky.current); }} role="log" aria-label="Nội dung trò chuyện" aria-busy={busy} className="chat-feed bg-white">
    <div ref={contentRef} className="space-y-5">
      {shown.length > visibleCount && <button type="button" className="mx-auto block min-h-11 rounded-lg border border-gray-200 px-3 text-sm" onClick={() => { const feed = feedRef.current; prepend.current = { top: feed.scrollTop, height: feed.scrollHeight }; sticky.current = false; setVisibleCount(value => value + 40); }}>Xem tin nhắn cũ hơn</button>}
      {shown.slice(-visibleCount).map((item) => (
        <div
          key={item.id}
          data-message-id={item.id}
          className={`mx-auto flex w-full max-w-3xl ${item.role === "user" ? "justify-end" : "justify-start"}`}
        >
          <div className={`min-w-0 ${item.role === "user" ? "max-w-[88%] sm:max-w-[80%]" : "w-full"}`}>
            {item.role === "assistant" && <p className="mb-2 text-xs font-medium text-gray-400">TamCam AI</p>}
            <div
              className={`
                whitespace-pre-line
                break-words
                leading-7
                ${
                  item.role === "user"
                    ? "rounded-xl bg-gray-100 px-4 py-3 text-gray-800"
                    : "text-gray-700"
                }
              `}
            >
              {item.role === "assistant" ? <SourceReferences sources={item.metadata?.provenanceVersion === 1 ? item.metadata.sources || EMPTY_SOURCES : EMPTY_SOURCES}>
                {onCitation => <ChatMarkdown content={visibleAssistantContent(item.content)} sources={item.metadata?.provenanceVersion === 1 ? item.metadata.sources || EMPTY_SOURCES : EMPTY_SOURCES} onCitation={onCitation} />}
              </SourceReferences> : renderFormattedMessage(item.content, item.role)}
            </div>

            {item.role === "assistant" && (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-400">
                <span className="max-w-full text-gray-500" data-response-source={item.metadata?.processingMode || "unknown"}>{sourceLabel(item)}</span>
                <CopyAnswer content={visibleAssistantContent(item.content)} />
                {onRegenerate && item.id === revisableReplyId && <button type="button" disabled={busy} onClick={() => onRegenerate(item)} className="min-h-9 rounded-lg px-2 hover:bg-gray-50 disabled:opacity-40">Tạo lại</button>}
                <button
                  type="button"
                  aria-pressed={feedbackByMessageId[item.id] === "up"}
                  onClick={() => onAssistantFeedback(item, "up")}
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition ${
                    feedbackByMessageId[item.id] === "up"
                      ? "bg-gray-100 text-gray-700"
                      : "text-gray-400 hover:bg-gray-50 hover:text-gray-600"
                  }`}
                  title="Câu trả lời hữu ích"
                >
                  <ThumbsUp size={14} />
                </button>
                <button
                  type="button"
                  aria-pressed={feedbackByMessageId[item.id] === "down"}
                  onClick={() => onAssistantFeedback(item, "down")}
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition ${
                    feedbackByMessageId[item.id] === "down"
                      ? "bg-gray-100 text-gray-700"
                      : "text-gray-400 hover:bg-gray-50 hover:text-gray-600"
                  }`}
                  title="Câu trả lời chưa đúng ý"
                >
                  <ThumbsDown size={14} />
                </button>
              </div>
            )}
            {item.role === "user" && onEditQuestion && item.id === revisableUserId && <button type="button" disabled={busy} onClick={() => onEditQuestion(item)} className="mt-1 min-h-9 rounded-lg px-2 text-xs text-gray-500 hover:bg-gray-50 disabled:opacity-40">Chỉnh sửa câu hỏi</button>}
            {item.previousVersions?.length > 0 && <PreviousVersions versions={item.previousVersions} />}
            {item.previousQuestions?.length > 0 && <details className="mt-1 text-xs text-gray-500"><summary>Câu hỏi trước khi chỉnh sửa</summary>{item.previousQuestions.map((entry, index) => <p className="mt-2 whitespace-pre-wrap" key={index}>{entry.content}</p>)}</details>}
            {item.role === "assistant" && developerMode && <details className="mt-2 text-xs text-gray-500"><summary>Thông tin xử lý (Developer Mode)</summary><pre className="overflow-x-auto whitespace-pre-wrap">{JSON.stringify(developerTrace(item), null, 2)}</pre></details>}
            {item.role === "assistant" && onConfirmProposal && proposalsForMessage(item).map(proposal => <ActionProposalCard key={proposal.actionId} proposal={proposal}
              inFlight={executingProposalIds.includes(proposal.actionId)}
              target={(proposal.actionType.includes("Calendar") ? actionTargets.calendarEvents : actionTargets.tasks).find(target => target.id === proposal.targetId)}
              onConfirm={() => onConfirmProposal(item, proposal)} onEdit={() => onEditProposal(item, proposal)} onReject={() => onRejectProposal(item, proposal)} />)}
            {item.role === "assistant" && !onConfirmProposal && item.mutationProposal && item.requestStatus !== "error" && <button type="button" onClick={() => onOpenMutationProposal?.(item)} className="mt-3 rounded-lg border border-gray-200 px-3 py-2 text-sm font-semibold text-pink-600">Xem đề xuất và xác nhận</button>}
            {item.id === requestState?.replyId && ["error", "cancelled"].includes(requestState.status) && <div className="mt-3 text-sm">
              {requestState.retryable ? <button type="button" onClick={onRetryRequest} className="rounded-lg border border-gray-200 px-3 py-2 font-semibold text-pink-600">Thử lại</button>
                : requestState.sideEffectStarted ? <p className="text-gray-500">Hãy kiểm tra dữ liệu trước khi gửi lại thao tác.</p>
                  : requestState.attempt >= 3 ? <p className="text-gray-500">Đã thử lại hai lần. Bạn hãy kiểm tra kết nối trước khi gửi yêu cầu mới.</p> : null}
            </div>}

            {item.role === "assistant" && !onConfirmProposal && renderCalendarPlanPreview(item)}

            {item.role === "assistant" &&
              !onConfirmProposal &&
              Array.isArray(item.calendarDrafts) &&
              item.calendarDrafts.length > 0 && (
                <div className="mt-3 space-y-2">
                  {item.calendarDrafts.map((eventDraft, index) => (
                    <div
                      key={`${eventDraft.title || "calendar"}-${index}`}
                      className="rounded-2xl border border-gray-200 bg-white px-4 py-3 shadow-sm"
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
                        className="ui-button ui-button--primary mt-3 inline-flex items-center gap-2 transition"
                      >
                        <CalendarDays size={15} />
                        Xem & tạo lịch
                      </button>
                    </div>
                  ))}
                </div>
              )}

            {item.role === "assistant" &&
              !onConfirmProposal &&
              Array.isArray(item.suggestedTasks) &&
              item.suggestedTasks.length > 0 && (
                <div className="mt-3 space-y-2">
                  {item.suggestedTasks.length > 1 && (
                    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-gray-200 bg-pink-50 px-4 py-3">
                      <span className="text-sm font-medium text-gray-700">
                        {item.suggestedTasks.length} công việc gợi ý từ TamCam AI
                      </span>
                      <button
                        type="button"
                        onClick={() => openTaskDraftReviewQueue(item.suggestedTasks)}
                        className="ui-button ui-button--primary inline-flex items-center gap-2 transition"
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
                        className="rounded-2xl border border-gray-200 bg-white px-4 py-3 shadow-sm"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <p
                              className="task-title font-semibold text-gray-900"
                              title={taskDraft.title || "Công việc gợi ý"}
                            >
                              {taskDraft.title || "Công việc gợi ý"}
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
                          className="ui-button ui-button--primary mt-3 inline-flex items-center gap-2 transition"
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

        </div>
      ))}

      {busy && <div role="status" aria-live="polite" className="mx-auto flex max-w-3xl items-center gap-2 text-sm text-gray-500"><LoaderCircle size={17} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /><span>{REQUEST_STAGE_LABELS[requestState.stage] || REQUEST_STAGE_LABELS.processing}</span></div>}
      {persistenceError && <div role="alert" className="mx-auto max-w-3xl rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"><p>{persistenceError}</p><button type="button" onClick={onRetrySave} className="mt-2 font-semibold underline">Thử lưu lại</button></div>}
      <div ref={messagesEndRef} />
    </div>
    </div>
    {showLatest && <button type="button" className="chat-jump" onClick={jump}>Về tin nhắn mới nhất ↓</button>}
    </div>
  );
}
