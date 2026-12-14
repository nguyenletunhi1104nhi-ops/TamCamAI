import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import Button from "../../components/Button/Button";
import { useAuthUser } from "../../hooks/useAuthUser";
import { useGroupChat, CHAT_WINDOW_LIMIT } from "../../hooks/useGroupChat";
import { useGroupChatReferences } from "../../hooks/useGroupChatReferences";
import { GROUP_CHAT_ENABLED, WORKSPACES_ENABLED, workspaceRequest } from "../../services/workspaceApi";
import { taskStatusLabel, toDate } from "../../utils/taskState";
import { GROUP_CHAT_RETENTION_NOTICE, GROUP_CHAT_DELETE_CONFIRMATION } from "../../utils/groupChatPrivacy.js";
import "./GroupChat.css";

const formatTime = value => { const date = toDate(value); return date ? date.toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" }) : "Đang xác nhận thời gian"; };
function MessageText({ content }) {
  return <p className="gc-text">{content.split(/(https?:\/\/[^\s<>]+)/g).map((part, index) => {
    if (!/^https?:\/\//i.test(part)) return part;
    try { const url = new URL(part); if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) return part;
      return <a key={index} href={url.href} target="_blank" rel="noopener noreferrer">{part}</a>;
    } catch { return part; }
  })}</p>;
}
function ReplyPreview({ message }) {
  return <blockquote className="gc-reply">{message === undefined ? "Đang kiểm tra tin được trả lời…" : !message ? "Tin nhắn không còn khả dụng" : message.deletedAt ? "Tin nhắn đã xóa" : <><strong>{message.senderName}</strong><span>{message.content.slice(0, 160) || "Công việc được chia sẻ"}</span></>}</blockquote>;
}
function TaskReferenceCard({ task, member, wid }) {
  if (task === undefined) return <p>Đang kiểm tra công việc…</p>;
  if (!task) return <p>Công việc không còn tồn tại hoặc không thể truy cập.</p>;
  return <div className="gc-task"><strong>{task.title}</strong><span>{taskStatusLabel(task)} · {task.deadline ? `Hạn: ${task.deadline}` : "Chưa đặt hạn"}</span>
    <span>{!task.assigneeId ? "Chưa phân công" : member === undefined ? "Đang kiểm tra người được giao…" : member?.state === "active" && member.generation === task.assigneeGeneration ? member.displayName : "Cần phân công lại"}</span>
    <Link to={`/workspaces/${wid}?task=${encodeURIComponent(task.id)}`}>Mở chi tiết công việc</Link></div>;
}
function MessageBubble({ message, own, mutable, reply, task, member, wid, onReply, request }) {
  const [editing, setEditing] = useState(false), [draft, setDraft] = useState(""), [error, setError] = useState("");
  const [busy, setBusy] = useState(false); const lock = useRef(false), operation = useRef(null);
  async function action(type, payload) {
    if (lock.current) return; lock.current = true; setBusy(true); setError("");
    const signature = JSON.stringify({ type, payload, revision: message.revision });
    if (operation.current?.signature !== signature) operation.current = { signature, id: crypto.randomUUID() };
    try { await request(`/messages/${message.id}/${type}`, { ...payload, expectedRevision: message.revision, operationId: operation.current.id }); operation.current = null; setEditing(false); }
    catch (e) { setError(e.message); }
    finally { lock.current = false; setBusy(false); }
  }
  return <article className={`gc-message${own ? " gc-message--own" : ""}`} data-message-id={message.id}>
    <span className="gc-avatar" aria-hidden="true">{Array.from(message.senderName || "?")[0]}</span>
    <div className="gc-bubble"><div className="gc-message-meta"><strong>{message.senderName}</strong><time dateTime={toDate(message.createdAt)?.toISOString()}>{formatTime(message.createdAt)}</time></div>
      {message.deletedAt ? <p className="gc-deleted">Tin nhắn đã xóa</p> : <>
        {message.replyTo && <ReplyPreview message={reply} />}
        {editing ? <form className="gc-editor" onSubmit={e => { e.preventDefault(); action("edit", { content: draft }); }}>
          <label>Nội dung chỉnh sửa<textarea aria-label="Nội dung chỉnh sửa" value={draft} maxLength={4000} onChange={e => setDraft(e.target.value)} /></label>
          <div className="gc-actions"><Button type="submit" disabled={busy || !draft.trim() && message.type === "text"}>Lưu chỉnh sửa</Button><Button variant="secondary" disabled={busy} onClick={() => setEditing(false)}>Hủy sửa</Button></div>
        </form> : <MessageText content={message.content} />}
        {message.taskId && <TaskReferenceCard task={task} member={member} wid={wid} />}
        <div className="gc-actions">{mutable && <button type="button" onClick={() => onReply(message)}>Trả lời</button>}
          {own && mutable && <><button type="button" disabled={busy} onClick={() => { setDraft(message.content); setEditing(true); setError(""); }}>Sửa</button><button type="button" disabled={busy} onClick={() => { if (window.confirm(GROUP_CHAT_DELETE_CONFIRMATION)) action("delete", {}); }}>Xóa</button></>}
          <span>{message.editedAt ? "Đã chỉnh sửa" : "Đã gửi"}</span></div>
      </>}{error && <p role="alert">{error}</p>}
    </div>
  </article>;
}

export default function GroupChat() {
  const user = useAuthUser(), { wid } = useParams(), location = useLocation(), navigate = useNavigate();
  const enabled = GROUP_CHAT_ENABLED && WORKSPACES_ENABLED;
  const chat = useGroupChat(user, wid, enabled), scope = `${user?.uid || ""}:${wid}`;
  const [draft, setDraft] = useState(""), [reply, setReply] = useState(null), [taskId, setTaskId] = useState(null);
  const [outbox, setOutbox] = useState([]), [error, setError] = useState(""), [visible, setVisible] = useState(() => document.visibilityState === "visible");
  const [readTrigger, setReadTrigger] = useState(0);
  const [composerScope, setComposerScope] = useState(scope), [sendingState, setSendingState] = useState(false);
  const feed = useRef(null), input = useRef(null), sending = useRef(false), readPending = useRef(null), scrollIntent = useRef(null), ownerScope = useRef(scope), draftVersion = useRef(0);
  const taskQuery = new URLSearchParams(location.search).get("shareTask");
  const tasks = useGroupChatReferences(user?.uid, wid, "task", [...chat.messages.map(m => m.taskId), taskId], Boolean(chat.state) && !chat.error);
  const replies = useGroupChatReferences(user?.uid, wid, "reply", chat.messages.map(m => m.replyTo), Boolean(chat.state) && !chat.error);
  const members = useGroupChatReferences(user?.uid, wid, "member", Object.values(tasks).map(t => t?.assigneeId), Boolean(chat.state) && !chat.error);
  const mutable = chat.state?.workspace.state === "active" && !chat.error && chat.connected;
  const ownOutbox = outbox.filter(item => item.scope === scope);
  const viewDraft = composerScope === scope ? draft : "";
  useEffect(() => { ownerScope.current = scope; setComposerScope(scope); setDraft(""); setReply(null); setTaskId(null); setOutbox([]); setError(""); sending.current = false; setSendingState(false); readPending.current = null; scrollIntent.current = { type: "bottom" }; }, [scope]);
  useEffect(() => { if (chat.error) { setDraft(""); setReply(null); setTaskId(null); setOutbox([]); sending.current = false; setSendingState(false); } }, [chat.error]);
  useEffect(() => { if (taskQuery && chat.state && !chat.error) setTaskId(taskQuery); }, [taskQuery, Boolean(chat.state), chat.error]);
  useEffect(() => { const update = () => { setVisible(document.visibilityState === "visible"); setReadTrigger(v => v + 1); }; document.addEventListener("visibilitychange", update); return () => document.removeEventListener("visibilitychange", update); }, []);
  useLayoutEffect(() => { if (input.current) { input.current.style.height = "auto"; input.current.style.height = `${Math.min(160, input.current.scrollHeight)}px`; } }, [viewDraft]);
  useLayoutEffect(() => {
    if (!feed.current || !chat.connected) return;
    const intent = scrollIntent.current;
    if (chat.isNearBottom() || intent?.type === "bottom") feed.current.scrollTop = feed.current.scrollHeight;
    else if (intent?.type === "prepend") feed.current.scrollTop = intent.top + feed.current.scrollHeight - intent.height;
    scrollIntent.current = null;
  }, [chat.messages, chat.connected]);
  useEffect(() => {
    // A listener can observe a commit before its HTTP acknowledgement fails.
    // Keep that operation key until HTTP success, so retry cannot duplicate it.
    setOutbox(items => { const filtered = items.filter(item => item.status !== "sent" || item.scope !== scope || !chat.messages.some(m => m.senderId === user?.uid && m.clientRequestId === item.operationId)); return filtered.length === items.length ? items : filtered; });
  }, [outbox, chat.messages, scope, user?.uid]);

  async function request(suffix, body) {
    const generation = chat.epoch.current;
    try { return await workspaceRequest(user, `/${wid}/chat${suffix}`, { body, signal: chat.getSignal() }); }
    catch (e) { if ([401, 403, 404].includes(e.status) && chat.epoch.current === generation) chat.invalidate("Bạn không còn quyền thực hiện thao tác hoặc dữ liệu không còn khả dụng.", generation); throw e; }
  }
  useEffect(() => {
    const last = chat.messages.at(-1);
    if (!mutable || !visible || !chat.isNearBottom() || !last || last.sequence <= (chat.state?.readState?.lastReadSequence || 0)) return;
    const generation = chat.epoch.current;
    const timer = setTimeout(async () => {
      if (document.visibilityState !== "visible" || !chat.isNearBottom() || chat.epoch.current !== generation) return;
      if (readPending.current?.sequence !== last.sequence) readPending.current = { sequence: last.sequence, operationId: crypto.randomUUID() };
      try { await request("/read", { messageId: last.id, operationId: readPending.current.operationId }); }
      catch { /* Honest server unread cursor stays unchanged. Next visible update may retry. */ }
    }, 5000);
    return () => clearTimeout(timer);
  }, [chat.messages.at(-1)?.sequence, chat.state?.readState?.lastReadSequence, mutable, visible, readTrigger]);

  async function send(item) {
    if (sending.current || !mutable) return; sending.current = true; setSendingState(true); setError("");
    const generation = chat.epoch.current;
    setOutbox(items => [...items.filter(old => old.operationId !== item.operationId), { ...item, status: "sending" }]);
    try {
      const result = await request("/messages", { operationId: item.operationId, content: item.content, ...(item.replyTo ? { replyTo: item.replyTo } : {}), ...(item.taskId ? { taskId: item.taskId } : {}) });
      if (chat.epoch.current !== generation || ownerScope.current !== item.scope) return;
      setOutbox(items => items.map(old => old.operationId === item.operationId ? { ...old, status: "sent", id: result.id } : old));
      if (draftVersion.current === item.draftVersion) setDraft("");
      setReply(previous => previous?.id === item.replyTo ? null : previous);
      setTaskId(previous => previous === item.taskId ? null : previous);
      scrollIntent.current = { type: "bottom" }; chat.showLatest(result.sequence);
      if (taskQuery) navigate(location.pathname, { replace: true });
    } catch (e) { if (chat.epoch.current === generation) { setError(e.message); setOutbox(items => items.map(old => old.operationId === item.operationId ? { ...old, status: "failed" } : old)); } }
    finally { if (chat.epoch.current === generation) { sending.current = false; setSendingState(false); } }
  }
  function submit(event) {
    event?.preventDefault(); if (!viewDraft.trim() && !taskId || sending.current || !mutable) return;
    const payload = { scope, content: viewDraft, replyTo: reply?.id || null, taskId };
    const retry = ownOutbox.find(item => item.status === "failed" && item.content === payload.content && item.replyTo === payload.replyTo && item.taskId === payload.taskId);
    send(retry || { ...payload, operationId: crypto.randomUUID(), draftVersion: draftVersion.current });
  }
  if (!enabled) return <section className="ui-panel"><h2>Trò chuyện nhóm</h2><p>Chat nhóm chưa được bật trên môi trường này.</p><Link to={`/workspaces/${wid}`}>Về công việc nhóm</Link></section>;
  return <section className="group-chat-page" aria-label="Trò chuyện giữa các thành viên">
    <header className="gc-header"><div><h2>{chat.state?.workspace.name || "Trò chuyện nhóm"}</h2><p>Kênh Chung · Không dùng AI</p></div><div className="gc-header-actions">
      <Link to={`/workspaces/${wid}`}>Công việc nhóm</Link><Link to="/workspaces">Chọn nhóm</Link>
      {chat.state && <span title="Tính từ mốc đã đọc, gồm cả dòng tin đã xóa." aria-label={`${chat.unread} tin chưa đọc`}>Chưa đọc: {chat.unread}</span>}
    </div></header>
    <details className="gc-privacy"><summary>Lưu giữ tin nhắn đã xóa</summary><p>{GROUP_CHAT_RETENTION_NOTICE}</p></details>
    {chat.error ? <div role="alert" className="gc-error">{chat.error}<Button variant="secondary" onClick={chat.reload}>Kết nối lại</Button><Link to="/dashboard">Không gian cá nhân</Link></div> : !chat.state ? <p role="status">Đang kiểm tra quyền truy cập…</p> : <>
      {!chat.connected && <p role="status" className="gc-connection">Đang kết nối thời gian thực; nội dung được ẩn tới khi máy chủ phản hồi.</p>}
      {chat.state.workspace.state === "archived" && <p className="gc-connection">Nhóm đã lưu trữ. Chỉ xem lịch sử.</p>}
      <div className="gc-feed" ref={feed} tabIndex={0} aria-label="Tin nhắn nhóm" onScroll={() => { if (!feed.current || !chat.connected || scrollIntent.current) return; const node = feed.current; chat.setNearBottom(chat.window?.upper === chat.latestSequence && node.scrollHeight - node.scrollTop - node.clientHeight < 48); setReadTrigger(v => v + 1); }}>
        {chat.window?.lower > 1 && <Button variant="secondary" onClick={() => { const expanded = chat.window.upper - chat.window.lower + 1 < CHAT_WINDOW_LIMIT; scrollIntent.current = expanded ? { type: "prepend", height: feed.current.scrollHeight, top: feed.current.scrollTop } : { type: "olderPage" }; chat.loadOlder(); }}>Tải tin nhắn cũ hơn</Button>}
        {chat.connected && !chat.messages.length && !ownOutbox.length && <p className="gc-empty">Chưa có tin nhắn trong khoảng đang xem.</p>}
        {chat.messages.map(message => <MessageBubble key={`${scope}:${message.id}`} message={message} own={message.senderId === user?.uid} mutable={mutable} wid={wid} reply={replies[message.replyTo]} task={tasks[message.taskId]} member={members[tasks[message.taskId]?.assigneeId]} onReply={m => { setReply(m); draftVersion.current++; input.current?.focus(); }} request={request} />)}
        {ownOutbox.filter(item => !chat.messages.some(m => m.clientRequestId === item.operationId && m.senderId === user?.uid)).map(item => <div className="gc-outbox" key={item.operationId}><MessageText content={item.content} /><span>{item.status === "sent" ? "Đã gửi; đang nhận bản lưu từ máy chủ" : item.status === "failed" ? "Gửi thất bại" : "Đang gửi…"}</span>{item.status === "failed" && <Button variant="secondary" disabled={!mutable || sendingState} onClick={() => send(item)}>Thử lại tin nhắn</Button>}</div>)}
      </div>
      {chat.window?.upper < chat.latestSequence && <Button variant="secondary" className="gc-latest" onClick={() => { scrollIntent.current = { type: "bottom" }; chat.showLatest(); }}>Về tin nhắn mới nhất ({chat.latestSequence - chat.window.upper} tin mới hơn)</Button>}
      <form className="gc-composer" onSubmit={submit}>
        {reply && <div className="gc-composer-preview"><span>Đang trả lời {reply.senderName}</span><Button iconOnly variant="secondary" aria-label="Bỏ trả lời" onClick={() => { setReply(null); draftVersion.current++; }}>×</Button></div>}
        {taskId && <div className="gc-composer-preview"><TaskReferenceCard task={tasks[taskId]} member={members[tasks[taskId]?.assigneeId]} wid={wid} /><Button iconOnly variant="secondary" aria-label="Bỏ công việc đính kèm" onClick={() => { setTaskId(null); draftVersion.current++; }}>×</Button></div>}
        {error && <p role="alert">{error}</p>}
        <label className="gc-input-label">Tin nhắn<textarea aria-label="Tin nhắn" ref={input} value={viewDraft} maxLength={4000} disabled={!mutable} placeholder="Nhắn cho các thành viên…" onChange={e => { setDraft(e.target.value); draftVersion.current++; }} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229 && window.matchMedia("(pointer: fine)").matches) { e.preventDefault(); submit(); } }} /></label>
        <div className="gc-composer-actions"><Link to={`/workspaces/${wid}`}>Chọn công việc để chia sẻ</Link><Button type="submit" disabled={!mutable || sendingState || !viewDraft.trim() && !taskId || Boolean(taskId && !tasks[taskId])}>Gửi tin nhắn</Button></div>
      </form>
    </>}
  </section>;
}
