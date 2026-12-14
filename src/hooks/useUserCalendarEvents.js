import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../firebase/firebase";
import { useAuthUser } from "./useAuthUser";

export function useUserCalendarEvents() {
  const user = useAuthUser();
  const uid = user?.uid || "", authPending = user === undefined;
  const currentScope = useRef(uid);
  useLayoutEffect(() => { currentScope.current = uid; }, [uid]);
  const [store, setStore] = useState({ uid, events: [], loading: true, error: "" });
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt(value => value + 1), []);
  useEffect(() => {
    setStore({ uid, events: [], loading: true, error: "" });
    if (authPending) return;
    if (!uid) { setStore({ uid, events: [], loading: false, error: "Bạn cần đăng nhập để đồng bộ lịch." }); return; }
    let active = true;
    const unsubscribe = onSnapshot(query(collection(db, "calendarEvents"), where("userId", "==", uid)),
      { includeMetadataChanges: true }, snapshot => {
        if (!active || currentScope.current !== uid) return;
        setStore({ uid, events: snapshot.docs.map(item => ({ ...item.data(), id: item.id })), loading: false,
          error: snapshot.metadata.fromCache ? "Chưa xác nhận được dữ liệu lịch mới nhất. Đang chờ kết nối đồng bộ." : "" });
      }, () => {
        if (!active || currentScope.current !== uid) return;
        setStore(previous => ({ uid, events: previous.uid === uid ? previous.events : [], loading: false,
          error: "Không thể đồng bộ sự kiện lịch. Vui lòng thử lại." }));
      });
    return () => { active = false; unsubscribe(); };
  }, [uid, authPending, attempt]);
  const visible = store.uid === uid;
  return { events: visible ? store.events : [], loading: !visible || store.loading, error: visible ? store.error : "", retry };
}
