import { taskLifecycleFields } from "../../src/utils/taskState.js";
import { getAdminFieldValue, getAdminFirestore } from "./serverFirebase.js";
import { newExecutionAttempt, canReclaimExecution, bindActionMutationJournal, confirmReconciledAction } from "./aiActionMutationJournal.js";
import { readBoundedQuery } from "./boundedFirestoreRead.js";

export function createFirestoreActionDeps({ db = getAdminFirestore(), FieldValue = getAdminFieldValue(), now = Date.now } = {}) {

  const deps = {
    serverTimestamp: () => FieldValue.serverTimestamp(),
    claimExecution: async ({ executionId, legacyExecutionId, record }) => {
      const ref = db.collection("aiActionExecutions").doc(executionId);
      const attempt = newExecutionAttempt(record, now());

      return db.runTransaction(async (transaction) => {
        const snapshot = await transaction.get(ref);
        const legacy = !snapshot.exists && legacyExecutionId ? await transaction.get(db.collection("aiActionExecutions").doc(legacyExecutionId)) : null;
        if (legacy?.exists) return { claimed: false, record: legacy.data() };

        if (snapshot.exists) {
          const existing = snapshot.data();
          if (existing.userId === record.userId && existing.actionType === record.actionType &&
              ["failed", "calendar_conflict"].includes(existing.status) && ["validation_failed", "forbidden", "calendar_conflict"].includes(existing.errorType)) {
            transaction.set(ref, attempt);
            return { claimed: true, record: attempt };
          }
          if (canReclaimExecution(existing, record, now())) {
            transaction.set(ref, { ...attempt, createdAt: existing.createdAt });
            return { claimed: true, record: attempt };
          }
          return {
            claimed: false,
            record: {
              id: snapshot.id,
              ...snapshot.data(),
            },
          };
        }

        transaction.set(ref, attempt);

        return {
          claimed: true,
          record: attempt,
        };
      });
    },
    updateExecution: async (executionId, patch) => {
      await db.collection("aiActionExecutions").doc(executionId).set(patch, {
        merge: true,
      });
    },
    findTaskByIdempotencyKey: async (userId, idempotencyKey) => {
      const snapshot = await db
        .collection("tasks")
        .where("userId", "==", userId)
        .where("aiIdempotencyKey", "==", idempotencyKey)
        .limit(1)
        .get();

      if (snapshot.empty) {
        return null;
      }

      const document = snapshot.docs[0];

      return {
        ...document.data(),
        id: document.id,
      };
    },
    findCalendarEventByIdempotencyKey: async (userId, idempotencyKey) => {
      const snapshot = await db
        .collection("calendarEvents")
        .where("userId", "==", userId)
        .where("aiIdempotencyKey", "==", idempotencyKey)
        .limit(1)
        .get();

      if (snapshot.empty) {
        return null;
      }

      const document = snapshot.docs[0];

      return {
        ...document.data(),
        id: document.id,
      };
    },
    addTask: async (payload) => {
      const lifecycle = taskLifecycleFields({}, payload, FieldValue.serverTimestamp());
      const ref = await db.collection("tasks").add({ ...payload, completed: lifecycle.completed, completedAt: lifecycle.completedAt });
      return { id: ref.id };
    },
    getTask: async (taskId) => {
      const snapshot = await db.collection("tasks").doc(taskId).get();

      if (!snapshot.exists) {
        return null;
      }

      return snapshot.data();
    },
    updateTask: async (taskId, fields, userId) => {
      const ref = db.collection("tasks").doc(taskId);
      await db.runTransaction(async transaction => {
        const snapshot = await transaction.get(ref);
        if (!snapshot.exists) throw new Error("Task not found");
        if (snapshot.data().userId !== userId) throw new Error("FORBIDDEN");
        const lifecycle = taskLifecycleFields(snapshot.data(), fields, FieldValue.serverTimestamp());
        // Keep the requested status spelling for action readback compatibility.
        transaction.update(ref, { ...fields, completed: lifecycle.completed, completedAt: lifecycle.completedAt });
      });
    },
    deleteTask: async (taskId, userId) => {
      const ref = db.collection("tasks").doc(taskId);
      await db.runTransaction(async transaction => {
        const snapshot = await transaction.get(ref);
        if (!snapshot.exists || snapshot.data().userId !== userId) throw new Error("FORBIDDEN");
        transaction.delete(ref);
      });
    },
    queryCalendarEvents: async (userId) => {
      let eventsQuery = db
        .collection("calendarEvents")
        .where("userId", "==", userId);

      // Compare full intervals in the shared timezone-aware conflict selector;
      // filtering only startDate would miss spanning events and shifted dates.

      return readBoundedQuery(eventsQuery);
    },
    addCalendarEvent: async (payload) => {
      const ref = await db.collection("calendarEvents").add(payload);
      return { id: ref.id };
    },
    getCalendarEvent: async (eventId) => {
      const snapshot = await db.collection("calendarEvents").doc(eventId).get();

      if (!snapshot.exists) {
        return null;
      }

      return snapshot.data();
    },
    updateCalendarEvent: async (eventId, fields, userId) => {
      const ref = db.collection("calendarEvents").doc(eventId);
      await db.runTransaction(async transaction => {
        const snapshot = await transaction.get(ref);
        if (!snapshot.exists || snapshot.data().userId !== userId) throw new Error("FORBIDDEN");
        transaction.update(ref, fields);
      });
    },
    deleteCalendarEvent: async (eventId, userId) => {
      const ref = db.collection("calendarEvents").doc(eventId);
      await db.runTransaction(async transaction => {
        const snapshot = await transaction.get(ref);
        if (!snapshot.exists || snapshot.data().userId !== userId) throw new Error("FORBIDDEN");
        transaction.delete(ref);
      });
    },
    writeAudit: async (record) => {
      const ref = await db.collection("aiActionLogs").add(record);
      return { id: ref.id };
    },
  };
  deps.forExecution = context => bindActionMutationJournal({ db, FieldValue, now, context, base: deps });
  deps.confirmReconciledExecution = args => confirmReconciledAction({ db, FieldValue, ...args });
  return deps;
}
