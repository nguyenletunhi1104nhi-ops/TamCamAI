import policy from "../../ai-service/shared/routing-policy.json" with { type: "json" };

export const routingText = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[đĐ]/g, "d").toLowerCase().replace(/[^a-z0-9:\-/\s]+/g, " ").replace(/\s+/g, " ").trim();
export const routingSignal = (name, text) => new RegExp(policy[name]).test(text);
export const isCalendarNoteRequest = message => !/[?？"“”`]/.test(String(message)) && routingSignal('calendarNote', routingText(message));
export const isContextualFollowup = message => {
  const text = routingText(message);
  return routingSignal("followup", text) || routingSignal("reference", text);
};
export const isSingleTaskRequest = message => new RegExp(policy.prefix +
  "(?:tao|them|create|add)\\s+(?:dung\\s+)?(?:(?:mot|1|a)\\s+)?(?:cong viec|task|nhiem vu)\\s+").test(routingText(message));
export function reasoningGate(message) {
  const text = routingText(message);
  const write = isCalendarNoteRequest(message) || new RegExp(policy.prefix + policy.write).test(text) || routingSignal("mixedWrite", text);
  if (write) return routingSignal("reasoning", text) || routingSignal("reference", text) || routingSignal("multipleItems", text);
  const planning = new RegExp(policy.prefix + policy.planning).test(text);
  if (planning && !routingSignal("reasoning", text)) return false;
  if (/^(pdf|docx|txt|file) la gi$/.test(text)) return true;
  if (routingSignal("document", text)) return false; // RAG path, not business lookup.
  if (/^(hi|hello|xin chao|chao ban|cam on|thank you)$/.test(text)) return false;
  return routingSignal("reasoning", text) || isContextualFollowup(message)
    || !(routingSignal("retrieval", text) && routingSignal("personalEntity", text));
}

export function selectConversationHistory(message, history = [], limit = 6) {
  const safe = history.filter(item => ["user", "assistant"].includes(item.role) && item.content);
  if (!isContextualFollowup(message)) return safe.slice(-limit);
  // Preserve the latest explicit topic plus its answer, then the most recent turns.
  // No generated summary or automatic long-term memory is introduced.
  let anchor = -1;
  for (let index = safe.length - 1; index >= 0; index--) {
    if (safe[index].role === "user" && !isContextualFollowup(safe[index].content)) { anchor = index; break; }
  }
  const indices = new Set();
  if (anchor >= 0) for (let i = anchor; i < Math.min(anchor + 2, safe.length); i++) indices.add(i);
  for (let i = Math.max(anchor, 0, safe.length - (limit - indices.size)); i < safe.length; i++) indices.add(i);
  return [...indices].sort((a, b) => a - b).slice(-limit).map(index => safe[index]);
}

export function documentQuery(message, history = [], documents = []) {
  const text = routingText(message);
  if (/^(pdf|docx|txt|file) la gi$/.test(text)) return false;
  if (routingSignal("document", text) || documents.some(doc => doc.fileName && text.includes(routingText(doc.fileName)))) return true;
  if (isContextualFollowup(message)) {
    const anchor = [...history].reverse().find(item => item.role === "user" && !isContextualFollowup(item.content));
    return anchor ? documentQuery(anchor.content, [], documents) : false;
  }
  return documents.length > 0 && /\b(?:bao nhieu|tong so|liet ke)\b.{0,60}\b(?:nhan vien|don hang|doanh thu)\b/.test(text);
}

export function documentRetrievalQuery(message, history = []) {
  if (!isContextualFollowup(message)) return message;
  const anchor = [...history].reverse().find(item => item.role === "user" && !isContextualFollowup(item.content));
  return anchor ? `${String(anchor.content).slice(0, 500)}\n${message}` : message;
}
