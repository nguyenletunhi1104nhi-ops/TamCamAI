import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../firebase/firebase";
import { useAuthUser } from "./useAuthUser";

export function useUserTasks() {
  const user = useAuthUser();
  const uid = user?.uid || "", authPending = user === undefined;
  const currentScope = useRef(uid);
  useLayoutEffect(() => { currentScope.current = uid; }, [uid]);
  const [store, setStore] = useState({ uid, tasks: [], loading: true, error: "" });
  const setTasks = useCallback(value => {
    if (!uid || currentScope.current !== uid) return;
    setStore(previous => {
      if (currentScope.current !== uid) return previous;
      const tasks = previous.uid === uid ? previous.tasks : [];
      return { uid, loading: previous.uid === uid ? previous.loading : true, error: previous.uid === uid ? previous.error : "",
        tasks: typeof value === "function" ? value(tasks) : value };
    });
  }, [uid]);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  useEffect(() => {
    setStore({ uid, tasks: [], error: "", loading: true });
    if (authPending) return;
    if (!uid) {
      setStore({ uid, tasks: [], error: "Bạn cần đăng nhập để đồng bộ công việc.", loading: false });
      return;
    }

    let active = true;
    const unsubscribe = onSnapshot(
      query(collection(db, "tasks"), where("userId", "==", uid)),
      { includeMetadataChanges: true },
      (snapshot) => {
        if (!active || currentScope.current !== uid) return;
        const tasks = snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))
          .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        // An empty cache is not evidence that the account has no tasks.
        setStore({ uid, tasks, loading: false, error: snapshot.metadata.fromCache
          ? "Chưa xác nhận được dữ liệu mới nhất. Đang chờ kết nối đồng bộ." : "" });
      },
      () => {
        if (!active || currentScope.current !== uid) return;
        setStore(previous => ({ uid, tasks: previous.uid === uid ? previous.tasks : [], loading: false,
          error: "Không thể đồng bộ công việc. Vui lòng thử lại." }));
      }
    );
    return () => { active = false; unsubscribe(); };
  }, [uid, authPending, attempt]);

  const visible = store.uid === uid;
  return { tasks: visible ? store.tasks : [], setTasks, loading: !visible || store.loading, error: visible ? store.error : "", retry };
}
