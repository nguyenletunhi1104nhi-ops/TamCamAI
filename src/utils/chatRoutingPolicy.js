import { normalizeQuery } from "./productivityContext.js";
import { documentQuery, reasoningGate, routingText, routingSignal, isContextualFollowup } from "./intentRouting.js";

const personal = /\b(cong viec|task|lich|deadline|han hoan thanh|qua han|uu tien|ke hoach|tai lieu|file|pdf|docx|xlsx|document|schedule|calendar|overdue|checklist|thoi quen|so thich|ghi nho|bo nho)\b/;
const followup = /\b(no|cai do|viec do|ke tren|vua roi|tiep|them|that|it|those|above|more|continue)\b/;
// This decides whether to fetch personal context, never replaces reasoning with a rule answer.
export function needsPersonalContext(message, history = []) {
  const text = normalizeQuery(message);
  if (documentQuery(message, history)) return true;
  if (isContextualFollowup(message)) {
    const anchor = [...history].reverse().find(item => item.role === "user" && !isContextualFollowup(item.content));
    if (anchor) return needsPersonalContext(anchor.content);
  }
  // Mentioning "deadline" while comparing concepts is not access to personal tasks.
  if (reasoningGate(message) && routingSignal('reasoning', routingText(message))
    && !/\b(?:cua toi|cua minh|toi co|toi can|viec cua|cac cong viec)\b/.test(routingText(message))) return false;
  if (personal.test(text)) return true;
  if (/\b(toi|minh|my|me)\b/.test(text) && /\b(hoc|study|lam|work|ranh|thich|prefer|routine)\b/.test(text)) return true;
  return followup.test(text) && history.slice(-6).some(item => personal.test(normalizeQuery(item.content)));
}
