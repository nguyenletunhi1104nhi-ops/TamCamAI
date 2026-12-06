export const BUSY_REQUEST_STATES = new Set(["submitting", "processing", "retrieving_context"]);
export const isChatRequestBusy = request => BUSY_REQUEST_STATES.has(request?.status);
export const REQUEST_STAGE_LABELS = Object.freeze({
  submitting: "Đang gửi yêu cầu…", processing: "Đang phân tích yêu cầu…",
  tasks: "Đang kiểm tra công việc…", calendar: "Đang tra cứu lịch trình…",
  documents: "Đang tìm thông tin trong tài liệu…", context: "Đang lấy dữ liệu liên quan…",
  response: "Đang tạo phản hồi…", memory: "Đang kiểm tra thông tin đã lưu…",
});

export function createChatRequestManager({ onChange = () => {}, createId = () => globalThis.crypto.randomUUID() } = {}) {
  const requests = new Map();
  const emit = () => onChange(Object.fromEntries([...requests].map(([key, request]) => [key, {
    conversationId: request.conversationId, requestId: request.requestId, turnId: request.turnId,
    replyId: request.replyId, status: request.status, stage: request.stage, error: request.error || "",
    failureCode: request.failureCode || "", sideEffectStarted: Boolean(request.sideEffectStarted),
    retryable: Boolean(request.retryable && request.attempt < 3 && !request.sideEffectStarted),
    attempt: request.attempt, persistenceError: request.persistenceError || "",
  }])));
  const isCurrent = request => requests.get(request.conversationId) === request && isChatRequestBusy(request) && !request.controller.signal.aborted;
  return {
    get: id => requests.get(id),
    isCurrent,
    begin(conversationId, input, { retry = false, ownerId = "", history = [], revision = null } = {}) {
      const previous = requests.get(conversationId);
      if (isChatRequestBusy(previous)) return null; // Synchronous guard, independent of React batching.
      if (retry && (!previous || !previous.retryable || previous.sideEffectStarted || previous.attempt >= 3 || !["error", "cancelled"].includes(previous.status))) return null;
      const turnId = retry ? previous.turnId : revision?.turnId || createId();
      const request = { conversationId, input: retry ? previous.input : input, ownerId,
        turnId, userMessageId: retry ? previous.userMessageId : revision?.userMessageId || `user-${turnId}`, replyId: retry ? previous.replyId : revision?.replyId || `reply-${turnId}`,
        requestId: createId(), attempt: retry ? previous.attempt + 1 : 1, status: "submitting", stage: "submitting",
        history: retry ? previous.history : history, controller: new AbortController(), retryable: false,
        previousVersions: retry ? previous.previousVersions : revision?.previousVersions || [],
        memoryAttempted: retry ? previous.memoryAttempted : Boolean(revision), memoryResult: retry ? previous.memoryResult : null,
        startedAt: Date.now(), sideEffectStarted: false };
      requests.set(conversationId, request); emit(); return request;
    },
    bind(request, conversationId) {
      if (!isCurrent(request) || isChatRequestBusy(requests.get(conversationId))) return false;
      requests.delete(request.conversationId); request.conversationId = conversationId;
      requests.set(conversationId, request); emit(); return true;
    },
    phase(request, status, stage = status) {
      if (!isCurrent(request)) return false;
      request.status = status; request.stage = stage; emit(); return true;
    },
    finish(request, status = "success", details = {}) {
      if (!isCurrent(request)) return false;
      Object.assign(request, details, { status }); emit(); return true;
    },
    persistence(request, message) {
      if (requests.get(request.conversationId) !== request) return;
      request.persistenceError = message; emit();
    },
    cancel(conversationId, { silent = false } = {}) {
      const request = requests.get(conversationId);
      if (!isChatRequestBusy(request)) return null;
      request.status = "cancelled"; request.retryable = !request.sideEffectStarted;
      request.controller.abort(); if (!silent) emit(); return request;
    },
    clear({ silent = false } = {}) {
      for (const request of requests.values()) if (isChatRequestBusy(request)) request.controller.abort();
      requests.clear(); if (!silent) emit();
    },
  };
}

export function createConversationMessageStore() {
  const messages = new Map(), writes = new Map();
  return {
    get: id => messages.get(id),
    delete: id => messages.delete(id),
    set: (id, value) => { if (id) messages.set(id, value); },
    hydrate(conversations) { for (const item of conversations) if (!messages.has(item.id)) messages.set(item.id, item.messages || []); },
    upsert(id, incoming, seed = []) {
      const next = [...(messages.get(id) || seed)];
      for (const message of incoming) {
        const index = next.findIndex(item => item.id === message.id);
        if (index < 0) next.push(message); else next[index] = message;
      }
      messages.set(id, next); return next;
    },
    persist(id, operation) {
      const write = (writes.get(id) || Promise.resolve()).catch(() => {}).then(operation);
      writes.set(id, write);
      write.finally(() => { if (writes.get(id) === write) writes.delete(id); }).catch(() => {});
      return write;
    },
    clear() { messages.clear(); writes.clear(); },
  };
}

export function mergeConversationSnapshots(remote, local) {
  const byId = new Map(remote.map(item => [item.id, item]));
  for (const item of local) {
    const saved = byId.get(item.id);
    if (!saved) byId.set(item.id, item);
    else if (item.pendingSync) {
      const messages = new Map((saved.messages || []).map(message => [message.id, message]));
      for (const message of item.messages || []) messages.set(message.id, message);
      byId.set(item.id, { ...saved, ...item, messages: [...messages.values()].sort((a, b) => String(a.createdAt || "").localeCompare(String(b.createdAt || ""))) });
    }
  }
  return [...byId.values()];
}
