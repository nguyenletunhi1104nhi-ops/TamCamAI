// Pure conversation text helpers, extracted without behavior changes.
export const fixMojibake = (text) => {
  const value = String(text || "");

  const looksMojibake =
    value.includes("\u00c3") ||
    value.includes("\u00c4") ||
    value.includes("\u00c6") ||
    value.includes("\u00c2") ||
    value.includes("\u00e1\u00ba") ||
    value.includes("\u00e1\u00bb");

  if (!looksMojibake) {
    return value;
  }

  try {
    let decoded = value;

    for (let index = 0; index < 3; index += 1) {
      const bytes = Uint8Array.from(decoded, (char) => char.charCodeAt(0) & 255);
      const nextValue = new TextDecoder("utf-8", {
        fatal: false,
      }).decode(bytes);

      if (nextValue.includes("\ufffd") || nextValue === decoded) {
        break;
      }

      decoded = nextValue;
    }

    return decoded;
  } catch {
    return value;
  }
};

export const getConversationTitle = (chatMessages) => {
  const firstUserMessage = chatMessages.find(
    (item) => item.role === "user" && item.content
  );

  if (!firstUserMessage) {
    return "Chat mới";
  }

  return firstUserMessage.content.slice(0, 42);
};

export const buildConversationSummarySnapshot = (chatMessages = []) => {
  const recentMessages = chatMessages
    .filter((item) => item?.content)
    .slice(-8)
    .map((item) => ({
      role: item.role,
      content: String(item.content).slice(0, 500),
      intent: item.intent || "",
    }));
  const latestUserMessage = [...recentMessages]
    .reverse()
    .find((item) => item.role === "user");
  const latestAssistantMessage = [...recentMessages]
    .reverse()
    .find((item) => item.role === "assistant");

  return {
    currentTopic: latestUserMessage?.content || "",
    currentState: latestAssistantMessage?.content || "",
    recentMessages,
    updatedAt: new Date().toISOString(),
  };
};

