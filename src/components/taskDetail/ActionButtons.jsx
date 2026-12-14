import Button from "../Button/Button";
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
    <div className="flex flex-wrap justify-end gap-3 pt-4 border-t border-gray-200">
      <Button
        type="button"
        onClick={() => navigate(`/task/${task.id}/edit`)}
        variant="secondary"
      >
        <Pencil size={18} />
        Chỉnh sửa
      </Button>

      <Button
        type="button"
        onClick={handleComplete}
        disabled={completing || isTaskCompleted(task)}
        variant="primary"
      >
        <CheckCircle2 size={18} />

        {isTaskCompleted(task)
          ? "Đã hoàn thành"
          : completing
          ? "Đang cập nhật..."
          : "Hoàn thành"}
      </Button>

      <Button
        type="button"
        onClick={handleDelete}
        disabled={deleting}
        variant="danger"
      >
        <Trash2 size={18} />

        {deleting ? "Đang xóa..." : "Xóa"}
      </Button>
    </div>
  );
}

export default ActionButtons;