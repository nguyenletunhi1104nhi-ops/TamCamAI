import StateMessage from "../../components/ui/StateMessage";
import { useAuthUser } from "../../hooks/useAuthUser";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../../firebase/firebase";

import TaskHeader from "../../components/taskDetail/TaskHeader";
import TaskInfo from "../../components/taskDetail/TaskInfo";
import Checklist from "../../components/taskDetail/Checklist";
import ReminderCard from "../../components/taskDetail/ReminderCard";
import ActionButtons from "../../components/taskDetail/ActionButtons";

function TaskDetail() {
  const { id } = useParams();
  const user = useAuthUser();

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setTask(null);
    if (user === undefined) return;
    if (!user) { setLoading(false); return; }
    return onSnapshot(doc(db, "tasks", id), snapshot => {
      const data = snapshot.exists() ? { ...snapshot.data(), id: snapshot.id } : null;
      setTask(data?.userId === user.uid ? data : null);
      setLoading(false);
    }, () => { setTask(null); setLoading(false); });
  }, [id, user]);

  if (loading) {
    return <StateMessage variant="loading" title="Đang tải chi tiết công việc..." />;
  }

  if (!task) {
    return <p className="text-red-500">Không tìm thấy công việc.</p>;
  }

  return (
    <div className="ui-stack">
      <div className="ui-panel space-y-6">
        <TaskHeader task={task} />
        <TaskInfo task={task} />
        <Checklist task={task} />
        <ReminderCard task={task} />
        <ActionButtons task={task} />
      </div>
    </div>
  );
}

export default TaskDetail;
