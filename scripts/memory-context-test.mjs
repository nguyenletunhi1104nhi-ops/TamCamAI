import assert from "node:assert/strict";

import { createContextBuilder } from "../server/utils/contextBuilder.js";
import { createMemoryService } from "../server/utils/memoryService.js";

function createSnapshot(id, data) {
  return {
    id,
    exists: Boolean(data),
    data: () => data,
  };
}

function createFakeFirestore() {
  const store = new Map();

  function keyFor(parts) {
    return parts.join("/");
  }

  function docRef(parts) {
    const key = keyFor(parts);

    return {
      id: parts.at(-1),
      collection: (name) => collectionRef([...parts, name]),
      get: async () => createSnapshot(parts.at(-1), store.get(key)),
      set: async (payload, options = {}) => {
        const current = options.merge ? store.get(key) || {} : {};
        const next = { ...current };

        Object.entries(payload).forEach(([field, value]) => {
          if (value?.__op === "serverTimestamp") {
            next[field] = new Date("2026-08-16T01:00:00.000Z").toISOString();
            return;
          }

          if (value?.__op === "increment") {
            next[field] = Number(next[field] || 0) + value.by;
            return;
          }

          next[field] = value;
        });

        store.set(key, next);
      },
      update: async (payload) => {
        const current = store.get(key);
        if (!current) throw new Error("not-found");
        store.set(key, { ...current, ...payload });
      },
      delete: async () => {
        store.delete(key);
      },
    };
  }

  function collectionRef(parts, filters = [], maximum = Infinity, after = '') {
    return {
      doc: (id) => docRef([...parts, id]),
      collection: (name) => collectionRef([...parts, name]),
      where: (field, operator, value) =>
        collectionRef([...parts], [...filters, { field, operator, value }], maximum, after),
      limit: count => collectionRef(parts, filters, count, after),
      startAfter: snapshot => collectionRef(parts, filters, maximum, snapshot.id),
      get: async () => {
        const prefix = `${keyFor(parts)}/`;
        const docs = [...store.entries()]
          .filter(([key]) => key.startsWith(prefix))
          .filter(([key]) => key.slice(prefix.length).split("/").length === 1)
          .map(([key, data]) => createSnapshot(key.split("/").at(-1), data))
          .filter((snapshot) =>
            filters.every((filter) => {
              if (filter.operator !== "==") return true;
              return snapshot.data()?.[filter.field] === filter.value;
            })
          ).sort((a, b) => a.id.localeCompare(b.id)).filter(doc => !after || doc.id > after).slice(0, maximum);

        return {
          empty: docs.length === 0,
          docs,
        };
      },
      add: async (payload) => {
        const id = `auto-${store.size + 1}`;
        await docRef([...parts, id]).set(payload);
        return { id };
      },
    };
  }

  return {
    collection: (name) => collectionRef([name]),
    __store: store,
  };
}

const FieldValue = {
  serverTimestamp: () => ({ __op: "serverTimestamp" }),
  increment: (by) => ({ __op: "increment", by }),
};

async function run() {
  const db = createFakeFirestore();
  const service = createMemoryService({
    db,
    FieldValue,
    now: () => new Date("2026-08-16T02:00:00.000Z"),
  });

  const workSchedule = {
    type: "routine",
    key: "work_schedule",
    value: {
      days: ["monday", "tuesday"],
      startTime: "08:00",
      endTime: "17:00",
    },
    summary: "Người dùng đi làm thứ 2, thứ 3 từ 08:00 đến 17:00.",
    source: "user_explicit",
    confidence: 0.98,
    importance: 5,
  };

  const created = await service.upsertCandidate("user-a", workSchedule);
  assert.equal(created.ok, true);
  assert.equal(created.status, "created");

  const duplicate = await service.upsertCandidate("user-a", {
    ...workSchedule,
    value: { ...workSchedule.value, endTime: "18:00" },
    summary: "Người dùng đi làm thứ 2, thứ 3 từ 08:00 đến 18:00.",
    confidence: 0.99,
  });
  assert.equal(duplicate.ok, true);
  assert.equal(duplicate.status, "updated");

  const lowConfidence = await service.upsertCandidate("user-a", {
    type: "fact",
    key: "maybe_likes_math",
    value: { topic: "math" },
    summary: "Có thể người dùng thích toán.",
    source: "system_inferred",
    confidence: 0.4,
  });
  assert.equal(lowConfidence.ok, false);
  assert.equal(lowConfidence.reason, "low-confidence");

  const secret = await service.upsertCandidate("user-a", {
    type: "fact",
    key: "api_key",
    value: { key: "gsk_secret" },
    summary: "API key của người dùng.",
    source: "user_explicit",
    confidence: 1,
  });
  assert.equal(secret.ok, false);
  assert.equal(secret.reason, "secret-like-content");

  await service.upsertCandidate("user-b", {
    type: "preference",
    key: "study_time_preference",
    value: { preferredTime: "evening" },
    summary: "Người dùng ưu tiên học buổi tối.",
    source: "user_explicit",
    confidence: 0.95,
  });

  const userAMemories = await service.listMemories("user-a");
  const userBMemories = await service.listMemories("user-b");
  assert.equal(userAMemories.length, 1);
  assert.equal(userBMemories.length, 1);
  assert.notEqual(userAMemories[0].id, userBMemories[0].id);

  await db.collection("tasks").doc("task-1").set({
    userId: "user-a",
    title: "Ôn IELTS Reading",
    deadline: "2026-08-20",
    status: "To do",
  });
  await db.collection("calendarEvents").doc("event-1").set({
    userId: "user-a",
    title: "Ca làm",
    startDate: "2026-08-17",
    startTime: "08:00",
    endTime: "17:00",
  });
  await db.collection("users").doc("user-a").set({
    displayName: "Bạn",
    email: "ban@example.com",
  });

  const contextBuilder = createContextBuilder({
    db,
    memoryService: service,
    now: () => new Date("2026-08-16T02:00:00.000Z"),
  });
  const context = await contextBuilder.buildUserContext({
    userId: "user-a",
    message: "sắp xếp lịch học sau giờ làm",
    conversationId: "chat-1",
  });

  assert.equal(context.userMemoryContext.memories.length, 1);
  assert.equal(context.userMemoryContext.memories[0].key, "work_schedule");
  assert.equal(context.taskContext.activeTasks.length, 1);
  assert.equal(context.calendarContext.events.length, 1);
  assert.deepEqual(context.profileContext, {});
  assert.ok(!JSON.stringify(context).includes("ban@example.com"));

  for (let index = 0; index < 50; index++) await db.collection("tasks").doc(`done-${index}`).set({ userId: "user-a", title: "Legacy", status: "Hoàn thành" });
  await db.collection("tasks").doc("other-owner").set({ userId: "user-b", title: "OTHER_OWNER_PRIVATE", status: "Hoàn thành" });
  await db.collection("tasks").doc("cancelled").set({ userId: "user-a", status: "Đã hủy", completed: true });
  const totals = await contextBuilder.buildUserContext({ userId: "user-a", message: "Tôi đã hoàn thành bao nhiêu công việc?" });
  assert.equal(totals.businessQuery.count, 50);
  assert.equal(totals.taskContext.summary.cancelled, 1);
  assert.ok(totals.taskContext.tasks.length <= 12);
  assert.ok(!JSON.stringify(totals).includes("OTHER_OWNER_PRIVATE"));
  await db.collection("users").doc("user-a").set({ settings: { allowAiMemory: false } }, { merge: true });
  const optedOut = await contextBuilder.buildUserContext({ userId: "user-a", message: "sắp xếp lịch học sau giờ làm" });
  assert.deepEqual(optedOut.userMemoryContext.memories, []);

  const deleted = await service.forgetMemory("user-a", {
    keyHint: "work_schedule",
    typeHint: "routine",
  });
  assert.equal(deleted.ok, true);
  assert.equal((await service.listMemories("user-a")).length, 0);

  await service.upsertCandidate("user-a", {
    type: "goal",
    key: "goal_ielts",
    value: { topic: "IELTS" },
    summary: "Người dùng đang ôn IELTS.",
    source: "user_explicit",
    confidence: 0.95,
    expiresAt: "2026-08-15T00:00:00.000Z",
  });
  assert.equal((await service.listMemories("user-a")).length, 0);

  console.log("PASS memory/context tests");
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
