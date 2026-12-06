export function normalizeChatResponse(data = {}) {
  const answer = String(data.answer || data.reply || "").trim();
  const suggestedTasks = Array.isArray(data.suggestedTasks)
    ? data.suggestedTasks
    : Array.isArray(data.suggestedActions)
      ? data.suggestedActions
      : [];

  return {
    ...data,
    success: data.success !== false,
    conversationId: data.conversationId || "",
    intent: data.intent || "GENERAL_CONVERSATION",
    answer,
    reply: answer,
    confidenceLevel: data.confidenceLevel || data.confidence || "",
    requiresClarification: Boolean(data.requiresClarification),
    clarificationQuestion: data.clarificationQuestion || "",
    requiresConfirmation: Boolean(data.requiresConfirmation),
    sources: Array.isArray(data.sources) ? data.sources : [],
    suggestedTasks,
    suggestedActions: Array.isArray(data.suggestedActions)
      ? data.suggestedActions
      : [],
    structuredActions: Array.isArray(data.structuredActions)
      ? data.structuredActions
      : [],
    actionPlan: data.actionPlan && typeof data.actionPlan === "object"
      ? data.actionPlan
      : null,
    calendarPlan: data.calendarPlan && typeof data.calendarPlan === "object"
      ? data.calendarPlan
      : null,
    status: data.status || "",
    orchestrationTrace: data.orchestrationTrace && typeof data.orchestrationTrace === "object"
      ? data.orchestrationTrace
      : null,
    conversationState: data.conversationState && typeof data.conversationState === "object"
      ? data.conversationState
      : null,
    primaryIntent: data.primaryIntent || "",
    secondaryIntents: Array.isArray(data.secondaryIntents)
      ? data.secondaryIntents
      : [],
    conflicts: Array.isArray(data.conflicts) ? data.conflicts : [],
    warnings: Array.isArray(data.warnings) ? data.warnings : [],
    memoryCandidates: Array.isArray(data.memoryCandidates)
      ? data.memoryCandidates
      : [],
    metadata: data.metadata && typeof data.metadata === "object"
      ? { ...data.metadata }
      : {},
  };
}
