import { useCallback, useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../firebase/firebase";
import { useAuthUser } from "./useAuthUser";

export function useUserTasks() {
  const user = useAuthUser();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  useEffect(() => {
    setTasks([]);
    setError("");
    setLoading(true);
    if (user === undefined) return;
    if (!user) {
      setError("Bạn cần đăng nhập để đồng bộ công việc.");
      setLoading(false);
      return;
    }

    let active = true;
    const unsubscribe = onSnapshot(
      query(collection(db, "tasks"), where("userId", "==", user.uid)),
      { includeMetadataChanges: true },
      (snapshot) => {
        if (!active) return;
        setTasks(snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))
          .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0)));
        // An empty cache is not evidence that the account has no tasks.
        if (snapshot.metadata.fromCache) {
          setError("Chưa xác nhận được dữ liệu mới nhất. Đang chờ kết nối đồng bộ.");
        } else {
          setError("");
        }
        setLoading(false);
      },
      () => {
        if (!active) return;
        setError("Không thể đồng bộ công việc. Vui lòng thử lại.");
        setLoading(false);
      }
    );
    return () => { active = false; unsubscribe(); };
  }, [user, attempt]);

  return { tasks, setTasks, loading, error, retry };
}
