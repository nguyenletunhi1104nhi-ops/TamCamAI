import { useCallback, useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../firebase/firebase";
import { useAuthUser } from "./useAuthUser";

export function useUserCalendarEvents() {
  const user = useAuthUser();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt(value => value + 1), []);
  useEffect(() => {
    setEvents([]);
    setLoading(true);
    setError("");
    if (user === undefined) return;
    if (!user) { setLoading(false); setError("Bạn cần đăng nhập để đồng bộ lịch."); return; }
    return onSnapshot(query(collection(db, "calendarEvents"), where("userId", "==", user.uid)),
      { includeMetadataChanges: true }, snapshot => {
        setEvents(snapshot.docs.map(item => ({ ...item.data(), id: item.id })));
        setLoading(false);
        setError(snapshot.metadata.fromCache ? "Chưa xác nhận được dữ liệu lịch mới nhất. Đang chờ kết nối đồng bộ." : "");
      }, () => { setLoading(false); setError("Không thể đồng bộ sự kiện lịch. Vui lòng thử lại."); });
  }, [user, attempt]);
  return { events, loading, error, retry };
}
