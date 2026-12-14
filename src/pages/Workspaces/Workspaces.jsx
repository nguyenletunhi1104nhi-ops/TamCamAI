import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { doc, onSnapshot, collection, query, where, orderBy, limit, startAfter } from "firebase/firestore";
import { sendEmailVerification } from "firebase/auth";
import { db } from "../../firebase/firebase";
import { useAuthUser } from "../../hooks/useAuthUser";
import { workspaceRequest, WORKSPACES_ENABLED, GROUP_CHAT_ENABLED } from "../../services/workspaceApi";
import Button from "../../components/Button/Button";
import { taskStatusLabel } from "../../utils/taskState";
import "./Workspaces.css";

const roleLabel = { owner: "Chủ nhóm", leader: "Trưởng nhóm", member: "Thành viên" };
const freshId = () => crypto.randomUUID();
export default function Workspaces() {
  const user = useAuthUser(); const { wid, iid } = useParams(); const location = useLocation(); const navigate = useNavigate();
  const taskFilter = new URLSearchParams(location.search).get("task") || "";
  const [groupStore, setGroupStore] = useState({ uid: "", items: [] }), [storedView, setView] = useState(null);
  const groups = groupStore.uid === user?.uid ? groupStore.items : [];
  const setGroups = items => setGroupStore({ uid: user?.uid, items });
  // Guard render itself, not just an effect after paint, against account/scope changes.
  const view = storedView?.actorUid === user?.uid && storedView?.workspace.id === wid && storedView?.taskFilter === taskFilter ? storedView : null;
  const [loading, setLoading] = useState(true), [error, setError] = useState("");
  const [busy, setBusy] = useState(false), [reload, setReload] = useState(0), [notice, setNotice] = useState("");
  const [inviteToken, setInviteToken] = useState(""), [inviteLink, setInviteLink] = useState("");
  const [history, setHistory] = useState([]), [cursor, setCursor] = useState("");
  const inflight = useRef(false), epoch = useRef(0), activeController = useRef(null), operations = useRef(new Map());
  const previousScope = useRef("");
  const api = (path, options) => workspaceRequest(user, path, options);
  useEffect(() => {
    const token = new URLSearchParams(location.hash.slice(1)).get("token");
    setInviteToken(token || "");
    if (token) window.history.replaceState(window.history.state, "", location.pathname + location.search);
  }, [location.key]);
  useEffect(() => {
    const generation = ++epoch.current;
    activeController.current?.abort(); inflight.current = false; setBusy(false);
    const scope = `${user?.uid || ""}:${wid || ""}:${iid || ""}:${taskFilter}`;
    if (previousScope.current !== scope) { setView(null); setGroups([]); setNotice(""); setInviteLink(""); previousScope.current = scope; }
    setError(""); setLoading(true);
    if (!user?.uid || !WORKSPACES_ENABLED) { setLoading(false); return; }
    const controller = new AbortController(); activeController.current = controller;
    const current = () => epoch.current === generation && !controller.signal.aborted;
    let unwatch = () => {}, unwatchTasks = () => {}, unwatchGroup = () => {};
    async function load() {
      try {
        const list = await workspaceRequest(user, "", { signal: controller.signal });
        if (!current()) return; setGroups(list);
        if (wid && !iid) {
          const result = await workspaceRequest(user, `/${wid}${cursor ? `?after=${encodeURIComponent(cursor)}` : ""}`, { signal: controller.signal });
          if (taskFilter) { const task = await workspaceRequest(user, `/${wid}/tasks/${encodeURIComponent(taskFilter)}`, { signal: controller.signal }); result.tasks = [task]; result.nextCursor = null; }
          if (!current()) return; setView({ ...result, actorUid: user.uid, taskFilter });
          unwatch = onSnapshot(doc(db, "workspaces", wid, "members", user.uid), snap => {
            if (!current()) return;
            if (!snap.exists() || snap.data().state !== "active" || snap.data().generation !== result.membership.generation) {
              epoch.current++; controller.abort(); setView(null); setGroups([]); setError("Bạn không còn quyền truy cập nhóm. Hãy chọn Không gian cá nhân hoặc nhóm khác."); setLoading(false); setBusy(false);
            } else if (snap.data().revision !== result.membership.revision) setReload(v => v + 1);
          }, () => { if (current()) { setView(null); setError("Chưa xác minh được quyền nhóm. Dữ liệu đã được ẩn; hãy thử tải lại."); } });
          const constraints = [where("workspaceId", "==", wid), orderBy("__name__"), ...(cursor ? [startAfter(cursor)] : []), limit(50)];
          unwatchTasks = onSnapshot(taskFilter ? doc(db, "workspaces", wid, "tasks", taskFilter) : query(collection(db, "workspaces", wid, "tasks"), ...constraints), snap => {
            if (!current()) return;
            const rows = taskFilter ? snap.exists() ? [snap] : [] : snap.docs;
            if (JSON.stringify(rows.map(d => [d.id, d.data().revision])) !== JSON.stringify(result.tasks.map(t => [t.id, t.revision]))) refresh();
          }, () => { if (current()) { setView(null); setError("Chưa kiểm tra được dữ liệu nhóm. Hãy tải lại."); } });
          unwatchGroup = onSnapshot(doc(db, "workspaces", wid), snap => {
            if (current() && snap.exists() && snap.data().revision !== result.workspace.revision) refresh();
          }, () => { if (current()) setView(null); });
        }
      } catch (e) { if (current()) { setView(null); setError(e.message); } }
      finally { if (current()) setLoading(false); }
    }
    load();
    return () => { epoch.current++; controller.abort(); unwatch(); unwatchTasks(); unwatchGroup(); };
  }, [user?.uid, wid, iid, reload, cursor, taskFilter]);

  useEffect(() => { setCursor(""); setHistory([]); operations.current.clear(); }, [user?.uid, wid, iid]);
  async function mutate(path, payload, done) {
    if (inflight.current) return;
    inflight.current = true; setBusy(true); setError(""); setNotice("");
    const generation = epoch.current;
    const signature = JSON.stringify({ uid: user?.uid, path, payload });
    const operationId = operations.current.get(signature) || freshId(); operations.current.set(signature, operationId);
    try {
      const result = await api(path, { body: { ...payload, operationId }, signal: activeController.current?.signal });
      if (epoch.current !== generation) return;
      operations.current.delete(signature); done?.(result);
    } catch (e) {
      if (epoch.current === generation) setError(e.message);
    } finally { if (epoch.current === generation) { inflight.current = false; setBusy(false); } }
  }
  function formValues(event) { event.preventDefault(); return new FormData(event.currentTarget); }
  function refresh() { setReload(v => v + 1); }
  async function verifyEmail(refreshOnly) {
    if (inflight.current || !user) return;
    inflight.current = true; setBusy(true); setError("");
    const generation = epoch.current;
    try {
      if (refreshOnly) { await user.reload(); await user.getIdToken(true); if (epoch.current === generation) setNotice(user.emailVerified ? "Email đã được xác minh. Bạn có thể chấp nhận lời mời." : "Email chưa được xác minh."); }
      else { await sendEmailVerification(user); if (epoch.current === generation) setNotice("Đã yêu cầu Firebase gửi email xác minh. Hãy kiểm tra hộp thư rồi bấm Làm mới xác minh."); }
    } catch { if (epoch.current === generation) setError("Chưa xác minh được email. Hãy thử lại sau."); }
    finally { if (epoch.current === generation) { inflight.current = false; setBusy(false); } }
  }
  if (!WORKSPACES_ENABLED) return <section className="ui-panel"><h2>Không gian nhóm</h2><p>Chức năng chưa được bật trên môi trường này.</p><Link to="/dashboard">Về không gian cá nhân</Link></section>;
  const manage = ["owner", "leader"].includes(view?.workspace.role), active = view?.workspace.state === "active";
  return <section className="workspace-page" aria-busy={loading || busy}>
    <div className="workspace-toolbar">
      <Link to="/dashboard">Không gian cá nhân</Link>
      <label>Không gian nhóm <select aria-label="Chuyển không gian nhóm" value={wid && !iid ? wid : ""} onChange={e => navigate(e.target.value ? `/workspaces/${e.target.value}` : "/workspaces")}>
        <option value="">Chọn nhóm</option>{groups.map(g => <option key={g.id} value={g.id}>{g.name} · {roleLabel[g.role]}</option>)}
      </select></label>
      <Button variant="secondary" onClick={refresh} disabled={busy}>Tải lại</Button>
      {wid && !iid && GROUP_CHAT_ENABLED && <Link to={`/workspaces/${wid}/chat`}>Trò chuyện nhóm</Link>}
      {taskFilter && <Link to={`/workspaces/${wid}`}>Tất cả công việc nhóm</Link>}
    </div>
    {error && <div role="alert" className="workspace-error">{error}</div>}
    {notice && <p role="status">{notice}</p>}
    {loading && !view ? <p role="status">Đang kiểm tra quyền và tải dữ liệu nhóm…</p> : iid ? <div className="ui-panel workspace-stack">
      <h2>Tham gia nhóm học tập</h2><p>Chỉ tài khoản có email nhận lời mời đã xác minh mới được tham gia.</p>
      <div className="workspace-actions"><Button disabled={busy} onClick={() => verifyEmail(false)}>Gửi email xác minh</Button><Button variant="secondary" disabled={busy} onClick={() => verifyEmail(true)}>Làm mới xác minh</Button></div>
      {inviteToken ? <Button disabled={busy} onClick={() => mutate(`/${wid}/invitations/${iid}/accept`, { token: inviteToken }, () => { setInviteToken(""); navigate(`/workspaces/${wid}`); })}>Chấp nhận lời mời</Button> : <p>Hãy mở lại liên kết lời mời để tiếp tục. Mã mời không được lưu trên trình duyệt.</p>}
    </div> : !wid ? <div className="ui-panel workspace-stack">
      <h2>Nhóm học tập</h2><p>Công việc nhóm được lưu riêng với dữ liệu cá nhân. AI nhóm chưa được hỗ trợ.</p>
      {!groups.length && <p>Bạn chưa tham gia nhóm nào.</p>}
      <form onSubmit={e => { const form = formValues(e); mutate("", { name: form.get("name"), description: form.get("description") }, r => navigate(`/workspaces/${r.id}`)); }} className="workspace-stack">
        <h3>Tạo nhóm mới</h3><label>Tên nhóm<input name="name" required maxLength={100} /></label><label>Mô tả<textarea name="description" maxLength={1000} /></label><Button type="submit" disabled={busy}>Tạo nhóm</Button>
      </form>
    </div> : view ? <>
      <div className="ui-panel workspace-stack"><h2>{view.workspace.name}</h2><p>{roleLabel[view.workspace.role]} · {active ? "Nhóm đang hoạt động" : "Nhóm đã lưu trữ"}</p><p>{view.workspace.description}</p>
        <h3>Thành viên</h3><ul className="workspace-members">{view.members.map(m => <li key={m.uid}><span>{m.displayName} · {roleLabel[m.role]}</span>
          {view.workspace.role === "owner" && m.role !== "owner" && <Button variant="secondary" disabled={busy} onClick={() => { if (window.confirm(`Thu hồi quyền của ${m.displayName}? Công việc nhóm được giữ lại.`)) mutate(`/${wid}/members/${m.uid}/revoke`, { expectedRevision: m.revision }, refresh); }}>Thu hồi quyền</Button>}</li>)}</ul>
        {manage && active && <form className="workspace-actions" onSubmit={e => { const form = formValues(e); mutate(`/${wid}/invitations`, { email: form.get("email") }, r => { setInviteLink(r.token ? `${window.location.origin}/workspaces/${wid}/invitations/${r.id}#token=${r.token}` : ""); setNotice(r.token ? "Đã tạo liên kết. Hãy sao chép và gửi riêng cho đúng người nhận." : "Lời mời đã tạo ở lần trước; mã không được lưu lại. Hãy tạo lời mời mới nếu cần liên kết."); }); }}>
          <label>Email người nhận<input name="email" type="email" required maxLength={254} /></label><Button type="submit" disabled={busy}>Mời thành viên</Button>
        </form>}
        {inviteLink && <label>Liên kết mời (chỉ hiển thị lần này)<input readOnly value={inviteLink} onFocus={e => e.target.select()} /></label>}
        {manage && view.invitations?.length > 0 && <details><summary>Lời mời chưa sử dụng (tối đa 50)</summary><ul>{view.invitations.map(i => <li key={i.id}>Lời mời {i.id.slice(0, 8)} · {i.state === "expired" ? "Đã hết hạn" : "Đang chờ"} · {new Date(i.expiresAtMs).toLocaleString("vi-VN")}</li>)}</ul></details>}
      </div>
      {manage && active && <form className="ui-panel workspace-stack" onSubmit={e => { const element = e.currentTarget; const form = formValues(e); mutate(`/${wid}/tasks`, { title: form.get("title"), description: form.get("description"), deadline: form.get("deadline"), priority: form.get("priority"), assigneeId: form.get("assigneeId"), checklist: String(form.get("checklist") || "").split("\n").map(s => s.trim()).filter(Boolean) }, () => { element.reset(); refresh(); }); }}>
        <h3>Tạo công việc nhóm</h3><label>Tên công việc<input name="title" required maxLength={90} /></label><label>Mô tả<textarea name="description" maxLength={5000} /></label>
        <div className="workspace-fields"><label>Hạn hoàn thành<input name="deadline" type="date" /></label><label>Ưu tiên<select name="priority" defaultValue="Trung bình"><option>Thấp</option><option>Trung bình</option><option>Cao</option></select></label>
          <label>Giao cho<select name="assigneeId" aria-label="Giao cho"><option value="">Chưa phân công</option>{view.members.map(m => <option key={m.uid} value={m.uid}>{m.displayName}</option>)}</select></label></div>
        <label>Các bước cần làm (mỗi dòng một bước, tối đa 20)<textarea name="checklist" /></label><Button type="submit" disabled={busy}>Tạo công việc</Button>
      </form>}
      <div className="workspace-stack"><h3>Công việc chung</h3>{!view.tasks.length && <p>Chưa có công việc trong trang này.</p>}
        {view.tasks.map(t => { const canProgress = active && t.status !== "cancelled" && (manage || t.assigneeId === user?.uid && t.assigneeGeneration === view.membership.generation);
          const assignee = view.members.find(m => m.uid === t.assigneeId);
          return <article className="ui-panel workspace-stack" key={t.id}>
            <h4>{t.title}</h4><p className="workspace-description">{t.description}</p>
            {GROUP_CHAT_ENABLED && active && <Link to={`/workspaces/${wid}/chat?shareTask=${encodeURIComponent(t.id)}`}>Chia sẻ trong chat nhóm</Link>}
            <p>{t.deadline ? `Hạn hoàn thành: ${t.deadline}` : "Chưa đặt hạn"} · Ưu tiên: {t.priority}</p>
            <p>{assignee?.displayName || "Chưa có thành viên đang hoạt động"}{t.needsReassignment ? " · Cần phân công lại" : ""}</p>
            {manage && active && <label>Phân công<select disabled={busy} value={t.needsReassignment ? "" : t.assigneeId || ""} onChange={e => mutate(`/${wid}/tasks/${t.id}/assign`, { expectedRevision: t.revision, assigneeId: e.target.value }, refresh)}><option value="">Chưa phân công</option>{view.members.map(m => <option key={m.uid} value={m.uid}>{m.displayName}</option>)}</select></label>}
            {canProgress ? <label>Trạng thái<select aria-label="Trạng thái" disabled={busy} value={t.status} onChange={e => mutate(`/${wid}/tasks/${t.id}/progress`, { expectedRevision: t.revision, status: e.target.value }, refresh)}><option value="todo">Chưa bắt đầu</option><option value="in_progress">Đang thực hiện</option><option value="completed">Đã hoàn thành</option></select></label> : <p>{taskStatusLabel(t)}</p>}
            <ul className="workspace-checklist">{t.checklist.map(item => <li key={item.id}><label><input type="checkbox" checked={item.completed} disabled={!canProgress || busy} onChange={e => mutate(`/${wid}/tasks/${t.id}/progress`, { expectedRevision: t.revision, itemId: item.id, completed: e.target.checked }, refresh)} />{item.title}</label></li>)}</ul>
            <p>Checklist: {t.checklist.filter(item => item.completed).length}/{t.checklist.length} bước · Trạng thái công việc được cập nhật riêng.</p>
          </article>;
        })}
        <div className="workspace-actions"><Button variant="secondary" disabled={busy || !history.length} onClick={() => { setCursor(history.at(-1)); setHistory(items => items.slice(0, -1)); }}>Trang trước</Button><Button variant="secondary" disabled={busy || !view.nextCursor} onClick={() => { setHistory(items => [...items, cursor]); setCursor(view.nextCursor); }}>Trang tiếp</Button></div>
      </div>
    </> : <p>Chưa có dữ liệu nhóm được phép hiển thị. Bạn có thể tải lại hoặc quay về không gian cá nhân.</p>}
  </section>;
}
