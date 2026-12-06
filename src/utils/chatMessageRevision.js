import { proposalsForMessage } from "../services/aiActionSchema.js";

export function revisableChatTurn(messages) {
  const index = messages.findLastIndex(item => item.role === "user");
  if (index < 0) return null;
  const user = messages[index], replies = messages.slice(index + 1).filter(item => item.role === "assistant");
  const reply = replies.at(-1);
  if (!reply || replies.length !== 1 || ["error", "cancelled", "pending"].includes(reply.requestStatus) || proposalsForMessage(reply).length ||
      reply.metadata?.responseType === "action_result" || reply.intent === "MEMORY" || /ghi nh[oớ]|hãy nhớ|hay nho|quên|xóa.*bộ nhớ/i.test(user.content)) return null;
  return { user, reply, history: messages.slice(0, index) };
}
