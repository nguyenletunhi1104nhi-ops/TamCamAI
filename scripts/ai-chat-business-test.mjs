import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { getTaskStatus, summarizeTasks, completionSeries, isTaskOverdue, taskOccursOn, rankActiveTasks } from "../src/utils/taskState.js";
import { dailySchedule } from "../src/utils/dailySchedule.js";
import { answerProductivityQuestion, buildSelectiveChatContext, selectProductivityContext, contextBytes, CONTEXT_LIMITS } from "../src/utils/productivityContext.js";

const now = new Date("2026-12-05T01:00:00Z"), timeZone = "Asia/Ho_Chi_Minh";
const tasks = [
  { id: "today", title: "Nộp báo cáo", deadline: "2026-12-05", priority: "High" },
  { id: "cancel", title: "Đã hủy", status: "Đã hủy", completed: true, deadline: "2026-12-01" },
  { id: "legacy", title: "Xong legacy", status: "Hoàn thành", deadline: "2026-12-01" },
  { id: "done", title: "Xong lúc nửa đêm", status: "Completed", completedAt: "2026-12-04T18:00:00Z" },
  { id: "late", title: "Việc trễ", status: "Đang thực hiện", deadline: "2026-12-01", priority: "Low" },
  { id: "no-date", title: "Ý tưởng chưa có hạn", priority: "Cao" },
  { id: "tomorrow", title: "Ôn thi", startDate: "2026-12-06", startTime: "08:00" },
  { id: "span", title: "Dự án ba ngày", startDate: "2026-12-04", endDate: "2026-12-06", startTime: "10:00", endTime: "11:00" },
  { id: "linked", title: "Buổi học có liên kết", startDate: "2026-12-06", startTime: "09:00" },
];
const events = [
  { id: "all-day", title: "Hội thảo", allDay: true, startDate: "2026-12-04", endDate: "2026-12-06" },
  { id: "linked-event", title: "Buổi học có liên kết", taskId: "linked", startDate: "2026-12-06", startTime: "09:00", endTime: "10:00" },
  { id: "midnight", title: "Kết thúc nửa đêm", startDate: "2026-12-05", startTime: "23:00", endDate: "2026-12-06", endTime: "00:00" },
  { id: "utc", title: "Họp theo UTC", startDate: "2026-12-05", endDate: "2026-12-05", startTime: "18:30", endTime: "19:30", timezone: "UTC" },
  { id: "cancelled-event", title: "Hủy", status: "canceled", startDate: "2026-12-06", startTime: "12:00" },
];
const ask = message => answerProductivityQuestion({ message, tasks, events, now, timeZone });
const today = ask("Hôm nay tôi cần làm gì?");
assert.deepEqual(new Set(today.itemIds), new Set(["today", "span", "all-day", "midnight"]));
assert.equal(ask("Tôi có công việc nào quá hạn không?").count, 1);
assert.deepEqual(ask("Tôi có công việc nào quá hạn không?").itemIds, ["late"]);
const tomorrow = ask("Ngày mai tôi có lịch gì?");
assert.deepEqual(new Set(tomorrow.itemIds), new Set(["tomorrow", "span", "all-day", "linked-event", "utc"]));
assert.equal(ask("Tuần này tôi còn bao nhiêu công việc?").count, 3);
assert.equal(ask("Tôi đã hoàn thành bao nhiêu công việc?").count, 2);
assert.equal(ask("Hôm nay tôi đã hoàn thành bao nhiêu công việc?").count, 1);
assert.match(ask("Hôm nay tôi đã hoàn thành bao nhiêu công việc?").answer, /chưa lưu thời điểm/);
assert.equal(ask("Công việc nào cần ưu tiên trước?").itemIds[0], "late");
assert.equal(summarizeTasks(tasks, "2026-12-05").completed.length, 2);
assert.equal(completionSeries(tasks, { now, timeZone }).at(-1).tasks, 1);
assert.equal(isTaskOverdue(tasks[5], "2026-12-05"), false);
assert.equal(answerProductivityQuestion({ message: "Đánh dấu công việc A hoàn thành", tasks }), null);
console.log("PASS six business questions, cancellation, legacy completion and real completion date");

const utcDay = answerProductivityQuestion({ message: "Hôm nay tôi đã hoàn thành bao nhiêu công việc?", tasks, now, timeZone: "UTC" });
assert.equal(utcDay.count, 0);
const dstEvents = [{ id: "dst", startDate: "2026-11-01", endDate: "2026-11-02", startTime: "00:00", endTime: "00:00", timezone: "America/New_York" }];
assert.equal(dailySchedule("2026-11-01", [], dstEvents, { timeZone: "America/New_York" }).length, 1);
assert.equal(dailySchedule("2026-11-02", [], dstEvents, { timeZone: "America/New_York" }).length, 0);
assert.equal(dailySchedule("2026-12-06", [{ id: "x", status: "Đã hủy" }], [{ ...events[1], taskId: "x" }]).length, 0);
const utcTask = { startDate: "2026-12-05", startTime: "23:00", endDate: "2026-12-06", endTime: "00:00", timezone: "UTC" };
assert.equal(taskOccursOn(utcTask, "2026-12-05", timeZone), false);
assert.equal(taskOccursOn(utcTask, "2026-12-06", timeZone), true);
console.log("PASS user timezone, multi-day, midnight, DST and linked/cancelled calendar events");

const hugeTasks = Array.from({ length: 200 }, (_, i) => ({ id: `task-${i}`, userId: "u", title: `Task ${i}`, description: "private-extra".repeat(5000), deadline: "2026-12-05", secret: "NEVER_SEND" }));
const retrieved = selectProductivityContext({ message: "Tuần này tôi còn bao nhiêu công việc?", tasks: hugeTasks, now, timeZone });
assert.equal(retrieved.businessQuery.count, 200);
assert.equal(retrieved.tasks.length, 12);
const context = buildSelectiveChatContext({
  message: "Tóm tắt tài liệu báo cáo và công việc liên quan", userId: "u", now, timeZone,
  tasks: [...hugeTasks, { userId: "other", title: "OTHER_ACCOUNT_SECRET" }],
  events, documents: [{ id: "doc", fileName: "bao-cao.pdf", text: "RAW_DOCUMENT_SECRET".repeat(5000), userId: "u" }],
  history: Array.from({ length: 100 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: `báo cáo công việc ${i} ${"history".repeat(1000)}` })),
  relevantContext: Array.from({ length: 20 }, () => ({ fileName: "bao-cao.pdf", text: "đoạn chứng cứ ".repeat(1000), rawSecret: "NEVER_SEND" })),
  contextBundle: { userId: "u", userMemoryContext: { memories: [
    { type: "preference", key: "study_time", summary: "Học tối", source: "user_confirmed", value: { preferredTime: "evening", email: "PRIVATE_EMAIL" } },
    { source: "system_inferred", summary: "UNAPPROVED_MEMORY" },
    { source: "user_explicit", allowAiContext: false, summary: "OPTED_OUT" },
  ] } },
});
assert.ok(contextBytes(context) <= CONTEXT_LIMITS.bytes);
assert.ok(context.tasks.length <= 12 && context.history.length <= 6 && context.relevantContext.length <= 6);
assert.equal(context.history.length >= 2, true);
assert.match(context.history.at(-1).content, /báo cáo công việc 99/);
assert.deepEqual(context.userProfile, {});
for (const secret of ["NEVER_SEND", "OTHER_ACCOUNT_SECRET", "RAW_DOCUMENT_SECRET", "PRIVATE_EMAIL", "UNAPPROVED_MEMORY", "OPTED_OUT"]) assert.ok(!JSON.stringify(context).includes(secret), secret);
assert.ok(context.tasks.some(task => task.checklist));
const greeting = buildSelectiveChatContext({ message: "Xin chào", tasks: hugeTasks, documents: [{ text: "secret" }], userId: "u", now, timeZone });
assert.equal(greeting.tasks.length, 0); assert.equal(greeting.documents.length, 0);
assert.equal(greeting.contextBundle.taskSummary, null);
console.log("PASS full-data counts before retrieval caps, field allowlists, privacy and 18KB context budget");

// Same legacy contract in JavaScript and Python, including cancellation precedence.
const statusCases = ["Completed", "Hoàn thành", "Đã hoàn thành", "done", "IN_PROGRESS", "Đang làm", "Đã hủy", "canceled", "Pending", "unknown"]
  .flatMap(status => [false, true, "true"].map(completed => ({ status, completed })));
const python = spawnSync("python", ["-X", "utf8", "-c", "import sys,json;sys.path.insert(0,'ai-service');from ai.task_state import task_status;print(json.dumps([task_status(t) for t in json.load(sys.stdin)]))"], { input: JSON.stringify(statusCases), encoding: "utf8" });
assert.equal(python.status, 0, python.stderr);
assert.deepEqual(JSON.parse(python.stdout), statusCases.map(getTaskStatus));
const ranking = spawnSync("python", ["-X", "utf8", "-c", "import sys,json;sys.path.insert(0,'ai-service');from ai.task_state import rank_active_tasks;print(json.dumps([t['id'] for t in rank_active_tasks(json.load(sys.stdin),'2026-12-05')]))"], { input: JSON.stringify(tasks), encoding: "utf8" });
assert.equal(ranking.status, 0, ranking.stderr);
assert.deepEqual(JSON.parse(ranking.stdout), rankActiveTasks(tasks, "2026-12-05", timeZone).map(task => task.id));
console.log("PASS JavaScript/Python shared status contract: 30 cases");
