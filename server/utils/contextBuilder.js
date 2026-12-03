import { isExpiredMemory, normalizeMemoryText } from "./memoryPolicy.js";

const MEMORY_LIMIT = 8;
const TASK_LIMIT = 12;
const CALENDAR_LIMIT = 12;

function timestampMillis(value) {
  if (!value) return 0;
  const date = value?.toDate?.() || new Date(value);
  const millis = date.getTime();
  return Number.isFinite(millis) ? millis : 0;
}

function compactTask(task = {}) {
  return {
    id: task.id || "",
    title: task.title || "",
    description: task.description || "",
    deadline: task.deadline || "",
    startDate: task.startDate || "",
    startTime: task.startTime || "",
    endTime: task.endTime || "",
    priority: task.priority || task.necessity || "",
    status: task.status || "",
    completed: Boolean(task.completed),
    category: task.category || task.type || task.taskType || "",
  };
}

function compactCalendarEvent(event = {}) {
  return {
    id: event.id || "",
    title: event.title || "",
    description: event.description || "",
    startDate: event.startDate || "",
    endDate: event.endDate || "",
    startTime: event.startTime || "",
    endTime: event.endTime || "",
    recurrence: event.recurrence || null,
    timezone: event.timezone || "Asia/Ho_Chi_Minh",
    category: event.category || "",
    status: event.status || "",
  };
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
    .map((memory) => ({
      id: memory.id,
      type: memory.type,
      key: memory.key,
      summary: memory.summary,
      value: memory.value,
      source: memory.source,
      confidence: memory.confidence,
      relevanceScore: memory.relevanceScore,
    }));
}

async function queryOwnedCollection(db, collectionName, userId) {
  const snapshot = await db.collection(collectionName).where("userId", "==", userId).get();

  return snapshot.docs.map((document) => ({
    id: document.id,
    ...document.data(),
  }));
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
    buildUserContext: async ({ userId, message = "", conversationId = "" }) => {
      const current = now();
      const [memories, tasks, calendarEvents, profileSnapshot] = await Promise.all([
        memoryService.listMemories(userId, { now: current }),
        queryOwnedCollection(db, "tasks", userId),
        queryOwnedCollection(db, "calendarEvents", userId),
        db.collection("users").doc(userId).get(),
      ]);

      const rankedMemories = rankMemories(memories, message, current);
      const activeTasks = tasks
        .filter((task) => !task.completed && task.status !== "Completed")
        .sort((first, second) =>
          String(first.deadline || first.startDate || "9999-12-31").localeCompare(
            String(second.deadline || second.startDate || "9999-12-31")
          )
        )
        .slice(0, TASK_LIMIT)
        .map(compactTask);
      const upcomingCalendar = calendarEvents
        .filter((event) => event.status !== "cancelled")
        .sort((first, second) =>
          String(first.startDate || "9999-12-31").localeCompare(String(second.startDate || "9999-12-31"))
        )
        .slice(0, CALENDAR_LIMIT)
        .map(compactCalendarEvent);
      const profile = profileSnapshot.exists ? profileSnapshot.data() : {};

      return {
        userId,
        conversationId,
        currentDateTime: current.toISOString(),
        timezone: "Asia/Ho_Chi_Minh",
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
          memories: rankedMemories,
          ...groupMemoriesByType(rankedMemories),
        },
        taskContext: {
          activeTasks,
          count: activeTasks.length,
        },
        calendarContext: {
          events: upcomingCalendar,
          count: upcomingCalendar.length,
        },
        profileContext: {
          displayName: profile.displayName || profile.name || "",
          email: profile.email || "",
          role: profile.role || "",
          department: profile.department || "",
        },
      };
    },
  };
}
