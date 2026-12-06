import { normalizeQuery } from "./productivityContext.js";

const personal = /\b(cong viec|task|lich|deadline|han hoan thanh|qua han|uu tien|ke hoach|tai lieu|file|pdf|docx|xlsx|document|schedule|calendar|overdue|checklist|thoi quen|so thich|ghi nho|bo nho)\b/;
const followup = /\b(no|cai do|viec do|ke tren|vua roi|tiep|them|that|it|those|above|more|continue)\b/;
// This decides whether to fetch personal context, never replaces reasoning with a rule answer.
export function needsPersonalContext(message, history = []) {
  const text = normalizeQuery(message);
  if (personal.test(text)) return true;
  if (/\b(toi|minh|my|me)\b/.test(text) && /\b(hoc|study|lam|work|ranh|thich|prefer|routine)\b/.test(text)) return true;
  return followup.test(text) && history.slice(-6).some(item => personal.test(normalizeQuery(item.content)));
}
