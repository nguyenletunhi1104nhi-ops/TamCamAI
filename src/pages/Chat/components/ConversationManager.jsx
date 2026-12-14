import { useEffect, useRef, useState } from "react";
import { Pencil, Trash2, X } from "lucide-react";

export function ConversationManager({ conversations, activeId, onSelect, onClose, onRename, onDelete, onClear, loading, error, onRetry, hasMore = false, onLoadMore }) {
  const dialogRef = useRef(null);
  const [search, setSearch] = useState("");
  const [visible, setVisible] = useState(20);
  const [editing, setEditing] = useState(null);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const previous = document.activeElement;
    dialogRef.current?.showModal?.();
    return () => previous?.focus?.();
  }, []);
  const normalized = search.toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replaceAll("đ", "d");
  const filtered = conversations.filter(item => `${item.customTitle || item.title || ""}`.toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replaceAll("đ", "d").includes(normalized));
  return <dialog ref={dialogRef} className="chat-history-dialog" aria-labelledby="chat-history-title" onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
    <div className="flex items-center justify-between gap-2"><h2 id="chat-history-title" className="text-lg font-semibold">Hội thoại của bạn</h2><button type="button" className="h-11 w-11 rounded-lg" aria-label="Đóng quản lý hội thoại" disabled={busy} onClick={onClose}><X size={18} /></button></div>
    <input aria-label="Tìm hội thoại" type="search" className="ui-input mt-3 w-full" value={search} onChange={event => { setSearch(event.target.value); setVisible(20); }} placeholder="Tìm theo tên hội thoại…" />
    {loading && <p role="status" className="mt-2 text-sm text-gray-500">Đang tải lịch sử…</p>}
    {error && <div role="alert" className="mt-2 text-sm text-amber-800"><p>{error}</p><button type="button" onClick={onRetry} className="min-h-10 underline">Thử tải lịch sử lại</button></div>}
    {notice && <p role="status" className="mt-2 text-sm text-amber-800">{notice}</p>}
    <div className="chat-history-list">{filtered.slice(0, visible).map(item => <div key={item.id} className="flex min-w-0 items-center gap-1 border-b border-gray-100 py-1">
      {editing === item.id ? <form className="flex min-w-0 flex-1 flex-wrap gap-2" onSubmit={async event => {
        event.preventDefault(); if (!title.trim() || busy) return; setBusy(true);
        try { await onRename(item.id, title.trim()); setEditing(null); setNotice("Đã đổi tên hội thoại."); } catch { setNotice("Chưa lưu được tên mới. Bạn hãy thử lại."); } finally { setBusy(false); }
      }}><input autoFocus aria-label="Tên hội thoại mới" value={title} maxLength={100} onChange={event => setTitle(event.target.value)} className="ui-input min-w-0 flex-1" /><button disabled={busy || !title.trim()} type="submit" className="ui-button ui-button--primary">Lưu tên</button><button type="button" disabled={busy} onClick={() => setEditing(null)}>Hủy</button></form>
        : <><button type="button" disabled={busy} aria-current={item.id === activeId ? "page" : undefined} className="min-h-11 min-w-0 flex-1 truncate rounded-lg px-2 text-left text-sm hover:bg-gray-50" onClick={() => { onSelect(item); onClose(); }}>{item.customTitle || item.title || "Trò chuyện mới"}</button>
          <button type="button" disabled={busy} aria-label={`Đổi tên ${item.customTitle || item.title}`} className="h-11 w-11 shrink-0 rounded-lg hover:bg-gray-50" onClick={() => { setEditing(item.id); setTitle(item.customTitle || item.title || ""); }}><Pencil size={16} /></button>
          <button type="button" disabled={busy} aria-label={`Xóa ${item.customTitle || item.title}`} className="h-11 w-11 shrink-0 rounded-lg text-gray-500 hover:bg-gray-50" onClick={async () => { setBusy(true); try { await onDelete(item); } catch { setNotice("Chưa xóa được hội thoại. Lịch sử vẫn được giữ lại."); } finally { setBusy(false); } }}><Trash2 size={16} /></button></>}
    </div>)}</div>
    {!filtered.length && !loading && <p className="py-4 text-sm text-gray-500">Chưa có hội thoại phù hợp trong danh sách đã tải.</p>}
    {filtered.length > visible && <button type="button" onClick={() => setVisible(value => value + 20)} className="ui-button ui-button--secondary w-full">Xem thêm hội thoại</button>}
    {hasMore && <><p className="mt-2 text-sm text-gray-500">Danh sách được sắp xếp theo thời gian trong phần lịch sử đã tải. Có thể còn hội thoại khác trên tài khoản.</p><button type="button" disabled={busy || loading} onClick={async () => { await onLoadMore(); setVisible(value => value + 30); }} className="ui-button ui-button--secondary mt-2 w-full">Tải thêm từ tài khoản</button></>}
    <button type="button" disabled={busy || loading || hasMore} title={hasMore ? "Tải hết lịch sử trước khi xóa tất cả" : undefined} className="mt-3 min-h-11 text-sm text-red-700 underline" onClick={async () => { setBusy(true); try { await onClear(); } catch { setNotice("Chưa xóa hết hội thoại. Các mục chưa xóa vẫn được giữ lại."); } finally { setBusy(false); } }}>Xóa tất cả hội thoại…</button>
  </dialog>;
}
