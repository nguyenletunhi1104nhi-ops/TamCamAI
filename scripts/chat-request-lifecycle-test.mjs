import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import * as React from "react";
import * as jsxRuntime from "react/jsx-runtime";
import * as icons from "lucide-react";
import { act, create } from "react-test-renderer";
import { transformWithOxc } from "vite";
import { createChatRequestManager, createConversationMessageStore, mergeConversationSnapshots } from "../src/utils/chatRequestLifecycle.js";
import { chatRequestError } from "../src/utils/chatRequestErrors.js";
import { revisableChatTurn } from "../src/utils/chatMessageRevision.js";

let sequence = 0;
const manager = createChatRequestManager({ createId: () => String(++sequence) });
const first = manager.begin("a", "same question");
assert.equal(manager.begin("a", "same question"), null);
assert.ok(manager.begin("b", "other question"));
manager.finish(first, "error", { retryable: true });
const retry = manager.begin("a", "ignored", { retry: true });
assert.equal(retry.userMessageId, first.userMessageId);
assert.equal(retry.replyId, first.replyId);
assert.notEqual(retry.requestId, first.requestId);
assert.equal(manager.finish(first, "success"), false);
manager.cancel("a");
assert.equal(retry.controller.signal.aborted, true);
const last = manager.begin("a", "ignored", { retry: true });
manager.finish(last, "error", { retryable: true });
assert.equal(manager.begin("a", "ignored", { retry: true }), null);
const unsafe = manager.begin("writes", "remember");
unsafe.sideEffectStarted = true; manager.cancel("writes");
assert.equal(manager.begin("writes", "remember", { retry: true }), null);
manager.clear(); assert.equal(manager.isCurrent(last), false);
const store = createConversationMessageStore();
store.upsert("a", [{ id: "user", content: "question" }, { id: "reply", content: "error", oldError: true }]);
store.upsert("a", [{ id: "reply", content: "success" }]);
assert.equal(store.get("a").length, 2); assert.equal(store.get("a")[1].oldError, undefined);
const order = [];
await Promise.all([store.persist("a", async () => { await new Promise(resolve => setTimeout(resolve, 5)); order.push(1); }), store.persist("a", async () => order.push(2))]);
assert.deepEqual(order, [1, 2]);
assert.equal(mergeConversationSnapshots([{ id: "a", messages: [{ id: "remote", content: "saved" }] }], [{ id: "a", pendingSync: true, messages: [{ id: "local", content: "not saved" }] }])[0].messages.length, 2);
for (const [error, expected] of [[{ code: "REQUEST_TIMEOUT" }, "timeout"], [{ code: "NETWORK_ERROR" }, "network"], [{ status: 429 }, "rate_limit"], [{ status: 401 }, "authentication"], [{ code: "INVALID_RESPONSE" }, "response_parsing"], [{ code: "empty_response" }, "empty_response"], [{ code: "context_retrieval" }, "context_retrieval"], [{ code: "database" }, "database"], [{ code: "AI_PROVIDER_UNAVAILABLE" }, "provider_unavailable"]]) assert.equal(chatRequestError(error).code, expected);
console.log("PASS synchronous locks, bounded retries, cancellation, stale generation guard, ordered writes and error classes");
const revisionMessages = [{ id: "u", role: "user", content: "Explain gravity" }, { id: "a", role: "assistant", content: "A reply" }];
assert.equal(revisableChatTurn(revisionMessages).user.id, "u");
assert.equal(revisableChatTurn([revisionMessages[0], { ...revisionMessages[1], suggestedTasks: [{ title: "Write data" }] }]), null);
assert.equal(revisableChatTurn([revisionMessages[0], { ...revisionMessages[1], metadata: { responseType: "action_result" } }]), null);
assert.equal(revisableChatTurn([{ ...revisionMessages[0], content: "Hãy nhớ lịch học của tôi" }, revisionMessages[1]]), null);
console.log("PASS regeneration/edit gate excludes action proposals, action results and explicit memory commands");

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const storage = new Map();
globalThis.localStorage = { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) };
globalThis.window = { localStorage: globalThis.localStorage, confirm: () => true };
const auth = { currentUser: { uid: "owner", email: "fixture@example.invalid", getIdToken: async () => "fixture-token" } };
const authUser = auth.currentUser;
const calls = [], writes = [], memoryCalls = [], contextCalls = [], actionCalls = [];
const fixtureTasks = [], fixtureEvents = [];
let failPersistence = false, failContext = false, heldContext = null, heldAction = null, heldDocuments = null, heldHistory = null, renderer;
const tick = () => new Promise(resolve => setTimeout(resolve, 0));
const defer = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; };
const originalFetch = globalThis.fetch;
globalThis.fetch = (url, options) => {
  assert.equal(String(url), "https://ai.invalid/chat");
  const pending = defer(); calls.push({ ...pending, args: JSON.parse(options.body), signal: options.signal });
  return pending.promise; // Intentionally ignores abort, testing late-response rejection by the component.
};
const firestore = {
  collection: (_db, name) => ({ name }), doc: (_db, name, id) => ({ name, id }), where: () => ({}), query: ref => ref, limit: () => ({}), startAfter: () => ({}),
  serverTimestamp: () => "server-time", addDoc: async () => ({ id: "new-conversation" }), deleteDoc: async () => {},
  getDoc: async ref => ({ id: ref.id, exists: () => ref.name !== 'chatConversations' || ['a', 'b'].includes(ref.id), data: () => ({ userId: auth.currentUser.uid, settings: {} }) }),
  getDocs: async ref => ref.name === 'chatConversations' && heldHistory ? heldHistory.promise : ref.name === 'documents' && heldDocuments ? heldDocuments.promise : ({ docs: ref.name === "chatConversations" ? ["a", "b"].map(id => ({ id, data: () => ({ userId: auth.currentUser.uid, title: `Conversation ${id.toUpperCase()}`, messages: [{ id: `welcome-${id}`, role: "assistant", content: `Welcome ${id}` }] }) })) : [] }),
  updateDoc: async (ref, payload) => { writes.push({ id: ref.id, payload }); if (failPersistence) throw new Error("fixture database error"); },
  setDoc: async (ref, payload) => { writes.push({ id: ref.id, payload }); if (failPersistence) throw new Error("fixture database error"); },
};
const mockModules = {
  react: React, "react/jsx-runtime": jsxRuntime, "lucide-react": icons, "firebase/firestore": firestore,
  "react-router-dom": { Link: ({ to, children, ...props }) => React.createElement("a", { href: to, ...props }, children) },
};
const modules = new Map(), linking = new Map();
function synthetic(name, exports) {
  if (!modules.has(name)) modules.set(name, new vm.SyntheticModule(Object.keys(exports), function () { for (const [key, value] of Object.entries(exports)) this.setExport(key, value); }));
  return modules.get(name);
}
const loads = new Map();
function load(filename) {
  const key = path.resolve(filename);
  if (!loads.has(key)) loads.set(key, loadModule(key));
  return loads.get(key);
}
async function loadModule(filename) {
  filename = path.resolve(filename);
  if (modules.has(filename)) { if (linking.has(filename)) await linking.get(filename); return modules.get(filename); }
  let source = await fs.readFile(filename, "utf8");
  if (filename.endsWith(".jsx")) source = (await transformWithOxc(source, filename, { jsx: { runtime: "automatic" } })).code;
  const module = new vm.SourceTextModule(filename.endsWith(".json") ? `export default ${source}` : source, { identifier: filename, initializeImportMeta: meta => { meta.env = { DEV: false, VITE_AI_SERVICE_BASE_URL: "https://ai.invalid", VITE_API_BASE_URL: "https://node.invalid" }; } });
  modules.set(filename, module);
  const promise = module.link(async (specifier, parent) => {
    if (mockModules[specifier]) return synthetic(specifier, mockModules[specifier]);
    if (specifier.endsWith(".css")) return synthetic(specifier, {});
    if (!specifier.startsWith(".")) return synthetic(specifier, await import(specifier));
    if (specifier.endsWith("/firebase/firebase")) return synthetic("firebase", { auth, db: {} });
    if (specifier.endsWith("/hooks/useAuthUser")) return synthetic("auth-user", { useAuthUser: () => auth.currentUser });
    if (specifier.endsWith("/hooks/useUserTasks")) return synthetic("tasks", { useUserTasks: () => ({ tasks: fixtureTasks, setTasks() {}, loading: false, error: "", retry() {} }) });
    if (specifier.endsWith("/hooks/useUserCalendarEvents")) return synthetic("calendar", { useUserCalendarEvents: () => ({ events: fixtureEvents, loading: false, error: "", retry() {} }) });
    if (specifier.endsWith("/hooks/useAiCloudHealth")) return synthetic("health", { useAiCloudHealth: () => ({ status: null, retry() {} }) });
    if (specifier.endsWith("/services/memoryApi")) return synthetic("memory", {
      extractMemoryFromMessage: async args => { memoryCalls.push(args); return { handled: false }; },
      buildServerContext: async args => { contextCalls.push(args); if (heldContext) await heldContext.promise; if (failContext) throw new Error("context failed"); return { context: { userId: auth.currentUser.uid } }; },
    });
    if (specifier.endsWith("/services/documentRagApi")) return synthetic("documents", { previewDocumentSource: async () => ({}), searchDocumentsForQuestion: async () => ({ chunks: [] }), reindexDocumentForRag: async () => ({}) });
    if (specifier.endsWith("/services/aiActionExecutor")) return synthetic("actions", Object.fromEntries(["createAiTaskWithVerification", "createAiCalendarEventWithVerification", "deleteAiCalendarEventWithVerification", "deleteAiTaskWithVerification", "updateAiCalendarEventWithVerification", "updateAiTaskWithVerification"].map(name => [name, async args => { actionCalls.push({ ...args, executor: name }); if (heldAction) await heldAction.promise; return { ok: true, verified: true, status: "completed", resourceId: "verified-resource" }; }])));
    const resolved = path.resolve(path.dirname(parent.identifier), specifier);
    if (path.extname(resolved)) return load(resolved);
    try { await fs.access(`${resolved}.js`); return load(`${resolved}.js`); } catch { return load(`${resolved}.jsx`); }
  });
  linking.set(filename, promise); await promise; linking.delete(filename); return module;
}
const chatModule = await load("src/pages/Chat/Chat.jsx"); await chatModule.evaluate();
const Chat = chatModule.namespace.default;
const text = node => typeof node === "string" ? node : (node?.children || []).map(text).join(" ");
const transcript = () => text(renderer.root.findByProps({ role: "log" }));
const button = label => renderer.root.findByProps({ "aria-label": label });
const byText = label => renderer.root.findAllByType("button").find(node => text(node) === label);
async function mount() {
  storage.clear(); calls.length = writes.length = memoryCalls.length = contextCalls.length = actionCalls.length = 0;
  failPersistence = failContext = false; heldContext = null; auth.currentUser = authUser;
  heldAction = null; fixtureTasks.length = fixtureEvents.length = 0;
  await act(async () => { renderer = create(React.createElement(Chat), { createNodeMock: () => ({ scrollIntoView() {} }) }); await tick(); });
}
async function input(value) { await act(async () => { renderer.root.findByType("textarea").props.onChange({ target: { value } }); }); }
async function send(value) { await input(value); await act(async () => { void button("Gửi tin nhắn").props.onClick(); await tick(); }); }
async function respond(call, reply) { await act(async () => { call.resolve(new Response(JSON.stringify({ success: true, reply }), { status: 200, headers: { "Content-Type": "application/json" } })); await tick(); }); }
async function unmount() { await act(async () => { renderer.unmount(); await tick(); }); }
try {
  heldHistory = defer(); await mount(); await input('Ngày mai tôi có lịch gì?');
  assert.equal(button('Gửi tin nhắn').props.disabled, true);
  await act(async () => { heldHistory.resolve({docs:[{id:'a',data:()=>({userId:auth.currentUser.uid,title:'Delayed history',messages:[{id:'welcome-a',role:'assistant',content:'Welcome a'}]})}]}); await tick(); });
  assert.equal(renderer.root.findByType('textarea').props.value, 'Ngày mai tôi có lịch gì?');
  assert.equal(button('Gửi tin nhắn').props.disabled, false);heldHistory=null;await unmount();
  console.log('PASS actual Chat preserves text typed while remote conversation history is restoring');
  heldDocuments = defer(); await mount(); await input('Theo tài liệu, hạn nộp là ngày nào?');
  assert.equal(button('Gửi tin nhắn').props.disabled, true);
  assert.equal(calls.length, 0);
  await act(async () => { heldDocuments.resolve({ docs: [] }); await tick(); });
  assert.equal(button('Gửi tin nhắn').props.disabled, false);
  heldDocuments = null; await unmount();
  console.log('PASS actual Chat: document questions wait for Firestore inventory; independent knowledge does not require document loading');

  await mount(); await input("Explain gravity");
  await act(async () => { const click = button("Gửi tin nhắn").props.onClick; void click(); void click(); await tick(); });
  assert.equal(calls.length, 1); assert.ok(button("Dừng chờ phản hồi"));
  assert.match(transcript(), /Đang tạo phản hồi/);
  await act(async () => { byText("Conversation B").props.onClick(); });
  await send("Explain light"); assert.equal(calls.length, 2);
  await respond(calls[1], "Answer B"); assert.match(transcript(), /Answer B/);
  await respond(calls[0], "Answer A"); assert.ok(!transcript().includes("Answer A"));
  await act(async () => { byText("Explain gravity").props.onClick(); });
  assert.match(transcript(), /Answer A/); assert.ok(!transcript().includes("Answer B"));
  for (const id of ["a", "b"]) { const saved = writes.filter(write => write.id === id).at(-1).payload.messages; assert.equal(saved.filter(message => message.role === "user").length, 1); assert.ok(!saved.some(message => message.content === `Answer ${id === "a" ? "B" : "A"}`)); }
  await unmount(); console.log("PASS actual Chat: double click, parallel conversations and reversed response order remain isolated");

  await mount(); await send("Explain gravity");
  await act(async () => { calls[0].reject(new TypeError("Failed to fetch")); await tick(); });
  assert.ok(byText("Thử lại"));
  await act(async () => { byText("Thử lại").props.onClick(); await tick(); });
  assert.equal(calls.length, 2); assert.equal(memoryCalls.length, 1);
  assert.equal(calls[1].args.history.filter(message => message.content === "Explain gravity").length, 1);
  await respond(calls[1], "Recovered answer");
  const retryHistory = writes.filter(write => write.id === "a").at(-1).payload.messages;
  assert.equal(retryHistory.filter(message => message.role === "user").length, 1);
  assert.equal(retryHistory.filter(message => message.replyToMessageId).length, 1);
  assert.equal(actionCalls.length, 0);
  await unmount(); console.log("PASS actual Chat: explicit retry replaces one reply, keeps one user message and never replays memory or task/calendar writes");

  await mount(); await send("Explain gravity"); await input("Một bản nháp mới");
  await act(async () => { calls[0].reject(new TypeError("Failed to fetch")); await tick(); });
  assert.equal(renderer.root.findByType("textarea").props.value, "Một bản nháp mới");
  await unmount(); console.log("PASS failed request does not overwrite text typed while waiting");

  await mount(); await send("Explain gravity");
  await act(async () => { button("Dừng chờ phản hồi").props.onClick(); await tick(); });
  assert.equal(calls[0].signal.aborted, true); assert.match(transcript(), /Đã dừng chờ/);
  await send("Explain light");
  await respond(calls[0], "STALE CANCELLED ANSWER"); assert.ok(!transcript().includes("STALE CANCELLED ANSWER"));
  assert.ok(button("Dừng chờ phản hồi"));
  await respond(calls[1], "Current answer"); assert.match(transcript(), /Current answer/);
  await unmount(); console.log("PASS actual Chat: cancellation releases UI immediately and late data cannot overwrite the next request");

  await mount(); await input("Explain gravity");
  await act(async () => { const key = renderer.root.findByType("textarea").props.onKeyDown; key({ key: "Enter", isComposing: true }); key({ key: "Enter", repeat: true }); await tick(); });
  assert.equal(calls.length, 0);
  await act(async () => { const key = renderer.root.findByType("textarea").props.onKeyDown; key({ key: "Enter", preventDefault() {} }); key({ key: "Enter", preventDefault() {} }); await tick(); });
  assert.equal(calls.length, 1); await respond(calls[0], "Keyboard answer");
  await unmount(); console.log("PASS actual Chat: IME, held Enter and repeated Enter do not duplicate requests");

  await mount(); await send("Explain gravity");
  assert.equal(contextCalls.length, 0); assert.equal(calls.length, 1); await respond(calls[0], "General reasoning answer");
  await unmount(); console.log("PASS general reasoning still calls provider without fetching unrelated personal context");

  await mount(); heldContext = defer(); await send("Phân tích công việc của tôi");
  assert.equal(calls.length, 0); assert.match(transcript(), /Đang lấy dữ liệu liên quan/);
  await act(async () => { button("Dừng chờ phản hồi").props.onClick(); heldContext.resolve(); await tick(); });
  assert.equal(calls.length, 0); assert.equal(contextCalls[0].signal.aborted, true);
  await unmount(); console.log("PASS actual Chat: context stage is real, cancellation prevents a later provider call");

  await mount(); failContext = true; await send("Phân tích công việc của tôi");
  assert.equal(calls.length, 0); assert.match(transcript(), /Chưa lấy được dữ liệu/);
  assert.ok(button("Gửi tin nhắn"));
  await unmount();
  await mount(); failPersistence = true; await send("Explain gravity"); await respond(calls[0], "Useful reply");
  assert.match(transcript(), /Useful reply/); assert.ok(byText("Thử lưu lại"));
  failPersistence = false; await act(async () => { byText("Thử lưu lại").props.onClick(); await tick(); });
  assert.equal(calls.length, 1); assert.ok(!byText("Thử lưu lại"));
  await unmount(); console.log("PASS actual Chat: retrieval and database errors release loading; saving history never regenerates a response");

  for (const fixture of [
    { status: 408, body: "{}", message: /chờ quá lâu/, retry: true },
    { status: 429, body: "{}", message: /giới hạn số yêu cầu/, retry: true },
    { status: 503, body: "{}", message: /chưa sẵn sàng/, retry: true },
    { status: 401, body: "{}", message: /đăng nhập/, retry: false },
    { status: 200, body: "not-json", message: /Chưa đọc được phản hồi/, retry: true },
    { status: 200, body: '{"reply":""}', message: /chưa trả về nội dung/, retry: true },
  ]) {
    await mount(); await send("Explain gravity");
    await act(async () => { calls[0].resolve(new Response(fixture.body, { status: fixture.status, headers: { "Content-Type": "application/json" } })); await tick(); });
    assert.match(transcript(), fixture.message);
    assert.equal(Boolean(byText("Thử lại")), fixture.retry);
    assert.equal(calls.length, 1); assert.ok(button("Gửi tin nhắn"));
    await unmount();
  }
  console.log("PASS actual Chat/API: timeout, rate limit, provider outage, expired authentication, malformed and empty responses show safe errors without automatic retries");

  const proposalCards = () => renderer.root.findAll(node => node.type?.name === "ActionProposalCard");
  const answerWith = async payload => { await act(async () => { calls.at(-1).resolve(new Response(JSON.stringify({ reply: "Đề xuất để bạn duyệt.", ...payload }), { status: 200, headers: { "Content-Type": "application/json" } })); await tick(); }); };
  for (const message of ['Mai 9h sáng tôi có lịch thi bạn note lại cho tôi', 'chiều nay 5h tôi có lịch kiểm tra']) {
    await mount(); await send(message);
    assert.equal(calls.length, 1, 'Calendar statements must bypass the legacy local task generator');
    assert.equal(actionCalls.length, 0);
    await answerWith({ reply: 'Bạn cho mình giờ kết thúc hoặc thời lượng nhé. Mình chưa tạo lịch.', requiresClarification: true });
    assert.equal(proposalCards().length, 0);
    await send('1 tiếng'); assert.equal(calls.length, 2);
    await answerWith({ calendarDrafts: [{title:'Thi',startDate:'2026-12-08',endDate:'2026-12-08',startTime:'09:00',endTime:'10:00',timezone:'Asia/Ho_Chi_Minh',allDay:false}], suggestedTasks:[], requiresConfirmation:true });
    assert.equal(proposalCards().length, 1); assert.equal(proposalCards()[0].props.proposal.actionType, 'createCalendarEvent');
    assert.equal(actionCalls.length, 0, 'A note is only a proposal before explicit confirmation');
    await unmount();
  }
  console.log('PASS actual Chat calendar-note declarations call the backend, clarify missing duration and render one confirmation-only calendar proposal');
  await mount(); await send("Plan my reading");
  await answerWith({ suggestedTasks: [{ title: "Đọc sách", description: "Chương một", priority: "Cao", checklist: [{ title: "Đọc", completed: false }] }] });
  assert.equal(actionCalls.length, 0); assert.equal(proposalCards().length, 1);
  await act(async () => { const confirm = proposalCards()[0].props.onConfirm; void confirm(); void confirm(); await tick(); });
  assert.equal(actionCalls.length, 1); assert.equal(actionCalls[0].confirmed, true); assert.ok(actionCalls[0].operationId);
  assert.equal(proposalCards()[0].props.proposal.executionStatus, "completed");
  assert.match(transcript(), /thành công/);
  await unmount(); console.log("PASS actual Chat proposals: model draft does not write; double confirmation produces one verified execution with a stable operation ID");

  await mount(); await send("Plan my reading"); await answerWith({ suggestedTasks: [{ title: "Đọc sách" }] });
  await act(async () => { proposalCards()[0].props.onReject(); await tick(); });
  assert.equal(actionCalls.length, 0); assert.equal(proposalCards()[0].props.proposal.executionStatus, "cancelled");
  await unmount();
  await mount(); fixtureTasks.push({ id: "task-fixture", title: "Đọc sách", priority: "Thấp", userId: "owner" });
  await send("Adjust that item"); await answerWith({ intent: "UPDATE_TASK", taskId: "task-fixture", updatedFields: { priority: "Cao" } });
  assert.equal(actionCalls.length, 0);
  await act(async () => { proposalCards()[0].props.onEdit(); });
  const mutationModal = () => renderer.root.find(node => node.type?.name === "MutationReviewModal");
  await act(async () => { mutationModal().props.onEditField("priority", "Trung bình"); });
  await act(async () => { void mutationModal().props.onExecute(); await tick(); });
  assert.equal(actionCalls.length, 1); assert.equal(actionCalls[0].updatedFields.priority, "Trung bình");
  assert.equal(actionCalls[0].executor, "updateAiTaskWithVerification");
  await unmount(); console.log("PASS actual Chat proposals: rejection writes nothing; editing reuses the mutation review and executes the edited fields only");

  await mount(); await send("Plan my reading"); await answerWith({ suggestedTasks: [{ title: "Đọc sách" }] });
  heldAction = defer(); await act(async () => { void proposalCards()[0].props.onConfirm(); await tick(); });
  await act(async () => { byText("Conversation B").props.onClick(); });
  await act(async () => { heldAction.resolve(); await tick(); });
  assert.equal(proposalCards().length, 0); assert.ok(!transcript().includes("thành công"));
  const savedProposal = writes.filter(write => write.id === "a").at(-1).payload.messages.flatMap(item => item.actionProposals || []);
  assert.equal(savedProposal[0].executionStatus, "completed");
  await unmount(); console.log("PASS actual Chat proposals: action result is saved in its source conversation after navigation");

  await mount(); fixtureTasks.push({ id: "task-fixture", title: "Đọc sách", userId: "owner" });
  await send("Remove that item"); await answerWith({ intent: "DELETE_TASK", taskId: "task-fixture" });
  await act(async () => { void proposalCards()[0].props.onConfirm(); await tick(); });
  assert.equal(actionCalls.length, 0); assert.ok(mutationModal().props.review);
  await act(async () => { const confirm = mutationModal().props.onExecute; void confirm(); void confirm(); await tick(); });
  assert.equal(actionCalls.length, 1); assert.equal(actionCalls[0].executor, "deleteAiTaskWithVerification");
  await unmount();
  await mount(); await send("Plan this appointment"); await answerWith({ calendarPlan: { events: [{ title: "Ôn tập", startDate: "2027-01-05", endDate: "2027-01-05", startTime: "08:00", endTime: "09:00" }] } });
  assert.equal(proposalCards().length, 1); assert.equal(proposalCards()[0].props.proposal.actionType, "createCalendarEvent");
  await act(async () => { const confirm = proposalCards()[0].props.onConfirm; void confirm(); void confirm(); await tick(); });
  assert.equal(actionCalls.length, 1); assert.equal(actionCalls[0].executor, "createAiCalendarEventWithVerification");
  await unmount(); console.log("PASS actual Chat proposals: deletion requires the existing confirmation modal; calendar-plan proposal uses one verified execution on repeated confirm");

  await mount(); await send("Explain gravity");
  await act(async () => { auth.currentUser = { ...authUser, uid: "another-owner" }; renderer.update(React.createElement(Chat)); await tick(); });
  assert.equal(calls[0].signal.aborted, true);
  const previousWrites = writes.length;
  await respond(calls[0], "PRIVATE OLD OWNER ANSWER");
  assert.ok(!transcript().includes("PRIVATE OLD OWNER ANSWER"));
  assert.equal(writes.length, previousWrites);
  await unmount(); console.log("PASS actual Chat: account switch aborts pending requests and rejects old-owner replies and persistence");

  const api = await load("src/services/apiClient.js"); await api.evaluate();
  const controller = new AbortController(); let fetchCount = 0;
  globalThis.fetch = async () => { fetchCount += 1; return new Response("{}", { status: 429 }); };
  const pendingRetry = api.namespace.apiRequest("https://retry.invalid", { signal: controller.signal, retryPolicy: { maxAttempts: 3, baseDelayMs: 1000 } });
  await tick(); controller.abort();
  await assert.rejects(pendingRetry, error => error.code === "REQUEST_ABORTED");
  assert.equal(fetchCount, 1);
  console.log("PASS actual API client: cancellation during retry backoff prevents the next fetch");
} finally {
  if (renderer) { try { await act(async () => renderer.unmount()); } catch { /* Already disposed. */ } }
  globalThis.fetch = originalFetch;
}
