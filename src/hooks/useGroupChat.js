import { useEffect, useRef, useState } from "react";
import { collection, doc, limit, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { db } from "../firebase/firebase";
import { workspaceRequest } from "../services/workspaceApi";

export const CHAT_PAGE_SIZE = 30;
export const CHAT_WINDOW_LIMIT = 120;
const EMPTY_MESSAGES = Object.freeze([]);
export function latestChatWindow(sequence, size = CHAT_PAGE_SIZE) {
  return { lower: Math.max(1, sequence - size + 1), upper: sequence };
}

// No persistent cache. Bootstrap through backend authority before attaching SDK
// listeners. All state is tied to account/workspace and an effect epoch.
export function useGroupChat(user, wid, enabled) {
  const [store, setStore] = useState(null), [failure, setFailure] = useState(null), [reload, setReload] = useState(0);
  const [windowState, setWindowState] = useState(null);
  const [messageStore, setMessageStore] = useState(null), [connected, setConnected] = useState(false);
  const epoch = useRef(0), controller = useRef(null), nearBottom = useRef(true);
  const stops = useRef([]);
  const uid = user?.uid || "", scope = `${uid}:${wid}`;
  const state = store?.scope === scope ? store : null;
  const window = windowState?.scope === scope ? windowState : null;
  const messages = messageStore?.scope === scope ? messageStore.items : EMPTY_MESSAGES;
  const denied = failure?.scope === scope ? failure.message : "";
  function invalidate(message, expectedEpoch = epoch.current) {
    if (epoch.current !== expectedEpoch) return;
    epoch.current++; controller.current?.abort(); setStore(null); setMessageStore(null); setConnected(false);
    stops.current.forEach(stop => stop()); stops.current = [];
    setFailure({ scope, message });
  }
  useEffect(() => {
    const generation = ++epoch.current; const abort = new AbortController(); controller.current = abort;
    setStore(null); setMessageStore(null); setWindowState(null); setConnected(false); setFailure(null); nearBottom.current = true;
    if (!enabled || !uid || !wid) return () => abort.abort();
    const listeners = [];
    stops.current = listeners;
    const current = () => epoch.current === generation && !abort.signal.aborted;
    const fail = () => { if (current()) { invalidate("Không kiểm tra được quyền chat nhóm. Nội dung đã được ẩn. Hãy thử kết nối lại.", generation); listeners.forEach(stop => stop()); } };
    async function start() {
      try {
        const data = await workspaceRequest(user, `/${wid}/chat`, { signal: abort.signal });
        if (!current()) return;
        setStore({ ...data, scope });
        setWindowState({ ...latestChatWindow(data.channel?.lastSequence || 0), scope });
        listeners.push(onSnapshot(doc(db, "workspaces", wid, "members", uid), { includeMetadataChanges: true }, snap => {
          if (!current() || snap.metadata.fromCache) return;
          const m = snap.data();
          if (!m || m.state !== "active" || m.generation !== data.membership.generation) fail();
          else if (m.role !== "member" && m.role !== "leader") fail();
        }, fail));
        listeners.push(onSnapshot(doc(db, "workspaces", wid), { includeMetadataChanges: true }, snap => {
          if (!current() || snap.metadata.fromCache) return;
          const w = snap.data(); if (!w || !["active", "archived"].includes(w.state)) return fail();
          setStore(s => s?.scope === scope ? { ...s, workspace: { ...s.workspace, name: w.name, state: w.state } } : s);
        }, fail));
        listeners.push(onSnapshot(doc(db, "workspaces", wid, "channels", "general"), { includeMetadataChanges: true }, snap => {
          if (!current() || snap.metadata.fromCache) return;
          const c = snap.data();
          if (c && (c.workspaceId !== wid || c.type !== "general" || c.state !== "active")) return fail();
          setStore(s => s?.scope === scope ? { ...s, channel: c || null } : s);
          if (nearBottom.current) setWindowState(previous => previous?.scope === scope ? {
            ...latestChatWindow(c?.lastSequence || 0, Math.min(CHAT_WINDOW_LIMIT, Math.max(CHAT_PAGE_SIZE, previous.upper - previous.lower + 1))), scope,
          } : previous);
        }, fail));
        listeners.push(onSnapshot(doc(db, "workspaces", wid, "channels", "general", "readStates", uid), { includeMetadataChanges: true }, snap => {
          if (!current() || snap.metadata.fromCache) return;
          const read = snap.data();
          setStore(s => s?.scope === scope ? { ...s, readState: read?.generation === data.membership.generation ? read : null } : s);
        }, fail));
      } catch { fail(); }
    }
    start();
    return () => { epoch.current++; abort.abort(); listeners.forEach(stop => stop()); };
  }, [uid, wid, enabled, reload]);

  useEffect(() => {
    setMessageStore(null); setConnected(false);
    if (!state || !window || denied) return;
    const generation = epoch.current;
    // A range of consecutive server-assigned sequence slots bounds read/render
    // size. While reading older messages, the upper bound stays frozen.
    const messagesQuery = query(collection(db, "workspaces", wid, "channels", "general", "messages"),
      where("sequence", ">=", window.lower), where("sequence", "<=", window.upper), orderBy("sequence", "asc"), limit(CHAT_WINDOW_LIMIT));
    if (window.upper < 1) { setMessageStore({ scope, items: [] }); setConnected(true); return; }
    return onSnapshot(messagesQuery, { includeMetadataChanges: true }, snap => {
      if (epoch.current !== generation) return;
      if (snap.metadata.fromCache) { setConnected(false); setMessageStore(null); return; }
      const items = snap.docs.map(d => ({ ...d.data(), id: d.id }));
      if (items.some(m => m.workspaceId !== wid || m.channelId !== "general")) return invalidate("Dữ liệu chat không đúng phạm vi.", generation);
      setMessageStore({ scope, items }); setConnected(true);
    }, () => invalidate("Không còn quyền đọc hoặc kết nối chat chưa sẵn sàng. Nội dung đã được ẩn.", generation));
  }, [scope, state?.membership.generation, window?.lower, window?.upper, denied]);

  return { state, messages: denied ? EMPTY_MESSAGES : messages, window, error: denied, connected,
    isNearBottom: () => nearBottom.current, setNearBottom: value => { nearBottom.current = value; },
    latestSequence: state?.channel?.lastSequence || 0,
    unread: Math.max(0, (state?.channel?.lastSequence || 0) - (state?.readState?.lastReadSequence || 0)),
    getSignal: () => controller.current?.signal, epoch,
    invalidate, reload: () => setReload(value => value + 1),
    showLatest: (sequence = state?.channel?.lastSequence || 0) => { nearBottom.current = true; setWindowState({ ...latestChatWindow(sequence), scope }); },
    loadOlder: () => { nearBottom.current = false; setWindowState(previous => {
      if (!previous || previous.scope !== scope || previous.lower <= 1) return previous;
      const growing = previous.upper - previous.lower + 1 < CHAT_WINDOW_LIMIT;
      const upper = growing ? previous.upper : previous.lower - 1;
      return { lower: Math.max(1, (growing ? previous.lower : upper + 1) - CHAT_PAGE_SIZE), upper, scope };
    }); },
  };
}
