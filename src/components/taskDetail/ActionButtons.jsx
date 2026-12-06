import { updateUserTask } from "../../services/taskMutations";
import { isTaskCompleted } from "../../utils/taskState";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Pencil, CheckCircle2, Trash2 } from "lucide-react";
import {
  deleteDoc,
  doc,
} from "firebase/firestore";

import { db } from "../../firebase/firebase";

function ActionButtons({ task }) {
  const navigate = useNavigate();

  const [completing, setCompleting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleComplete = async () => {
    if (!task?.id) {
      return;
    }

    try {
      setCompleting(true);

      await updateUserTask(task.id, { status: "completed", completed: true });

      alert("Đã hoàn thành nhiệm vụ!");

    } catch (error) {
      console.error("Complete task error:", error);

      alert("Không thể cập nhật nhiệm vụ.");
    } finally {
      setCompleting(false);
    }
  };

  const handleDelete = async () => {
    if (!task?.id) {
      return;
    }

    const confirmDelete = window.confirm(
      `Bạn có chắc muốn xóa nhiệm vụ "${task.title}" không?`
    );

    if (!confirmDelete) {
      return;
    }

    try {
      setDeleting(true);

      const taskRef = doc(db, "tasks", task.id);

      await deleteDoc(taskRef);

      alert("Đã xóa nhiệm vụ!");

      navigate("/tasks");
    } catch (error) {
      console.error("Delete task error:", error);

      alert("Không thể xóa nhiệm vụ.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex justify-end gap-4 pt-4 border-t border-pink-100">
      <button
        type="button"
        onClick={() => navigate(`/task/${task.id}/edit`)}
        className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-white border border-pink-200 hover:bg-pink-50 transition"
      >
        <Pencil size={18} />
        Chỉnh sửa
      </button>

      <button
        type="button"
        onClick={handleComplete}
        disabled={completing || isTaskCompleted(task)}
        className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-green-500 text-white hover:bg-green-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <CheckCircle2 size={18} />

        {isTaskCompleted(task)
          ? "Đã hoàn thành"
          : completing
          ? "Đang cập nhật..."
          : "Hoàn thành"}
      </button>

      <button
        type="button"
        onClick={handleDelete}
        disabled={deleting}
        className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-red-500 text-white hover:bg-red-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Trash2 size={18} />

        {deleting ? "Đang xóa..." : "Xóa"}
      </button>
    </div>
  );
}

export default ActionButtons;