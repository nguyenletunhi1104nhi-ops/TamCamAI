import { getAdminFieldValue, getAdminFirestore } from "./serverFirebase.js";

export function createFirestoreActionDeps() {
  const db = getAdminFirestore();
  const FieldValue = getAdminFieldValue();

  return {
    serverTimestamp: () => FieldValue.serverTimestamp(),
    claimExecution: async ({ executionId, record }) => {
      const ref = db.collection("aiActionExecutions").doc(executionId);

      return db.runTransaction(async (transaction) => {
        const snapshot = await transaction.get(ref);

        if (snapshot.exists) {
          return {
            claimed: false,
            record: {
              id: snapshot.id,
              ...snapshot.data(),
            },
          };
        }

        transaction.set(ref, record);

        return {
          claimed: true,
          record,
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
        id: document.id,
        ...document.data(),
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
        id: document.id,
        ...document.data(),
      };
    },
    addTask: async (payload) => {
      const ref = await db.collection("tasks").add(payload);
      return { id: ref.id };
    },
    getTask: async (taskId) => {
      const snapshot = await db.collection("tasks").doc(taskId).get();

      if (!snapshot.exists) {
        return null;
      }

      return snapshot.data();
    },
    updateTask: async (taskId, fields) => {
      await db.collection("tasks").doc(taskId).update(fields);
    },
    deleteTask: async (taskId) => {
      await db.collection("tasks").doc(taskId).delete();
    },
    queryCalendarEvents: async (userId, options = {}) => {
      let eventsQuery = db
        .collection("calendarEvents")
        .where("userId", "==", userId);

      if (options.startDate) {
        eventsQuery = eventsQuery.where("startDate", ">=", options.startDate);
      }

      if (options.endDate) {
        eventsQuery = eventsQuery.where("startDate", "<=", options.endDate);
      }

      const snapshot = await eventsQuery.get();

      return snapshot.docs.map((eventDocument) => ({
        id: eventDocument.id,
        ...eventDocument.data(),
      }));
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
    updateCalendarEvent: async (eventId, fields) => {
      await db.collection("calendarEvents").doc(eventId).update(fields);
    },
    deleteCalendarEvent: async (eventId) => {
      await db.collection("calendarEvents").doc(eventId).delete();
    },
    writeAudit: async (record) => {
      const ref = await db.collection("aiActionLogs").add(record);
      return { id: ref.id };
    },
  };
}
