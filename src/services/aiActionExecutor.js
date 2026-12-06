import { API_TIMEOUTS, API_ERROR_CODES, apiRequest } from "./apiClient";
import {
  buildActionRequestHash,
  buildCalendarEventIdempotencyKey,
  buildTaskIdempotencyKey,
  evaluateConfirmationGate,
  normalizeActionText,
  stableActionHash,
  stableStringify,
  validateTaskForExecution,
} from "./aiActionRuntimeCore";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

function getServerActionType(clientActionType) {
  const normalized = normalizeActionText(clientActionType);

  if (normalized.includes("calendar") && normalized.includes("delete")) {
    return "deleteCalendarEvent";
  }

  if (
    normalized.includes("calendar") &&
    (normalized.includes("update") ||
      normalized.includes("reschedule") ||
      normalized.includes("move"))
  ) {
    return "updateCalendarEvent";
  }

  if (normalized.includes("calendar") || normalized.includes("event")) {
    return "createCalendarEvent";
  }

  if (normalized.includes("delete")) return "deleteTask";
  if (normalized.includes("update") || normalized.includes("complete") || normalized.includes("reopen") || normalized.includes("checklist")) {
    return "updateTask";
  }

  return "createTask";
}

function buildActionId({ userId, actionType, args, idempotencyKey }) {
  return `${actionType}:${stableActionHash(
    stableStringify({
      userId,
      actionType,
      args,
      idempotencyKey,
    })
  )}`;
}

async function executeServerAction({
  user,
  actionType,
  args,
  confirmed,
  idempotencyKey,
  signal,
}) {
  if (!user?.uid) {
    return {
      ok: false,
      status: "auth_required",
      error: "Bạn cần đăng nhập trước khi thực hiện thao tác AI.",
    };
  }

  const token = await user.getIdToken();
  const actionId = buildActionId({
    userId: user.uid,
    actionType,
    args,
    idempotencyKey,
  });
  const requestHash = buildActionRequestHash({
    userId: user.uid,
    actionId,
    actionType,
    arguments: args,
    idempotencyKey,
  });
  try {
    const { data, status } = await apiRequest(`${API_BASE_URL}/api/ai-actions/execute`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        actionId,
        actionType,
        arguments: args,
        idempotencyKey,
        confirmation: confirmed
          ? {
              confirmed: true,
              actionId,
              actionType,
              requestHash,
            }
          : {
              confirmed: false,
              actionId,
              actionType,
              requestHash,
            },
      }),
      signal,
      timeoutMs: API_TIMEOUTS.MUTATION,
      source: "ai-action-executor",
      retryPolicy: {
        maxAttempts: 1,
      },
    });

    return {
      ...data,
      ok: Boolean(status >= 200 && status < 300 && data.ok),
      httpStatus: status,
      requestHash: data.requestHash || requestHash,
      idempotencyKey: data.idempotencyKey || idempotencyKey,
    };
  } catch (error) {
    let serverResult;
    try { serverResult = JSON.parse(error.rawBody || "null"); } catch { /* No structured backend result. */ }
    if (serverResult?.actionId === actionId && typeof serverResult.ok === "boolean" && typeof serverResult.status === "string") {
      return { ...serverResult, ok: false, verified: serverResult.verified === true,
        status: error.status >= 500 && !serverResult.verified && serverResult.status === "failed" ? "unknown_execution_state" : serverResult.status,
        httpStatus: error.status, requestHash, idempotencyKey };
    }
    const executionMayBeUnknown =
      error?.code === API_ERROR_CODES.REQUEST_TIMEOUT ||
      error?.code === API_ERROR_CODES.NETWORK_ERROR || error?.code === API_ERROR_CODES.REQUEST_ABORTED || error?.status >= 500;

    return {
      ok: false,
      status: executionMayBeUnknown ? "unknown_execution_state" : "failed",
      error:
        error?.message ||
        "Không thể kết nối server để thực hiện thao tác AI.",
      errorCode: error?.code || API_ERROR_CODES.UNKNOWN_ERROR,
      errorKind: error?.errorKind || "",
      retryable: Boolean(error?.retryable),
      httpStatus: error?.status || 0,
      requestId: error?.requestId || "",
      requestHash,
      idempotencyKey,
    };
  }
}

export {
  evaluateConfirmationGate,
  normalizeActionText,
  stableActionHash,
  validateTaskForExecution,
};

export async function createAiTaskWithVerification({
  user,
  task,
  confirmed = false,
  signal,
  operationId,
}) {
  const actionType = "createTask";
  const idempotencyKey = operationId ? `task-create:${operationId}` : buildTaskIdempotencyKey(user?.uid || "", task, "CREATE_TASK");

  return executeServerAction({
    user,
    actionType,
    args: { task },
    confirmed,
    idempotencyKey,
    signal,
  });
}

export async function updateAiTaskWithVerification({
  user,
  taskId,
  updatedFields,
  actionType: clientActionType = "UPDATE_TASK",
  confirmed = false,
  signal,
  operationId,
}) {
  const actionType = getServerActionType(clientActionType);
  const idempotencyKey = operationId ? `task-update:${operationId}` : `${actionType}:${stableActionHash(
    stableStringify({
      userId: user?.uid || "",
      taskId,
      updatedFields: updatedFields || {},
      clientActionType,
    })
  )}`;

  return executeServerAction({
    user,
    actionType,
    args: {
      taskId,
      updatedFields,
      clientActionType,
    },
    confirmed,
    idempotencyKey,
    signal,
  });
}

export async function deleteAiTaskWithVerification({
  user,
  taskId,
  confirmed = false,
  signal,
  operationId,
}) {
  const actionType = "deleteTask";
  const idempotencyKey = operationId ? `task-delete:${operationId}` : `${actionType}:${stableActionHash(
    stableStringify({
      userId: user?.uid || "",
      taskId,
    })
  )}`;

  return executeServerAction({
    user,
    actionType,
    args: { taskId },
    confirmed,
    idempotencyKey,
    signal,
  });
}

export async function createAiCalendarEventWithVerification({
  user,
  event,
  confirmed = false,
  signal,
  operationId,
}) {
  const actionType = "createCalendarEvent";
  const idempotencyKey = operationId ? `calendar-create:${operationId}` : buildCalendarEventIdempotencyKey(
    user?.uid || "",
    event,
    "CREATE_CALENDAR_EVENT"
  );

  return executeServerAction({
    user,
    actionType,
    args: { event },
    confirmed,
    idempotencyKey,
    signal,
  });
}

export async function updateAiCalendarEventWithVerification({
  user,
  eventId,
  updatedFields,
  confirmed = false,
  signal,
  operationId,
}) {
  const actionType = "updateCalendarEvent";
  const idempotencyKey = operationId ? `calendar-update:${operationId}` : `${actionType}:${stableActionHash(
    stableStringify({
      userId: user?.uid || "",
      eventId,
      updatedFields: updatedFields || {},
    })
  )}`;

  return executeServerAction({
    user,
    actionType,
    args: {
      eventId,
      updatedFields,
    },
    confirmed,
    idempotencyKey,
    signal,
  });
}

export async function deleteAiCalendarEventWithVerification({
  user,
  eventId,
  confirmed = false,
  signal,
  operationId,
}) {
  const actionType = "deleteCalendarEvent";
  const idempotencyKey = operationId ? `calendar-delete:${operationId}` : `${actionType}:${stableActionHash(
    stableStringify({
      userId: user?.uid || "",
      eventId,
    })
  )}`;

  return executeServerAction({
    user,
    actionType,
    args: { eventId },
    confirmed,
    idempotencyKey,
    signal,
  });
}
