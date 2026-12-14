// One contract for Chat and Settings. Never use prefix deletion: a different
// account can have a UID beginning with the same characters.
export function personalChatStorageKeys(uid) {
  if (typeof uid !== "string" || !uid) throw new TypeError("A user ID is required");
  return {
    conversations: `tamcam-chat-conversations:${uid}`,
    documents: `tamcam-chat-documents:${uid}`,
    feedback: `tamcam-chat-feedback:${uid}`,
    activeConversation: `tamcam_chat_active_${uid}`,
  };
}

export function clearPersonalChatStorage(uid, storage) {
  const keys = Object.values(personalChatStorageKeys(uid));
  let failed = 0;
  for (const key of keys) {
    try {
      storage.removeItem(key);
      if (storage.getItem(key) !== null) failed += 1;
    } catch {
      failed += 1;
    }
  }
  return { ok: failed === 0, failed };
}
