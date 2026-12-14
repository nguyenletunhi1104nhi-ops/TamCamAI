import { observeDatabaseRead } from "./operationalMetrics.js";
import { isTaskActive } from "../../src/utils/taskState.js";
import { compactPermittedMemory, selectProductivityContext, userTimeZone } from "../../src/utils/productivityContext.js";
import { isExpiredMemory, normalizeMemoryText } from "./memoryPolicy.js";
import { readBoundedQuery } from "./boundedFirestoreRead.js";

const MEMORY_LIMIT = 8;
const TASK_LIMIT = 12;
const CALENDAR_LIMIT = 12;

function timestampMillis(value) {
  if (!value) return 0;
  const date = value?.toDate?.() || new Date(value);
  const millis = date.getTime();
  return Number.isFinite(millis) ? millis : 0;
}

function scoreMemory(memory, normalizedMessage) {
  let score = Number(memory.confidence || 0) * 20 + Number(memory.importance || 3) * 8;
  const haystack = normalizeMemoryText(
    `${memory.type || ""} ${memory.key || ""} ${memory.summary || ""} ${JSON.stringify(memory.value || {})}`
  );

  normalizedMessage
    .split(" ")
    .filter((token) => token.length >= 3)
    .forEach((token) => {
      if (haystack.includes(token)) score += 6;
    });

  if (/lich|thoi gian|gio|sap xep|hoc|lam viec|deadline/.test(normalizedMessage)) {
    if (["routine", "preference", "constraint"].includes(memory.type)) score += 18;
  }

  if (/toi la|thong tin cua toi|profile/.test(normalizedMessage) && memory.type === "profile") {
    score += 14;
  }

  return Math.round(score);
}

function rankMemories(memories, message, now) {
  const normalizedMessage = normalizeMemoryText(message);

  return memories
    .filter((memory) => memory.status !== "inactive")
    .filter((memory) => ["user_explicit", "user_confirmed"].includes(memory.source) && memory.allowAiContext !== false)
    .filter((memory) => {
      const text = normalizeMemoryText(`${memory.key} ${memory.summary}`);
      return normalizedMessage.split(" ").some(word => word.length > 3 && text.includes(word)) ||
        (/lich|ke hoach|sap xep|hoc/.test(normalizedMessage) && ["routine", "preference", "constraint", "goal"].includes(memory.type));
    })
    .filter((memory) => !isExpiredMemory(memory, now))
    .map((memory) => ({
      id: memory.id,
      type: memory.type,
      key: memory.key,
      summary: memory.summary,
      value: memory.value || {},
      source: memory.source,
      confidence: Number(memory.confidence || 0),
      relevanceScore: scoreMemory(memory, normalizedMessage),
      updatedAtMillis: timestampMillis(memory.updatedAt),
    }))
    .sort((first, second) => {
      const scoreDelta = second.relevanceScore - first.relevanceScore;
      if (scoreDelta) return scoreDelta;
      return second.updatedAtMillis - first.updatedAtMillis;
    })
    .slice(0, MEMORY_LIMIT)
    .map((memory) => ({ ...compactPermittedMemory(memory), id: memory.id,
      confidence: memory.confidence, relevanceScore: memory.relevanceScore }));
}

async function queryOwnedCollection(db, collectionName, userId) {
  return readBoundedQuery(db.collection(collectionName).where("userId", "==", userId));
}

function groupMemoriesByType(memories) {
  return {
    profile: memories.filter((memory) => memory.type === "profile"),
    preferences: memories.filter((memory) => memory.type === "preference"),
    routines: memories.filter((memory) => memory.type === "routine"),
    goals: memories.filter((memory) => memory.type === "goal"),
    constraints: memories.filter((memory) => memory.type === "constraint"),
    facts: memories.filter((memory) => memory.type === "fact"),
  };
}

export function createContextBuilder({ db, memoryService, now = () => new Date() }) {
  return {
    buildUserContext: async ({ userId, message = "", conversationId = "", timezone }) => {
      const current = now();
      const [memories, tasks, calendarEvents, profileSnapshot] = await Promise.all([
        memoryService.listMemories(userId, { now: current }),
        queryOwnedCollection(db, "tasks", userId),
        queryOwnedCollection(db, "calendarEvents", userId),
        observeDatabaseRead(() => db.collection("users").doc(userId).get()),
      ]);

      const rankedMemories = rankMemories(memories, message, current);
      const profile = profileSnapshot.exists ? profileSnapshot.data() : {};
      const zone = userTimeZone(timezone || profile.settings?.timezone || "Asia/Ho_Chi_Minh");
      const selected = selectProductivityContext({ message, tasks, events: calendarEvents, now: current, timeZone: zone });
      const allowedMemories = profile.settings?.allowAiMemory === false ? [] : rankedMemories;

      return {
        userId,
        conversationId,
        currentDateTime: current.toISOString(),
        timezone: zone,
        contextPolicy: {
          sourcePriority: [
            "current_user_message",
            "current_document",
            "real_calendar_events",
            "real_tasks",
            "persistent_memory",
            "recent_chat_history",
          ],
          limits: {
            memories: MEMORY_LIMIT,
            tasks: TASK_LIMIT,
            calendarEvents: CALENDAR_LIMIT,
          },
        },
        userMemoryContext: {
          memories: allowedMemories,
          ...groupMemoriesByType(allowedMemories),
        },
        taskContext: {
          tasks: selected.tasks,
          activeTasks: selected.tasks.filter(isTaskActive),
          count: selected.taskSummary.active,
          summary: selected.taskSummary,
        },
        calendarContext: {
          events: selected.events,
          count: selected.events.length,
        },
        businessQuery: selected.businessQuery,
        profileContext: {},
      };
    },
  };
}
