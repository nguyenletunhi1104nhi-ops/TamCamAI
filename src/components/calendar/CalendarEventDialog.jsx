import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { auth } from "../../firebase/firebase";
import {
  createAiCalendarEventWithVerification,
  updateAiCalendarEventWithVerification,
  deleteAiCalendarEventWithVerification,
} from "../../services/aiActionExecutor";

export default function CalendarEventDialog({ event, onClose }) {
  const dialogRef = useRef(null);
  const inFlight = useRef(false);
  const operation = useRef(null);
  const [fields, setFields] = useState(() => ({
    allDay: Boolean(event.allDay),
    title: event.title || "", description: event.description || "",
    startDate: event.startDate, endDate: event.endDate || event.startDate,
    startTime: event.startTime || "08:00", endTime: event.endTime || "09:00",
  }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  function update(name, value) {
    setFields((previous) => ({ ...previous, [name]: value }));
    setError("");
  }

  async function save(deleting = false) {
    if (inFlight.current) return;
    if (!deleting && (fields.allDay ? fields.endDate < fields.startDate : `${fields.endDate}T${fields.endTime}` <= `${fields.startDate}T${fields.startTime}`)) {
      setError("Thời gian kết thúc phải sau thời gian bắt đầu.");
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      const savedFields = { ...fields, ...(fields.allDay ? { startTime: "00:00", endTime: "23:59" } : {}) };
      const signature = JSON.stringify({ deleting, fields });
      if (operation.current?.signature !== signature) {
        operation.current = { signature, id: crypto.randomUUID() };
      }
      const options = { user: auth.currentUser, confirmed: true, operationId: operation.current.id };
      const result = deleting
        ? await deleteAiCalendarEventWithVerification({ ...options, eventId: event.id })
        : event.id
          ? await updateAiCalendarEventWithVerification({ ...options, eventId: event.id, updatedFields: { ...savedFields, title: fields.title.trim() } })
          : await createAiCalendarEventWithVerification({ ...options, event: {
              ...savedFields, title: fields.title.trim(), timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            } });
      if (!result.ok || !result.verified) {
        setError(result.httpStatus === 409
          ? "Khung giờ này bị trùng lịch. Hãy chọn giờ khác."
          : result.status === "unknown_execution_state"
            ? "Chưa xác nhận được kết quả. Kiểm tra lịch trước khi thử lại."
            : "Chưa lưu được thay đổi. Hãy kiểm tra kết nối và thử lại.");
        return;
      }
      onClose();
    } catch {
      setError("Chưa kết nối được dịch vụ lịch. Hãy thử lại.");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialogRef} aria-labelledby="calendar-event-heading"
      onCancel={(e) => { e.preventDefault(); if (!inFlight.current) onClose(); }}
      className="ui-panel m-auto w-[90vw] max-w-[540px] max-h-[90vh] overflow-y-auto shadow-xl backdrop:bg-black/30">
      <form onSubmit={(e) => { e.preventDefault(); save(); }}>
        <h2 id="calendar-event-heading" className="text-xl font-bold mb-5">{event.id ? "Chi tiết lịch" : "Tạo lịch mới"}</h2>
        {event.timezone && <p className="mb-4 text-sm text-gray-500">Múi giờ sự kiện: {event.timezone}</p>}
        <fieldset disabled={busy || confirmDelete} className="space-y-4 disabled:opacity-60">
          <label className="block text-sm font-semibold">Tên lịch
            <input autoFocus required pattern=".*\S.*" maxLength={90} value={fields.title} onChange={(e) => update("title", e.target.value)} className="mt-1 w-full rounded-xl border border-pink-200 p-3" />
          </label>
          <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={fields.allDay} onChange={e => update("allDay", e.target.checked)} />Cả ngày</label>
          <div className="grid grid-cols-2 gap-3">
            {[["startDate", "Ngày bắt đầu", "date"], ["endDate", "Ngày kết thúc", "date"], ["startTime", "Giờ bắt đầu", "time"], ["endTime", "Giờ kết thúc", "time"]].filter(([, , type]) => !fields.allDay || type !== "time").map(([name, label, type]) => (
              <label key={name} className="block text-sm font-semibold">{label}
                <input required type={type} value={fields[name]} onChange={(e) => update(name, e.target.value)} className="mt-1 w-full rounded-xl border border-pink-200 p-3" />
              </label>
            ))}
          </div>
          <label className="block text-sm font-semibold">Mô tả
            <textarea value={fields.description} onChange={(e) => update("description", e.target.value)} className="mt-1 w-full rounded-xl border border-pink-200 p-3" />
          </label>
        </fieldset>
        {event.taskId && <Link to={`/task/${encodeURIComponent(event.taskId)}`} className="mt-4 inline-block font-semibold text-pink-600">Mở công việc liên kết</Link>}
        {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
        {confirmDelete ? (
          <div className="mt-5 rounded-xl bg-red-50 p-4">
            <p>Xóa lịch “{event.title}”? Thao tác này không thể hoàn tác.</p>
            <div className="mt-3 flex gap-3">
              <button type="button" disabled={busy} onClick={() => save(true)} className="ui-button ui-button--danger">{busy ? "Đang xóa..." : "Xác nhận xóa"}</button>
              <button type="button" disabled={busy} onClick={() => setConfirmDelete(false)} className="ui-button ui-button--secondary">Giữ lại</button>
            </div>
          </div>
        ) : (
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            {event.id && <button type="button" disabled={busy} onClick={() => setConfirmDelete(true)} className="mr-auto rounded-xl px-4 py-2 text-red-600">Xóa lịch</button>}
            <button type="button" disabled={busy} onClick={onClose} className="ui-button ui-button--secondary">Hủy</button>
            <button type="submit" disabled={busy} className="ui-button ui-button--primary disabled:opacity-50">{busy ? "Đang lưu..." : event.id ? "Lưu thay đổi" : "Tạo lịch"}</button>
          </div>
        )}
      </form>
    </dialog>
  );
}
