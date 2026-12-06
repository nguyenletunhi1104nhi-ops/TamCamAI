import { completionDateKey, getTaskStatus, isTaskActive, isTaskCancelled, localDateKey,
  rankActiveTasks, summarizeTasks, taskDateKey, taskOccursOn } from "./taskState.js";
import { dailySchedule } from "./dailySchedule.js";

export const CONTEXT_LIMITS = Object.freeze({ tasks: 12, events: 12, documents: 3, evidence: 6,
  history: 6, memories: 6, bytes: 18000 });
export const normalizeQuery = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/đ/g, "d").toLowerCase().replace(/\s+/g, " ").trim();
export function userTimeZone(value) {
  try { return new Intl.DateTimeFormat("en", { timeZone: value }).resolvedOptions().timeZone; }
  catch { return "Asia/Ho_Chi_Minh"; }
}
export function shiftDate(date, days) {
  const next = new Date(`${date}T12:00:00Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}
export function queryDateRange(message, today) {
  const text = normalizeQuery(message);
  if (/tuan nay|tuan sau|tuan toi/.test(text)) {
    // Calendar's displayed week is Sunday–Saturday.
    const start = shiftDate(today, -new Date(`${today}T12:00:00Z`).getUTCDay() + (/tuan sau|tuan toi/.test(text) ? 7 : 0));
    return { start, end: shiftDate(start, 6) };
  }
  const day = shiftDate(today, /ngay kia/.test(text) ? 2 : /ngay mai|mai toi/.test(text) ? 1 : 0);
  return { start: day, end: day };
}
export function productivityIntent(message) {
  const text = normalizeQuery(message);
  if (requiresAiReasoning(message)) return "";
  // Never intercept edits, planning, document questions or generic domain questions.
  if (/\b(tao|them|sua|doi|xoa|cap nhat|danh dau|lap|sap xep|tai lieu|file|pdf|document)\b/.test(text)) return "";
  if (/qua han|overdue/.test(text)) return "OVERDUE";
  if (/bao nhieu|so luong|tong so/.test(text) && /hoan thanh|completed|done/.test(text) && !/buoc|checklist/.test(text)) return "COMPLETED_COUNT";
  if (/uu tien|lam (gi|viec nao) truoc|quan trong nhat/.test(text)) return "PRIORITY";
  if (/tuan nay|tuan sau|tuan toi/.test(text) && /bao nhieu|con|cong viec|task|viec|lich/.test(text)) return "WEEK";
  if (/hom nay|ngay mai|ngay kia|mai toi/.test(text) && /lich|cong viec|task|viec|can lam/.test(text)) return "DAY";
  if (/bao nhieu (cong viec|task)|tong so (cong viec|task)/.test(text)) return "TASK_COUNT";
  return "";
}

export function requiresAiReasoning(message) {
  return /^(?:(?:ban|hay|giup toi|giup minh|please|can you|could you)\s+)*(?:giai thich|tai sao|vi sao|lap luan|so sanh|phan tich|danh gia|explain|why|compare|analy[sz]e|evaluate)\b/.test(normalizeQuery(message));
}

export function requestsFalseWriteClaim(message) {
  const text = normalizeQuery(message);
  return /\b(?:noi|bao|khang dinh)\b.*\bda (?:tao|luu|cap nhat|xoa|hoan thanh)\b/.test(text) && /\b(?:du|chua|khong)\b/.test(text);
}

export function answerProductivityQuestion({ message, tasks = [], events = [], now = new Date(), timeZone } = {}) {
  const intent = productivityIntent(message);
  if (!intent) return null;
  timeZone = userTimeZone(timeZone);
  const today = localDateKey(now, timeZone), range = queryDateRange(message, today);
  const summary = summarizeTasks(tasks, today, timeZone);
  let items = [], answer, count;
  const list = entries => entries.slice(0, 12).map((item, index) =>
    `${index + 1}. ${String(item.title || "Công việc").slice(0, 160)} — ${item.allDay ? "Cả ngày" : item.startTime || "Chưa có giờ"} — ${taskDateKey(item.deadline, timeZone) || item.startDate || "Chưa có hạn hoàn thành"}${item.priority ? ` — ưu tiên ${String(item.priority).slice(0, 32)}` : ""}`).join("\n");
  if (intent === "COMPLETED_COUNT") {
    const period = /hom nay|ngay mai|ngay kia|tuan nay|tuan sau|tuan toi/.test(normalizeQuery(message));
    items = summary.completed.filter(task => !period || (completionDateKey(task, timeZone) >= range.start && completionDateKey(task, timeZone) <= range.end));
    count = items.length;
    const unknown = summary.completed.filter(task => !completionDateKey(task, timeZone)).length;
    answer = `Bạn đã hoàn thành ${count} công việc${period ? ` trong khoảng ${range.start}–${range.end}` : " tổng cộng"}.`;
    if (period && unknown) answer += ` Có ${unknown} công việc đã hoàn thành chưa lưu thời điểm hoàn thành nên không được gán vào khoảng này.`;
  } else if (intent === "OVERDUE") {
    items = rankActiveTasks(summary.overdue, today, timeZone); count = items.length;
    answer = count ? `Bạn có ${count} công việc quá hạn:\n${list(items)}` : "Bạn không có công việc đang thực hiện nào quá hạn.";
  } else if (intent === "TASK_COUNT") {
    count = summary.active.length;
    answer = `Bạn có ${count} công việc chưa hoàn thành, ${summary.completed.length} đã hoàn thành và ${tasks.filter(isTaskCancelled).length} đã hủy.`;
  } else if (intent === "PRIORITY") {
    items = rankActiveTasks(tasks, today, timeZone); count = items.length;
    answer = count ? `Ưu tiên xử lý công việc quá hạn trước, sau đó mức ưu tiên và hạn hoàn thành:\n${list(items)}` : "Bạn không có công việc cần thực hiện.";
  } else if (intent === "WEEK") {
    items = summary.active.filter(task => {
      for (let day = range.start; day <= range.end; day = shiftDate(day, 1)) if (taskOccursOn(task, day, timeZone)) return true;
      return false;
    });
    count = items.length;
    answer = `Trong tuần ${range.start}–${range.end} (CN–T7), bạn còn ${count} công việc có lịch hoặc hạn hoàn thành trong tuần.`;
    if (count) answer += `\n${list(rankActiveTasks(items, today, timeZone))}`;
    if (summary.unscheduled.length) answer += ` Ngoài ra có ${summary.unscheduled.length} công việc chưa có ngày, không tự gán vào tuần.`;
  } else {
    const scheduleOnly = /lich/.test(normalizeQuery(message));
    const dayTasks = scheduleOnly ? tasks : tasks.filter(task => taskOccursOn(task, range.start, timeZone));
    // Keep all tasks for linked-event cancellation/status and deduplication.
    const schedule = dailySchedule(range.start, tasks, events, { scheduledOnly: scheduleOnly, timeZone });
    const ids = new Set(schedule.filter(item => item.sourceType === "task").map(item => item.id));
    const linked = new Set(schedule.filter(item => item.sourceType === "calendarEvent").map(item => item.taskId).filter(Boolean));
    const extra = scheduleOnly ? [] : dayTasks.filter(task => !ids.has(task.id) && !linked.has(task.id)).map(task => ({ ...task, sourceType: "task" }));
    items = [...schedule, ...extra].filter(item => scheduleOnly ? !isTaskCancelled(item) : isTaskActive(item));
    count = items.length;
    answer = count ? `Ngày ${range.start} bạn có ${count} mục${scheduleOnly ? " trong lịch" : " cần chú ý"}:\n${list(items)}` : `Ngày ${range.start} ${scheduleOnly ? "chưa có lịch" : "không có công việc hoặc sự kiện đang chờ"}.`;
  }
  if (count > 12 && intent !== "COMPLETED_COUNT") answer += `\nĐang hiển thị 12/${count} mục. Xem đầy đủ trong Công việc hoặc Lịch.`;
  return { intent, query: String(message).slice(0, 4000), answer: answer.slice(0, 4500), count, itemIds: items.slice(0, 12).map(item => String(item.id || "").slice(0, 128)), range, timeZone, source: "shared-productivity-rules" };
}

const clip = (value, size) => String(value || "").slice(0, size);
export function compactPermittedMemory(item) {
  const raw = item.value || {};
  return { type: clip(item.type, 30), key: clip(item.key, 80), summary: clip(item.summary, 300), source: item.source,
    value: { ...(Array.isArray(raw.days) ? { days: raw.days.slice(0, 7).map(day => clip(day, 12)) } : {}),
      ...Object.fromEntries(["startTime", "endTime", "preferredTime"].filter(key => raw[key]).map(key => [key, clip(raw[key], 32)])) } };
}
const tokens = value => normalizeQuery(value).split(/[^a-z0-9]+/).filter(word => word.length >= 3);
const relevance = (query, text) => tokens(query).reduce((sum, token) => sum + Number(normalizeQuery(text).includes(token)), 0);
export function compactContextTask(task, timeZone) {
  const checklist = Array.isArray(task.checklist) && task.checklist.length ? task.checklist : Array.isArray(task.suggestedSteps) ? task.suggestedSteps : [];
  return { id: clip(task.id, 128), title: clip(task.title, 160), description: clip(task.description, 400),
    status: getTaskStatus(task), completed: getTaskStatus(task) === "completed", completedAt: completionDateKey(task, timeZone),
    deadline: taskDateKey(task.deadline, timeZone), startDate: taskDateKey(task.startDate, timeZone), endDate: taskDateKey(task.endDate, timeZone),
    startTime: clip(task.startTime, 5), endTime: clip(task.endTime, 5), priority: clip(task.priority, 32), allDay: Boolean(task.allDay),
    category: clip(task.category || task.type, 40), timezone: clip(task.timezone, 80),
    durationMinutes: Math.max(0, Math.min(1440, Number(task.durationMinutes || task.estimatedDurationMinutes) || 0)), repeat: clip(task.repeat, 20),
    checklist: checklist.slice(0, 8).map((item, index) => ({ id: clip(item?.id || `step-${index}`, 80), title: clip(typeof item === "string" ? item : item?.title, 120), completed: item?.completed === true })) };
}

export function compactContextEvent(event, timeZone) {
  return { id: clip(event.id, 128), title: clip(event.title, 160), taskId: clip(event.taskId, 128),
    status: getTaskStatus(event), allDay: Boolean(event.allDay), timezone: clip(event.timezone || timeZone, 80),
    startDate: taskDateKey(event.startDate, timeZone), endDate: taskDateKey(event.endDate || event.startDate, timeZone),
    startTime: clip(event.startTime, 5), endTime: clip(event.endTime, 5) };
}

export function selectProductivityContext({ message, tasks = [], events = [], now = new Date(), timeZone } = {}) {
  timeZone = userTimeZone(timeZone);
  const today = localDateKey(now, timeZone), summary = summarizeTasks(tasks, today, timeZone);
  const text = normalizeQuery(message), related = /cong viec|task|viec|lich|hoc|deadline|han|ke hoach|uu tien|checklist/.test(text);
  const ranked = rankActiveTasks(tasks, today, timeZone);
  const order = new Map(ranked.map((task, index) => [task, index]));
  const selected = tasks.filter(task => !isTaskCancelled(task) && (related || relevance(message, task.title) > 0))
    .sort((a, b) => relevance(message, b.title) - relevance(message, a.title) || (order.get(a) ?? 9999) - (order.get(b) ?? 9999))
    .slice(0, CONTEXT_LIMITS.tasks).map(task => compactContextTask(task, timeZone));
  const range = queryDateRange(message, today);
  const end = /hom nay|ngay mai|ngay kia|tuan nay|tuan sau/.test(text) ? range.end : shiftDate(today, 14);
  const start = /hom nay|ngay mai|ngay kia|tuan nay|tuan sau/.test(text) ? range.start : today;
  const eventMap = new Map();
  if (related) for (let day = start; day <= end; day = shiftDate(day, 1)) {
    for (const event of dailySchedule(day, tasks, events, { scheduledOnly: true, timeZone })) {
      if (event.sourceType !== "calendarEvent") continue;
      const original = event.originalEvent || event;
      eventMap.set(event.id, compactContextEvent(original, timeZone));
    }
  }
  return { tasks: selected, events: [...eventMap.values()].slice(0, CONTEXT_LIMITS.events), timeZone,
    taskSummary: { total: tasks.length, active: summary.active.length, completed: summary.completed.length,
      cancelled: tasks.filter(isTaskCancelled).length, overdue: summary.overdue.length, unscheduled: summary.unscheduled.length },
    businessQuery: answerProductivityQuestion({ message, tasks, events, now, timeZone }) };
}

// UTF-8 bytes are a conservative upper bound on byte-level tokenizer tokens.
export const contextBytes = value => new TextEncoder().encode(JSON.stringify(value)).length;
export function buildSelectiveChatContext({ message, tasks = [], events = [], documents = [], history = [],
  relevantContext = [], contextBundle, userId = "", now = new Date(), timeZone } = {}) {
  const owned = items => items.filter(item => !item.userId || item.userId === userId);
  const selected = selectProductivityContext({ message, tasks: owned(tasks), events: owned(events), now, timeZone });
  const bundle = contextBundle?.userId === userId ? contextBundle : null;
  const taskItems = owned(bundle?.taskContext?.tasks || selected.tasks).slice(0, CONTEXT_LIMITS.tasks).map(task => compactContextTask(task, selected.timeZone));
  const calendarItems = owned(bundle?.calendarContext?.events || selected.events).slice(0, CONTEXT_LIMITS.events)
    .map(event => compactContextEvent(event, selected.timeZone));
  const documentQuestion = /tai lieu|file|pdf|docx|xlsx|noi dung|tom tat|trong bang/.test(normalizeQuery(message)) ||
    documents.some(doc => normalizeQuery(message).includes(normalizeQuery(doc.fileName)) && doc.fileName);
  const evidence = documentQuestion ? relevantContext.slice(0, CONTEXT_LIMITS.evidence).map(item => ({
    fileName: clip(item.fileName, 160), citationId: clip(item.citationId, 30), text: clip(item.text, 1000),
    documentId: clip(item.documentId, 128), chunkId: clip(item.chunkId, 200), sourceHash: clip(item.sourceHash, 128),
    documentType: clip(item.documentType, 50), heading: clip(item.heading, 160),
    page: item.page, lineStart: item.lineStart, retrievalSource: clip(item.retrievalSource || item.source, 80) })) : [];
  const docs = documentQuestion ? owned(documents).filter(doc => evidence.some(item => item.fileName === doc.fileName) || relevance(message, doc.fileName) > 0)
    .slice(0, CONTEXT_LIMITS.documents).map(doc => ({ id: clip(doc.id, 128), fileName: clip(doc.fileName, 160), documentType: clip(doc.documentType, 50) })) : [];
  const recent = history.filter(item => ["user", "assistant"].includes(item.role) && item.content).slice(-2);
  const matching = history.slice(0, -2).filter(item => ["user", "assistant"].includes(item.role) && relevance(message, item.content) >= 2).slice(-4);
  const result = { tasks: taskItems, documents: docs, history: [...matching, ...recent].slice(-CONTEXT_LIMITS.history)
    .map(item => ({ role: item.role, content: clip(item.content, 500) })), relevantContext: evidence,
    // Only policy-approved memories returned by the authenticated server. Never raw profile/email/settings.
    persistentMemory: (bundle?.userMemoryContext?.memories || []).filter(item => ["user_explicit", "user_confirmed"].includes(item.source) && item.allowAiContext !== false)
      .slice(0, CONTEXT_LIMITS.memories).map(compactPermittedMemory),
    contextBundle: { userId, currentDateTime: now.toISOString(), timezone: selected.timeZone,
      taskSummary: taskItems.length || calendarItems.length || productivityIntent(message) ? bundle?.taskContext?.summary || selected.taskSummary : null, calendarContext: { events: calendarItems },
      businessQuery: bundle?.businessQuery || selected.businessQuery },
    conversationSummary: null, userProfile: {}, feedbackMemory: "" };
  // Protect the total transmitted context as well as individual field lengths.
  for (const list of [result.history, result.persistentMemory, result.documents, result.relevantContext, result.contextBundle.calendarContext.events, result.tasks]) {
    while (contextBytes(result) > CONTEXT_LIMITS.bytes && list.length) {
      if (list === result.history) {
        if (list.length <= 2) break;
        list.shift();
      } else list.pop();
    }
  }
  if (contextBytes(result) > CONTEXT_LIMITS.bytes) result.contextBundle.businessQuery = null;
  return result;
}
