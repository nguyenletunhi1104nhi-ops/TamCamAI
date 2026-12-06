import { doc, runTransaction, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../firebase/firebase";
import { taskLifecycleFields } from "../utils/taskState";

export async function updateUserTask(id, changes) {
  const ref = doc(db, "tasks", id);
  return runTransaction(db, async transaction => {
    const snapshot = await transaction.get(ref);
    if (!snapshot.exists() || snapshot.data().userId !== auth.currentUser?.uid) throw new Error("Task unavailable");
    transaction.update(ref, { ...changes, ...taskLifecycleFields(snapshot.data(), changes, serverTimestamp()), updatedAt: serverTimestamp() });
  });
}
