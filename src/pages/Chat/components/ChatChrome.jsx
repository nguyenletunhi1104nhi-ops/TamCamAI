import { AlertTriangle, Bot, Plus, Send, Trash2, Upload } from "lucide-react";
import { Link } from "react-router-dom";
import TaskSyncError from "../../../components/task/TaskSyncError";

export function ChatHeader({
  loadingTasks,
  taskCount,
  tasksError,
  onRetryTasks,
  onClearChatHistory,
  onNewConversation,
}) {
  return (
    <>
    <div className="px-7 py-5 border-b border-pink-100 flex items-center justify-between gap-4">
      <div className="flex items-center gap-4 min-w-0">
        <div className="w-12 h-12 rounded-2xl bg-pink-500 text-white flex items-center justify-center flex-shrink-0">
          <Bot size={24} />
        </div>

        <div className="min-w-0">
          <h1 className="text-xl font-bold">TamCam AI</h1>

          <p className="text-sm text-gray-500 truncate">
            {loadingTasks ? "Đang tải công việc..." : tasksError ? "Chưa đồng bộ được công việc" : taskCount === 0 ? "Bạn chưa có công việc nào" : `Đã kết nối ${taskCount} công việc`}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        <button
          type="button"
          onClick={onClearChatHistory}
          className="h-11 w-11 rounded-xl border border-pink-100 text-gray-500 hover:bg-pink-50 hover:text-pink-600 flex items-center justify-center transition"
          title="Xóa lịch sử chat và tài liệu đã lưu tạm"
        >
          <Trash2 size={17} />
        </button>

        <button
          type="button"
          onClick={onNewConversation}
          className="h-11 px-4 rounded-xl border border-pink-200 text-pink-600 hover:bg-pink-50 font-semibold flex items-center gap-2 transition"
        >
          <Plus size={18} />
          Chat mới
        </button>
      </div>
    </div>
    {!loadingTasks && tasksError && <TaskSyncError error={tasksError} onRetry={onRetryTasks} />}
    </>
  );
}

export function ChatQuickActions({ loading, error, taskCount, onPrompt }) {
  if (loading || error) return null;
  const promptButton = (label, prompt) => (
    <button key={label} type="button" onClick={() => onPrompt(prompt)} className="rounded-xl border border-pink-200 px-3 py-2 text-sm text-pink-700 hover:bg-pink-50">{label}</button>
  );
  return (
    <nav aria-label="Gợi ý bắt đầu" className="flex flex-wrap gap-2 px-5 py-3">
      {taskCount === 0 ? <>
        <Link to="/create-task" className="rounded-xl border border-pink-200 px-3 py-2 text-sm text-pink-700 hover:bg-pink-50">Tạo công việc đầu tiên</Link>
        <Link to="/upload" className="rounded-xl border border-pink-200 px-3 py-2 text-sm text-pink-700 hover:bg-pink-50">Tải tài liệu</Link>
        {promptButton("Lập lịch học", "Giúp tôi lập lịch học. Hãy hỏi tôi môn học, mục tiêu và thời gian rảnh trước khi đề xuất lịch.")}
      </> : <>
        {promptButton("Hôm nay cần làm gì?", "Hôm nay tôi cần làm những công việc gì?")}
        {promptButton("Việc quá hạn", "Liệt kê các công việc quá hạn chưa hoàn thành và gợi ý thứ tự xử lý.")}
      </>}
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
    <div className="px-5 py-3 border-b border-pink-100 bg-white flex gap-2 overflow-x-auto">
      {conversations.slice(0, 8).map((conversation) => (
        <button
          key={conversation.id}
          type="button"
          onClick={() => onSelectConversation(conversation)}
          className={`h-9 max-w-[220px] px-3 rounded-xl text-sm truncate border transition ${
            conversation.id === activeConversationId
              ? "bg-pink-500 border-pink-500 text-white"
              : "bg-white border-pink-100 text-gray-600 hover:bg-pink-50"
          }`}
          title={conversation.title || "Chat mới"}
        >
          {conversation.title || "Chat mới"}
        </button>
      ))}
    </div>
  );
}

export function AiStatusBanner({ aiCloudStatus, getStatusMessage, onRetry }) {
  if (!aiCloudStatus || aiCloudStatus.ok) return null;
  const checking = aiCloudStatus.phase === "checking";
  return (
    <div role={checking ? "status" : "alert"} className={`mx-5 mt-4 flex flex-wrap items-start gap-3 rounded-2xl border px-4 py-3 text-sm ${checking ? "border-gray-200 bg-gray-50 text-gray-600" : "border-amber-100 bg-amber-50 text-amber-700"}`}>
      {!checking && <AlertTriangle size={18} className="mt-0.5 shrink-0" />}
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{checking ? "Đang kết nối AI…" : "Chưa kết nối được AI"}</p>
        <p className="mt-1">{checking ? "Dịch vụ có thể cần ít thời gian để khởi động. Bạn vẫn có thể xem công việc và lịch." : getStatusMessage(aiCloudStatus)}</p>
      </div>
      {onRetry && <button type="button" onClick={onRetry} disabled={checking} className="shrink-0 rounded-lg border border-current px-3 py-2 text-xs font-semibold disabled:opacity-50">{checking ? "Đang kiểm tra…" : "Kiểm tra lại"}</button>}
    </div>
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
}) {
  return (
    <div className="p-5 border-t border-pink-100 bg-white">
      <div className="flex items-end gap-3 border border-pink-200 rounded-2xl p-3 focus-within:border-pink-400">
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={onFileUpload}
        />

        <button
          type="button"
          onClick={onFileButtonClick}
          disabled={uploadingChatFile}
          className="w-11 h-11 rounded-xl border border-pink-200 text-pink-500 hover:bg-pink-50 flex items-center justify-center transition disabled:opacity-50 disabled:cursor-not-allowed"
          title="Upload tài liệu để TamCam AI phân tích"
        >
          <Upload size={19} />
        </button>

        <textarea
          value={message}
          onChange={(event) => onMessageChange(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Hỏi TamCam AI về công việc của bạn..."
          rows={1}
          className="flex-1 resize-none outline-none px-2 py-2 max-h-32"
        />

        <button
          type="button"
          onClick={onSend}
          disabled={!message.trim()}
          className="w-11 h-11 rounded-xl bg-pink-500 hover:bg-pink-600 text-white flex items-center justify-center transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Send size={19} />
        </button>
      </div>

      {uploadingChatFile && (
        <p className="text-sm text-pink-500 mt-2">
          TamCam AI đang nhận file...
        </p>
      )}
    </div>
  );
}
