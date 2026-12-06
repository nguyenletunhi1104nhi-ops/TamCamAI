import { AlertTriangle, Bot, Plus, Send, Square, Trash2, Upload, History, Lightbulb } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import { Link } from "react-router-dom";
import TaskSyncError from "../../../components/task/TaskSyncError";

export function ChatHeader({
  loadingTasks,
  taskCount,
  tasksError,
  onRetryTasks,
  onClearChatHistory,
  onNewConversation,
  onManageConversations,
}) {
  return (
    <>
    <div className="chat-toolbar px-4 sm:px-6 py-3 border-b border-gray-100 flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-pink-500 text-white"><Bot size={19} aria-hidden="true" /></span>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-gray-900">TamCam AI</h2>

          <p className="mt-0.5 text-xs text-gray-500 truncate">
            {loadingTasks ? "Đang tải công việc..." : tasksError ? "Chưa đồng bộ được công việc" : taskCount === 0 ? "Bạn chưa có công việc nào" : `Đã kết nối ${taskCount} công việc`}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        <button
          type="button"
          onClick={onManageConversations || onClearChatHistory}
          className="h-11 w-11 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 flex items-center justify-center transition"
          aria-label={onManageConversations ? "Quản lý hội thoại" : "Xóa lịch sử trò chuyện và tài liệu đã lưu tạm"}
          title={onManageConversations ? "Quản lý hội thoại" : "Xóa lịch sử trò chuyện"}
        >
          {onManageConversations ? <History size={17} /> : <Trash2 size={17} />}
        </button>

        <button
          type="button"
          onClick={onNewConversation}
          aria-label="Trò chuyện mới"
          title="Trò chuyện mới"
          className="chat-toolbar-new h-11 px-3 rounded-lg text-sm text-gray-600 hover:bg-gray-100 font-medium flex items-center gap-2 transition"
        >
          <Plus size={18} />
          <span className="chat-toolbar-new-label">Trò chuyện mới</span>
        </button>
      </div>
    </div>
    {!loadingTasks && tasksError && <details className="mx-3 my-1 shrink-0 rounded-lg border border-amber-100 px-3 text-xs text-amber-800"><summary className="min-h-9 cursor-pointer py-2">Chưa xác nhận dữ liệu công việc — xem chi tiết</summary><TaskSyncError error={tasksError} onRetry={onRetryTasks} /></details>}
    </>
  );
}

export function ChatQuickActions({ loading, error, taskCount, onPrompt, documentName = "" }) {
  if (loading || error) return null;
  const promptButton = (label, prompt) => (
    <button key={label} type="button" onClick={() => onPrompt(prompt)} className="min-h-11 inline-flex items-center rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50">{label}</button>
  );
  return (
    <nav aria-label="Gợi ý bắt đầu" className="mx-auto flex w-full max-w-3xl flex-wrap gap-2 px-4 sm:px-6 pt-3 pb-1">
      {taskCount === 0 ? <>
        <Link to="/create-task" className="min-h-11 inline-flex items-center rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50">Tạo công việc đầu tiên</Link>
        <Link to="/upload" className="min-h-11 inline-flex items-center rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50">Tải tài liệu</Link>
        {promptButton("Lập lịch học", "Giúp tôi lập lịch học. Hãy hỏi tôi môn học, mục tiêu và thời gian rảnh trước khi đề xuất lịch.")}
      </> : <>
        {promptButton("Hôm nay cần làm gì?", "Hôm nay tôi cần làm những công việc gì?")}
        {promptButton("Việc quá hạn", "Liệt kê các công việc quá hạn chưa hoàn thành và gợi ý thứ tự xử lý.")}
        {promptButton("Ưu tiên việc nào?", "Tôi nên ưu tiên công việc nào?")}
        {promptButton("Lập kế hoạch ngày mai", "Giúp tôi lập kế hoạch cho ngày mai từ công việc và lịch hiện có, chỉ đề xuất để tôi duyệt.")}
      </>}
      {documentName && promptButton("Tóm tắt tài liệu gần đây", `Tóm tắt tài liệu "${documentName}" và dẫn nguồn những ý chính.`)}
    </nav>
  );
}

export function ConversationTabs({
  conversations,
  activeConversationId,
  onSelectConversation,
}) {
  if (!conversations.length) {
    return null;
  }

  return (
    <nav aria-label="Cuộc trò chuyện" className="chat-tabs">
      {conversations.filter((item, index) => index < 3 || item.id === activeConversationId).map((conversation) => (
        <button
          key={conversation.id}
          type="button"
          onClick={() => onSelectConversation(conversation)}
          aria-current={conversation.id === activeConversationId ? "page" : undefined}
          className="chat-tab"
          title={conversation.title || "Trò chuyện mới"}
        >
          {conversation.title || "Trò chuyện mới"}
        </button>
      ))}
    </nav>
  );
}

export function AiStatusBanner({ aiCloudStatus, getStatusMessage, onRetry }) {
  if (!aiCloudStatus || aiCloudStatus.ok) return null;
  const checking = aiCloudStatus.phase === "checking";
  return (
    <details className="mx-3 my-1 shrink-0 rounded-lg border border-amber-100 bg-amber-50 px-3 text-xs text-amber-800">
      <summary className="min-h-9 cursor-pointer py-2">{checking ? "Đang kết nối AI…" : "Chưa kết nối được AI — xem chi tiết"}</summary>
    <div role={checking ? "status" : "alert"} className="flex flex-wrap items-start gap-2 pb-2">
      {!checking && <AlertTriangle size={18} className="mt-0.5 shrink-0" />}
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{checking ? "Đang kết nối AI…" : "Chưa kết nối được AI"}</p>
        <p className="mt-1">{checking ? "Dịch vụ có thể cần ít thời gian để khởi động. Bạn vẫn có thể xem công việc và lịch." : getStatusMessage(aiCloudStatus)}</p>
      </div>
      {onRetry && <button type="button" onClick={onRetry} disabled={checking} className="shrink-0 rounded-lg border border-current px-3 py-2 text-xs font-semibold disabled:opacity-50">{checking ? "Đang kiểm tra…" : "Kiểm tra lại"}</button>}
    </div>
    </details>
  );
}

export function ChatComposer({
  fileInputRef,
  message,
  uploadingChatFile,
  onFileUpload,
  onFileButtonClick,
  onMessageChange,
  onKeyDown,
  onSend,
  isSending = false,
  disabled = false,
  onCancel,
  suggestions,
  editingLabel = "",
  onCancelEdit,
}) {
  const textareaRef = useRef(null);
  const suggestionsRef = useRef(null);
  const composing = useRef(false);
  const resize = () => {
    const element = textareaRef.current;
    if (!element?.style) return;
    element.style.height = "0px";
    const available = window.visualViewport?.height || window.innerHeight || 600;
    element.style.height = `${Math.min(element.value ? Math.max(40, element.scrollHeight) : 40, Math.min(160, available * .28))}px`;
  };
  useLayoutEffect(resize, [message]);
  useLayoutEffect(() => {
    const element = textareaRef.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    let width = -1, frame;
    const observer = new ResizeObserver(entries => { const next = entries[0]?.contentRect.width; if (next !== width) { width = next; cancelAnimationFrame(frame); frame = requestAnimationFrame(resize); } });
    observer.observe(element);
    const viewport = window.visualViewport;
    viewport?.addEventListener("resize", resize);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); viewport?.removeEventListener("resize", resize); };
  }, []);
  return (
    <div className="chat-composer">
      {editingLabel && <div className="flex items-center justify-between gap-2 pb-1 text-xs text-gray-500"><span>{editingLabel}</span><button type="button" onClick={onCancelEdit}>Hủy chỉnh sửa</button></div>}
      <div className="flex items-end gap-2 border border-gray-200 rounded-xl p-2 focus-within:border-gray-400">
        {suggestions && <details ref={suggestionsRef} className="group" onKeyDown={event => { if (event.key === "Escape") { suggestionsRef.current.open = false; textareaRef.current?.focus(); } }}><summary aria-label="Mở gợi ý câu hỏi" className="flex h-11 w-9 cursor-pointer list-none items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"><Lightbulb size={18} /></summary><div className="chat-suggestion-menu" onClick={event => { if (event.target.closest("button,a")) { suggestionsRef.current.open = false; if (!event.target.closest("a")) textareaRef.current?.focus(); } }}>{suggestions}</div></details>}
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={onFileUpload}
        />

        <button
          type="button"
          onClick={onFileButtonClick}
          disabled={uploadingChatFile || isSending || disabled}
          aria-label="Đính kèm tài liệu"
          className="w-11 h-11 shrink-0 rounded-xl text-gray-500 hover:bg-gray-100 flex items-center justify-center transition disabled:opacity-50 disabled:cursor-not-allowed"
          title="Tải lên tài liệu để TamCam AI phân tích"
        >
          <Upload size={19} />
        </button>

        <textarea
          ref={textareaRef}
          aria-label="Soạn tin nhắn"
          value={message}
          onChange={(event) => onMessageChange(event.target.value)}
          onCompositionStart={() => { composing.current = true; }}
          onCompositionEnd={() => { composing.current = false; }}
          onKeyDown={event => { if (!composing.current && event.keyCode !== 229) onKeyDown(event); }}
          placeholder="Nhập câu hỏi…"
          rows={1}
          className="min-w-0 flex-1 resize-none outline-none bg-transparent px-1 py-2 text-sm leading-6 max-h-32 placeholder:text-gray-400"
        />

        {isSending ? <button type="button" onClick={onCancel} aria-label="Dừng chờ phản hồi" title="Dừng chờ phản hồi" className="w-11 h-11 shrink-0 rounded-xl bg-gray-800 text-white flex items-center justify-center"><Square size={17} /></button> : <button
          type="button"
          onClick={onSend}
          disabled={disabled || uploadingChatFile || !message.trim()}
          aria-label="Gửi tin nhắn"
          className="w-11 h-11 shrink-0 rounded-xl bg-pink-500 hover:bg-pink-600 text-white flex items-center justify-center transition disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <Send size={19} />
        </button>}
      </div>

      {uploadingChatFile && (
        <p role="status" className="text-xs text-gray-500 mt-2">
          TamCam AI đang nhận tệp...
        </p>
      )}
    </div>
  );
}
