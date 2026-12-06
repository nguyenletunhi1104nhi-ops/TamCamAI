import { Check, Pencil, X, LoaderCircle } from "lucide-react";
import { SourceReferences } from "./SourceReferences.jsx";
import { uiLabel } from "../../../utils/uiLabels.js";
import { taskStatusLabel } from "../../../utils/taskState.js";

const labels = { createTask: "Tạo công việc", updateTask: "Cập nhật công việc", deleteTask: "Xóa công việc", createCalendarEvent: "Tạo sự kiện lịch", updateCalendarEvent: "Cập nhật sự kiện lịch", deleteCalendarEvent: "Xóa sự kiện lịch" };
export function ActionProposalCard({ proposal, target, onConfirm, onEdit, onReject, inFlight = false }) {
  const raw = { ...target, ...proposal.payload };
  const payload = Object.fromEntries(Object.entries(raw).map(([key, value]) => [key,
    ["checklist", "suggestedSteps"].includes(key) ? Array.isArray(value) ? value.filter(item => typeof item === "string" || typeof item?.title === "string") : []
      : ["allDay", "completed"].includes(key) ? value === true : typeof value === "string" ? value : ""]));
  const calendar = proposal.actionType.includes("Calendar");
  const status = proposal.executionStatus;
  const busy = status === "executing" && inFlight;
  const done = ["completed", "duplicate", "execution_succeeded_audit_failed"].includes(status) && proposal.result?.verified === true;
  const cancelled = status === "cancelled";
  const uncertain = ["unknown_execution_state", "verification_failed", "executing"].includes(status);
  const checklist = payload.checklist || payload.suggestedSteps || [];
  const errors = proposal.validationErrors || [];
  return <article className="mt-3 min-w-0 rounded-xl border border-gray-200 bg-white p-3 sm:p-4" aria-label={`Đề xuất: ${labels[proposal.actionType] || "Hành động chưa được hỗ trợ"}`}>
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs"><span className="font-medium text-pink-700">{labels[proposal.actionType] || "Chưa hỗ trợ"}</span><span className="text-gray-500">{busy ? "Đang thực hiện…" : done ? "Đã xác minh" : cancelled ? "Đã từ chối" : uncertain ? "Chưa xác định kết quả" : ["failed", "idempotency_conflict"].includes(status) ? "Cần kiểm tra" : "Chờ bạn xác nhận"}</span></div>
    <h3 className="mt-2 break-words font-semibold text-gray-900">{payload.title || "Công việc hoặc sự kiện được chọn"}</h3>
    {payload.description && <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-gray-600">{payload.description}</p>}
    <dl className="mt-3 grid grid-cols-1 gap-2 text-xs leading-5 text-gray-600 sm:grid-cols-2">
      {!calendar && <div><dt className="font-medium text-gray-800">Hạn hoàn thành</dt><dd>{payload.deadline || "Chưa đặt hạn"}</dd></div>}
      <div><dt className="font-medium text-gray-800">Lịch thực hiện</dt><dd>{payload.startDate || "Chưa đặt lịch"}{payload.endDate && payload.endDate !== payload.startDate ? ` – ${payload.endDate}` : ""}{payload.allDay ? " · Cả ngày" : [payload.startTime, payload.endTime].filter(Boolean).length ? ` · ${[payload.startTime, payload.endTime].filter(Boolean).join(" – ")}` : ""}{payload.timezone ? ` (${payload.timezone})` : ""}</dd></div>
      <div><dt className="font-medium text-gray-800">Ưu tiên</dt><dd>{uiLabel(payload.priority) || (proposal.actionType.startsWith("create") ? "Mặc định: Trung bình" : "Chưa chọn")}</dd></div>
      {(!calendar || payload.reminder) && <div><dt className="font-medium text-gray-800">Nhắc nhở</dt><dd>{payload.reminder || "Không nhắc"}</dd></div>}
      {(Object.hasOwn(proposal.payload, "status") || Object.hasOwn(proposal.payload, "completed")) && <div><dt className="font-medium text-gray-800">Trạng thái đề xuất</dt><dd>{calendar ? uiLabel(payload.status) : taskStatusLabel(payload)}</dd></div>}
    </dl>
    {checklist.length > 0 && <details className="mt-3 text-sm"><summary className="cursor-pointer font-medium text-gray-700">Checklist ({checklist.length})</summary><ul className="mt-2 space-y-1 pl-4 text-gray-600">{checklist.map((step, index) => <li className="break-words" key={index}>{typeof step === "string" ? step : step.title}</li>)}</ul></details>}
    {proposal.sources?.length > 0 && <SourceReferences sources={proposal.sources} />}
    {errors.length > 0 && <ul className="mt-3 space-y-1 text-sm text-amber-800" role="alert">{errors.map((error, index) => <li key={index}>{error}</li>)}</ul>}
    {proposal.resultMessage && <p role="status" className={`mt-3 text-sm leading-6 ${done ? "text-emerald-800" : "text-amber-800"}`}>{proposal.resultMessage}</p>}
    {!done && !cancelled && <div className="mt-4 flex flex-wrap gap-2">
      <button type="button" disabled={busy || errors.length > 0} onClick={onConfirm} className="ui-button ui-button--primary min-h-11 disabled:opacity-50">{busy ? <LoaderCircle size={16} className="animate-spin" /> : <Check size={16} />} {uncertain ? "Kiểm tra lại" : "Xác nhận"}</button>
      <button type="button" disabled={busy || uncertain} onClick={onEdit} className="ui-button ui-button--secondary min-h-11 disabled:opacity-50"><Pencil size={15} />{proposal.actionType.startsWith("delete") ? "Xem lại" : "Chỉnh sửa"}</button>
      <button type="button" disabled={busy || uncertain} onClick={onReject} className="ui-button ui-button--secondary min-h-11 disabled:opacity-50"><X size={15} />Từ chối</button>
    </div>}
  </article>;
}
