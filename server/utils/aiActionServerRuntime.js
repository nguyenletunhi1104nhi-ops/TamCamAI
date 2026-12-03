import {
  buildActionRequestHash,
  buildCalendarEventIdempotencyKey,
  buildTaskIdempotencyKey,
  normalizeActionText,
  stableActionHash,
  validateTaskForExecution,
} from "../../src/services/aiActionRuntimeCore.js";
import {
  checkCalendarConflict,
  normalizeCalendarEventDraft,
  validateCalendarEvent,
} from "../../src/utils/internalCalendarUtils.js";

const ACTION_MAP = {
  createTask: "CREATE_TASK",
  updateTask: "UPDATE_TASK",
  deleteTask: "DELETE_TASK",
  createCalendarEvent: "CREATE_CALENDAR_EVENT",
  updateCalendarEvent: "UPDATE_CALENDAR_EVENT",
  deleteCalendarEvent: "DELETE_CALENDAR_EVENT",
};

const ALLOWED_UPDATE_FIELDS = new Set([
  "title",
  "description",
  "category",
  "type",
  "domain",
  "difficulty",
  "necessity",
  "priority",
  "startDate",
  "deadline",
  "startTime",
  "endTime",
  "estimate",
  "reminder",
  "recurrence",
  "assignee",
  "status",
  "completed",
  "checklist",
  "suggestedSteps",
]);

const ALLOWED_CALENDAR_UPDATE_FIELDS = new Set([
  "title",
  "description",
  "startDate",
  "endDate",
  "startTime",
  "endTime",
  "allDay",
  "category",
  "priority",
  "status",
  "taskId",
  "recurrence",
  "timezone",
]);

function errorResult(statusCode, status, error, details = {}) {
  return {
    statusCode,
    body: {
      ok: false,
      status,
      error,
      ...details,
    },
  };
}

function normalizeServerActionType(actionType) {
  const normalized = String(actionType || "").trim();

  if (ACTION_MAP[normalized]) {
    return normalized;
  }

  const lower = normalized.toLowerCase();
  return Object.keys(ACTION_MAP).find((key) => key.toLowerCase() === lower) || "";
}

function isValidIsoDate(value) {
  if (!value) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return false;

  const [year, month, day] = String(value).split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function isValidTime(value) {
  return !value || /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value));
}

function normalizeChecklist(value) {
  if (!Array.isArray(value)) return [];

  return value
    .map((item, index) => ({
      id: item?.id || `step-${index + 1}`,
      title: String(item?.title || item || "").trim(),
      completed: Boolean(item?.completed),
    }))
    .filter((item) => item.title);
}

function sanitizeCreateTask(rawTask, userId, serverTimestamp) {
  const nowIso = new Date().toISOString();
  const task = {
    ...rawTask,
    title: String(rawTask?.title || "").trim(),
    description: String(rawTask?.description || "").trim(),
    category: rawTask?.category || "General",
    type: rawTask?.type || "Task",
    domain: rawTask?.domain || "General",
    difficulty: rawTask?.difficulty || "Trung bình",
    necessity: rawTask?.necessity || "Trung bình",
    priority: rawTask?.priority || "Trung bình",
    startDate: rawTask?.startDate || rawTask?.deadline || "",
    deadline: rawTask?.deadline || rawTask?.startDate || "",
    startTime: rawTask?.startTime || "",
    endTime: rawTask?.endTime || "",
    estimate: rawTask?.estimate || "",
    reminder: rawTask?.reminder || "Không nhắc",
    recurrence: rawTask?.recurrence || "",
    assignee: rawTask?.assignee || "Tôi",
    status: rawTask?.status || "To do",
    completed: Boolean(rawTask?.completed),
    checklist: normalizeChecklist(rawTask?.checklist || rawTask?.suggestedSteps),
    suggestedSteps: Array.isArray(rawTask?.suggestedSteps)
      ? rawTask.suggestedSteps
      : normalizeChecklist(rawTask?.checklist).map((item) => item.title),
    source: rawTask?.source || "TamCam AI",
    userId,
    userEmail: rawTask?.userEmail || "",
    createdAtLocal: rawTask?.createdAtLocal || nowIso,
    updatedAtLocal: rawTask?.updatedAtLocal || nowIso,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  delete task.owner;
  delete task.verification;
  delete task.audit;

  return task;
}

function sanitizeCreateCalendarEvent(rawEvent, userId, serverTimestamp) {
  const nowIso = new Date().toISOString();
  const event = {
    ...normalizeCalendarEventDraft(rawEvent, userId),
    createdAtLocal: rawEvent?.createdAtLocal || nowIso,
    updatedAtLocal: rawEvent?.updatedAtLocal || nowIso,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  delete event.owner;
  delete event.audit;
  delete event.verification;

  return event;
}

function sanitizeCalendarUpdateFields(updatedFields = {}) {
  const sanitized = {};

  for (const [key, value] of Object.entries(updatedFields || {})) {
    if (ALLOWED_CALENDAR_UPDATE_FIELDS.has(key)) {
      sanitized[key] = value;
    }
  }

  return sanitized;
}

function validateCalendarUpdateFields(existingEvent, updatedFields) {
  const errors = [];

  if (Object.keys(updatedFields).length === 0) {
    errors.push("NO_ALLOWED_CALENDAR_UPDATE_FIELDS");
  }

  const merged = {
    ...existingEvent,
    ...updatedFields,
  };
  const validation = validateCalendarEvent(merged);

  if (!validation.ok) {
    errors.push(...validation.errors);
  }

  return errors;
}

function sanitizeUpdateFields(updatedFields = {}) {
  const sanitized = {};

  for (const [key, value] of Object.entries(updatedFields || {})) {
    if (ALLOWED_UPDATE_FIELDS.has(key)) {
      sanitized[key] = value;
    }
  }

  return sanitized;
}

function validateUpdateFields(updatedFields) {
  const errors = [];

  if (Object.keys(updatedFields).length === 0) {
    errors.push("No allowed update fields were provided.");
  }

  if (updatedFields.title !== undefined && !String(updatedFields.title).trim()) {
    errors.push("Task title cannot be empty.");
  }

  if (updatedFields.title !== undefined && String(updatedFields.title).trim().length > 90) {
    errors.push("Task title is too long. Shorten it before updating.");
  }

  if (!isValidIsoDate(updatedFields.startDate) || !isValidIsoDate(updatedFields.deadline)) {
    errors.push("Invalid date. Expected YYYY-MM-DD.");
  }

  if (!isValidTime(updatedFields.startTime) || !isValidTime(updatedFields.endTime)) {
    errors.push("Invalid time. Expected HH:mm.");
  }

  return errors;
}

function verifyFields(savedTask, expectedFields) {
  return Object.entries(expectedFields || {}).every(([key, value]) => {
    if (key === "updatedAt") return true;
    if (value === undefined) return true;
    return String(savedTask?.[key] ?? "") === String(value ?? "");
  });
}

function buildDefaultIdempotencyKey({ userId, actionType, actionArguments }) {
  if (actionType === "createTask") {
    return buildTaskIdempotencyKey(userId, actionArguments?.task || actionArguments);
  }

  if (actionType === "createCalendarEvent") {
    return buildCalendarEventIdempotencyKey(
      userId,
      actionArguments?.event || actionArguments,
      "CREATE_CALENDAR_EVENT"
    );
  }

  return `${actionType}:${stableActionHash(
    JSON.stringify({
      userId,
      taskId: actionArguments?.taskId || "",
      eventId: actionArguments?.eventId || "",
      fields: actionArguments?.updatedFields || {},
    })
  )}`;
}

async function writeAudit(deps, record) {
  try {
    await deps.writeAudit(record);
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error?.message || "audit-failed",
    };
  }
}

async function finalizeExecution(deps, executionId, patch) {
  await deps.updateExecution(executionId, {
    ...patch,
    updatedAt: deps.serverTimestamp(),
  });
}

async function failWithAudit({
  deps,
  executionId = "",
  statusCode,
  status,
  error,
  actionId,
  userId,
  actionType,
  idempotencyKey,
  requestHash,
  resourceId = "",
  errorType = "",
  details = {},
}) {
  const audit = await writeAudit(
    deps,
    buildAuditRecord({
      actionId,
      userId,
      actionType,
      status,
      resourceId,
      idempotencyKey,
      requestHash,
      verified: false,
      errorType: errorType || error,
      error,
      details,
      serverTimestamp: deps.serverTimestamp,
    })
  );

  if (executionId) {
    await finalizeExecution(deps, executionId, {
      status,
      errorType: errorType || error,
      error,
      auditOk: audit.ok,
      details,
    });
  }

  return {
    statusCode,
    body: {
      ok: false,
      status,
      error,
      actionId,
      resourceId,
      idempotencyKey,
      requestHash,
      audit,
      ...details,
    },
  };
}

function buildAuditRecord({
  actionId,
  userId,
  actionType,
  status,
  resourceId = "",
  idempotencyKey,
  requestHash,
  verified = false,
  source = "ai",
  errorType = "",
  error = "",
  details = {},
  serverTimestamp,
}) {
  return {
    actionId,
    userId,
    actionType,
    status,
    resourceId,
    idempotencyKey,
    requestHash,
    verified,
    source,
    errorType,
    error,
    details,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

export function createAiActionServerRuntime(deps) {
  async function execute({ authUser, body }) {
    const userId = authUser?.uid || "";

    if (!userId) {
      return errorResult(401, "auth_required", "AUTH_REQUIRED");
    }

    if (body?.userId && body.userId !== userId) {
      return errorResult(403, "forbidden", "USER_MISMATCH");
    }

    const actionType = normalizeServerActionType(body?.actionType);
    if (!actionType) {
      return errorResult(400, "unsupported_action", "UNSUPPORTED_ACTION");
    }

    const actionArguments = body?.arguments || {};
    const actionId =
      String(body?.actionId || "").trim() ||
      `${actionType}:${stableActionHash(JSON.stringify(actionArguments))}`;
    const idempotencyKey =
      String(body?.idempotencyKey || "").trim() ||
      buildDefaultIdempotencyKey({ userId, actionType, actionArguments });
    const requestHash = buildActionRequestHash({
      userId,
      actionId,
      actionType,
      arguments: actionArguments,
      idempotencyKey,
    });
    const confirmation = body?.confirmation || {};

    if (
      confirmation.confirmed !== true ||
      confirmation.actionId !== actionId ||
      confirmation.actionType !== actionType ||
      confirmation.requestHash !== requestHash
    ) {
      const audit = await writeAudit(
        deps,
        buildAuditRecord({
          actionId,
          userId,
          actionType,
          status: "pending_confirmation",
          idempotencyKey,
          requestHash,
          errorType: "confirmation_required",
          serverTimestamp: deps.serverTimestamp,
        })
      );

      return errorResult(409, "confirmation_required", "CONFIRMATION_REQUIRED", {
        actionId,
        actionType,
        idempotencyKey,
        requestHash,
        audit,
      });
    }

    const executionId = `${userId}_${stableActionHash(idempotencyKey)}`;
    const claimed = await deps.claimExecution({
      executionId,
      record: {
        actionId,
        userId,
        actionType,
        idempotencyKey,
        requestHash,
        status: "executing",
        resourceId: "",
        createdAt: deps.serverTimestamp(),
        updatedAt: deps.serverTimestamp(),
      },
    });

    if (!claimed.claimed) {
      const existing = claimed.record || {};

      if (existing.status === "completed" || existing.status === "duplicate") {
        return {
          statusCode: 200,
          body: {
            ok: true,
            status: "duplicate",
            actionId,
            resourceId: existing.resourceId || "",
            verified: Boolean(existing.verified),
            idempotencyKey,
            requestHash,
          },
        };
      }

      return {
        statusCode: 409,
        body: {
          ok: false,
          status: existing.status || "executing",
          error: "ACTION_ALREADY_IN_PROGRESS",
          actionId,
          idempotencyKey,
          requestHash,
        },
      };
    }

    try {
      if (actionType === "createTask") {
        return await executeCreateTask({
          deps,
          executionId,
          actionId,
          userId,
          actionType,
          actionArguments,
          idempotencyKey,
          requestHash,
        });
      }

      if (actionType === "updateTask") {
        return await executeUpdateTask({
          deps,
          executionId,
          actionId,
          userId,
          actionType,
          actionArguments,
          idempotencyKey,
          requestHash,
        });
      }

      if (actionType === "deleteTask") {
        return await executeDeleteTask({
          deps,
          executionId,
          actionId,
          userId,
          actionType,
          actionArguments,
          idempotencyKey,
          requestHash,
        });
      }

      if (actionType === "createCalendarEvent") {
        return await executeCreateCalendarEvent({
          deps,
          executionId,
          actionId,
          userId,
          actionType,
          actionArguments,
          idempotencyKey,
          requestHash,
        });
      }

      if (actionType === "updateCalendarEvent") {
        return await executeUpdateCalendarEvent({
          deps,
          executionId,
          actionId,
          userId,
          actionType,
          actionArguments,
          idempotencyKey,
          requestHash,
        });
      }

      return await executeDeleteCalendarEvent({
        deps,
        executionId,
        actionId,
        userId,
        actionType,
        actionArguments,
        idempotencyKey,
        requestHash,
      });
    } catch (error) {
      const audit = await writeAudit(
        deps,
        buildAuditRecord({
          actionId,
          userId,
          actionType,
          status: "failed",
          idempotencyKey,
          requestHash,
          errorType: "execution_failed",
          error: error?.message || "action-execution-failed",
          serverTimestamp: deps.serverTimestamp,
        })
      );
      await finalizeExecution(deps, executionId, {
        status: "failed",
        error: error?.message || "action-execution-failed",
        auditOk: audit.ok,
      });

      return {
        statusCode: 500,
        body: {
          ok: false,
          status: "failed",
          error: "EXECUTION_FAILED",
          message: error?.message || "Action execution failed.",
          actionId,
          idempotencyKey,
          requestHash,
          audit,
        },
      };
    }
  }

  return { execute };
}

async function executeCreateTask({
  deps,
  executionId,
  actionId,
  userId,
  actionType,
  actionArguments,
  idempotencyKey,
  requestHash,
}) {
  const task = sanitizeCreateTask(actionArguments.task || actionArguments, userId, deps.serverTimestamp);
  const validation = validateTaskForExecution(task);

  if (!validation.ok) {
    return failWithAudit({
      deps,
      executionId,
      statusCode: 400,
      status: "failed",
      error: "VALIDATION_FAILED",
      actionId,
      userId,
      actionType,
      idempotencyKey,
      requestHash,
      errorType: "validation_failed",
      details: { errors: validation.errors },
    });
  }

  const duplicate = await deps.findTaskByIdempotencyKey(userId, idempotencyKey);

  if (duplicate) {
    await finalizeExecution(deps, executionId, {
      status: "duplicate",
      resourceId: duplicate.id,
      verified: true,
    });
    await writeAudit(
      deps,
      buildAuditRecord({
        actionId,
        userId,
        actionType,
        status: "duplicate",
        resourceId: duplicate.id,
        idempotencyKey,
        requestHash,
        verified: true,
        serverTimestamp: deps.serverTimestamp,
      })
    );
    return {
      statusCode: 200,
      body: {
        ok: true,
        status: "duplicate",
        actionId,
        resourceId: duplicate.id,
        verified: true,
        savedTask: duplicate,
        idempotencyKey,
        requestHash,
      },
    };
  }

  const created = await deps.addTask({
    ...task,
    aiIdempotencyKey: idempotencyKey,
    aiActionId: actionId,
    aiRequestHash: requestHash,
  });
  const savedTask = await deps.getTask(created.id);
  const verified =
    Boolean(savedTask) &&
    savedTask.userId === userId &&
    normalizeActionText(savedTask.title) === normalizeActionText(task.title) &&
    String(savedTask.deadline || "") === String(task.deadline || "");
  const status = verified ? "completed" : "verification_failed";
  const audit = await writeAudit(
    deps,
    buildAuditRecord({
      actionId,
      userId,
      actionType,
      status,
      resourceId: created.id,
      idempotencyKey,
      requestHash,
      verified,
      errorType: verified ? "" : "readback_mismatch",
      serverTimestamp: deps.serverTimestamp,
    })
  );
  const finalStatus = verified && !audit.ok ? "execution_succeeded_audit_failed" : status;

  await finalizeExecution(deps, executionId, {
    status: finalStatus,
    resourceId: created.id,
    verified,
    auditOk: audit.ok,
  });

  return {
    statusCode: verified && audit.ok ? 200 : 500,
    body: {
      ok: verified && audit.ok,
      status: finalStatus,
      actionId,
      resourceId: created.id,
      verified,
      savedTask: savedTask ? { id: created.id, ...savedTask } : null,
      idempotencyKey,
      requestHash,
      audit,
    },
  };
}

async function executeUpdateTask({
  deps,
  executionId,
  actionId,
  userId,
  actionType,
  actionArguments,
  idempotencyKey,
  requestHash,
}) {
  const taskId = String(actionArguments.taskId || "").trim();

  if (!taskId) {
    return failWithAudit({
      deps,
      executionId,
      statusCode: 400,
      status: "failed",
      error: "TASK_ID_REQUIRED",
      actionId,
      userId,
      actionType,
      idempotencyKey,
      requestHash,
      errorType: "validation_failed",
    });
  }

  const beforeTask = await deps.getTask(taskId);
  if (!beforeTask || beforeTask.userId !== userId) {
    return failWithAudit({
      deps,
      executionId,
      statusCode: 403,
      status: "failed",
      error: "FORBIDDEN",
      actionId,
      userId,
      actionType,
      resourceId: taskId,
      idempotencyKey,
      requestHash,
      errorType: "forbidden",
    });
  }

  const updatedFields = sanitizeUpdateFields(actionArguments.updatedFields || {});
  const validationErrors = validateUpdateFields(updatedFields);
  if (validationErrors.length > 0) {
    return failWithAudit({
      deps,
      executionId,
      statusCode: 400,
      status: "failed",
      error: "VALIDATION_FAILED",
      actionId,
      userId,
      actionType,
      resourceId: taskId,
      idempotencyKey,
      requestHash,
      errorType: "validation_failed",
      details: { errors: validationErrors },
    });
  }

  await deps.updateTask(taskId, {
    ...updatedFields,
    aiLastMutationKey: idempotencyKey,
    aiActionId: actionId,
    aiRequestHash: requestHash,
    updatedAt: deps.serverTimestamp(),
  });

  const savedTask = await deps.getTask(taskId);
  const verified =
    Boolean(savedTask) &&
    savedTask.userId === userId &&
    verifyFields(savedTask, updatedFields);
  const status = verified ? "completed" : "verification_failed";
  const audit = await writeAudit(
    deps,
    buildAuditRecord({
      actionId,
      userId,
      actionType,
      status,
      resourceId: taskId,
      idempotencyKey,
      requestHash,
      verified,
      errorType: verified ? "" : "readback_mismatch",
      serverTimestamp: deps.serverTimestamp,
    })
  );
  const finalStatus = verified && !audit.ok ? "execution_succeeded_audit_failed" : status;

  await finalizeExecution(deps, executionId, {
    status: finalStatus,
    resourceId: taskId,
    verified,
    auditOk: audit.ok,
  });

  return {
    statusCode: verified && audit.ok ? 200 : 500,
    body: {
      ok: verified && audit.ok,
      status: finalStatus,
      actionId,
      resourceId: taskId,
      verified,
      savedTask: savedTask ? { id: taskId, ...savedTask } : null,
      idempotencyKey,
      requestHash,
      audit,
    },
  };
}

async function executeDeleteTask({
  deps,
  executionId,
  actionId,
  userId,
  actionType,
  actionArguments,
  idempotencyKey,
  requestHash,
}) {
  const taskId = String(actionArguments.taskId || "").trim();

  if (!taskId) {
    return failWithAudit({
      deps,
      executionId,
      statusCode: 400,
      status: "failed",
      error: "TASK_ID_REQUIRED",
      actionId,
      userId,
      actionType,
      idempotencyKey,
      requestHash,
      errorType: "validation_failed",
    });
  }

  const beforeTask = await deps.getTask(taskId);
  if (!beforeTask || beforeTask.userId !== userId) {
    return failWithAudit({
      deps,
      executionId,
      statusCode: 403,
      status: "failed",
      error: "FORBIDDEN",
      actionId,
      userId,
      actionType,
      resourceId: taskId,
      idempotencyKey,
      requestHash,
      errorType: "forbidden",
    });
  }

  await deps.deleteTask(taskId);
  const afterTask = await deps.getTask(taskId);
  const verified = !afterTask;
  const status = verified ? "completed" : "verification_failed";
  const audit = await writeAudit(
    deps,
    buildAuditRecord({
      actionId,
      userId,
      actionType,
      status,
      resourceId: taskId,
      idempotencyKey,
      requestHash,
      verified,
      errorType: verified ? "" : "delete_readback_exists",
      serverTimestamp: deps.serverTimestamp,
    })
  );
  const finalStatus = verified && !audit.ok ? "execution_succeeded_audit_failed" : status;

  await finalizeExecution(deps, executionId, {
    status: finalStatus,
    resourceId: taskId,
    verified,
    auditOk: audit.ok,
  });

  return {
    statusCode: verified && audit.ok ? 200 : 500,
    body: {
      ok: verified && audit.ok,
      status: finalStatus,
      actionId,
      resourceId: taskId,
      verified,
      idempotencyKey,
      requestHash,
      audit,
    },
  };
}

function verifyCalendarEvent(savedEvent, expectedEvent, userId) {
  return (
    Boolean(savedEvent) &&
    savedEvent.userId === userId &&
    normalizeActionText(savedEvent.title) === normalizeActionText(expectedEvent.title) &&
    String(savedEvent.startDate || "") === String(expectedEvent.startDate || "") &&
    String(savedEvent.endDate || "") === String(expectedEvent.endDate || "") &&
    String(savedEvent.startTime || "") === String(expectedEvent.startTime || "") &&
    String(savedEvent.endTime || "") === String(expectedEvent.endTime || "") &&
    String(savedEvent.status || "") === String(expectedEvent.status || "scheduled")
  );
}

async function executeCreateCalendarEvent({
  deps,
  executionId,
  actionId,
  userId,
  actionType,
  actionArguments,
  idempotencyKey,
  requestHash,
}) {
  const event = sanitizeCreateCalendarEvent(
    actionArguments.event || actionArguments,
    userId,
    deps.serverTimestamp
  );
  const validation = validateCalendarEvent(event);

  if (!validation.ok) {
    return failWithAudit({
      deps,
      executionId,
      statusCode: 400,
      status: "failed",
      error: "INVALID_DATETIME",
      actionId,
      userId,
      actionType,
      idempotencyKey,
      requestHash,
      errorType: "validation_failed",
      details: { errors: validation.errors },
    });
  }

  const duplicate = await deps.findCalendarEventByIdempotencyKey(userId, idempotencyKey);

  if (duplicate) {
    await finalizeExecution(deps, executionId, {
      status: "duplicate",
      resourceId: duplicate.id,
      verified: true,
    });
    await writeAudit(
      deps,
      buildAuditRecord({
        actionId,
        userId,
        actionType,
        status: "duplicate",
        resourceId: duplicate.id,
        idempotencyKey,
        requestHash,
        verified: true,
        serverTimestamp: deps.serverTimestamp,
      })
    );

    return {
      statusCode: 200,
      body: {
        ok: true,
        status: "duplicate",
        actionId,
        resourceId: duplicate.id,
        verified: true,
        savedEvent: duplicate,
        idempotencyKey,
        requestHash,
      },
    };
  }

  const existingEvents = await deps.queryCalendarEvents(userId, {
    startDate: event.startDate,
    endDate: event.endDate,
  });
  const conflict = checkCalendarConflict(event, existingEvents);

  if (conflict.hasConflict) {
    return failWithAudit({
      deps,
      executionId,
      statusCode: 409,
      status: "calendar_conflict",
      error: "CALENDAR_CONFLICT",
      actionId,
      userId,
      actionType,
      idempotencyKey,
      requestHash,
      errorType: "calendar_conflict",
      details: {
        conflicts: conflict.conflicts.map((item) => ({
          id: item.id,
          title: item.title,
          startDate: item.startDate,
          startTime: item.startTime,
          endTime: item.endTime,
        })),
      },
    });
  }

  const created = await deps.addCalendarEvent({
    ...event,
    aiIdempotencyKey: idempotencyKey,
    aiActionId: actionId,
    aiRequestHash: requestHash,
  });
  const savedEvent = await deps.getCalendarEvent(created.id);
  const verified = verifyCalendarEvent(savedEvent, event, userId);
  const status = verified ? "completed" : "verification_failed";
  const audit = await writeAudit(
    deps,
    buildAuditRecord({
      actionId,
      userId,
      actionType,
      status,
      resourceId: created.id,
      idempotencyKey,
      requestHash,
      verified,
      errorType: verified ? "" : "readback_mismatch",
      serverTimestamp: deps.serverTimestamp,
    })
  );
  const finalStatus = verified && !audit.ok ? "execution_succeeded_audit_failed" : status;

  await finalizeExecution(deps, executionId, {
    status: finalStatus,
    resourceId: created.id,
    verified,
    auditOk: audit.ok,
  });

  return {
    statusCode: verified && audit.ok ? 200 : 500,
    body: {
      ok: verified && audit.ok,
      status: finalStatus,
      actionId,
      resourceId: created.id,
      verified,
      savedEvent: savedEvent ? { id: created.id, ...savedEvent } : null,
      idempotencyKey,
      requestHash,
      audit,
    },
  };
}

async function executeUpdateCalendarEvent({
  deps,
  executionId,
  actionId,
  userId,
  actionType,
  actionArguments,
  idempotencyKey,
  requestHash,
}) {
  const eventId = String(actionArguments.eventId || "").trim();

  if (!eventId) {
    return failWithAudit({
      deps,
      executionId,
      statusCode: 400,
      status: "failed",
      error: "CALENDAR_EVENT_NOT_FOUND",
      actionId,
      userId,
      actionType,
      idempotencyKey,
      requestHash,
      errorType: "validation_failed",
    });
  }

  const beforeEvent = await deps.getCalendarEvent(eventId);
  if (!beforeEvent || beforeEvent.userId !== userId) {
    return failWithAudit({
      deps,
      executionId,
      statusCode: 403,
      status: "failed",
      error: "FORBIDDEN",
      actionId,
      userId,
      actionType,
      resourceId: eventId,
      idempotencyKey,
      requestHash,
      errorType: "forbidden",
    });
  }

  const updatedFields = sanitizeCalendarUpdateFields(actionArguments.updatedFields || {});
  const validationErrors = validateCalendarUpdateFields(beforeEvent, updatedFields);

  if (validationErrors.length > 0) {
    return failWithAudit({
      deps,
      executionId,
      statusCode: 400,
      status: "failed",
      error: "INVALID_DATETIME",
      actionId,
      userId,
      actionType,
      resourceId: eventId,
      idempotencyKey,
      requestHash,
      errorType: "validation_failed",
      details: { errors: validationErrors },
    });
  }

  const mergedEvent = {
    ...beforeEvent,
    ...updatedFields,
  };
  const existingEvents = await deps.queryCalendarEvents(userId, {
    startDate: mergedEvent.startDate,
    endDate: mergedEvent.endDate,
  });
  const conflict = checkCalendarConflict(mergedEvent, existingEvents, {
    excludeEventId: eventId,
  });

  if (conflict.hasConflict) {
    return failWithAudit({
      deps,
      executionId,
      statusCode: 409,
      status: "calendar_conflict",
      error: "CALENDAR_CONFLICT",
      actionId,
      userId,
      actionType,
      resourceId: eventId,
      idempotencyKey,
      requestHash,
      errorType: "calendar_conflict",
      details: { conflicts: conflict.conflicts },
    });
  }

  await deps.updateCalendarEvent(eventId, {
    ...updatedFields,
    aiLastMutationKey: idempotencyKey,
    aiActionId: actionId,
    aiRequestHash: requestHash,
    updatedAt: deps.serverTimestamp(),
  });

  const savedEvent = await deps.getCalendarEvent(eventId);
  const verified =
    Boolean(savedEvent) &&
    savedEvent.userId === userId &&
    verifyFields(savedEvent, updatedFields);
  const status = verified ? "completed" : "verification_failed";
  const audit = await writeAudit(
    deps,
    buildAuditRecord({
      actionId,
      userId,
      actionType,
      status,
      resourceId: eventId,
      idempotencyKey,
      requestHash,
      verified,
      errorType: verified ? "" : "readback_mismatch",
      serverTimestamp: deps.serverTimestamp,
    })
  );
  const finalStatus = verified && !audit.ok ? "execution_succeeded_audit_failed" : status;

  await finalizeExecution(deps, executionId, {
    status: finalStatus,
    resourceId: eventId,
    verified,
    auditOk: audit.ok,
  });

  return {
    statusCode: verified && audit.ok ? 200 : 500,
    body: {
      ok: verified && audit.ok,
      status: finalStatus,
      actionId,
      resourceId: eventId,
      verified,
      savedEvent: savedEvent ? { id: eventId, ...savedEvent } : null,
      idempotencyKey,
      requestHash,
      audit,
    },
  };
}

async function executeDeleteCalendarEvent({
  deps,
  executionId,
  actionId,
  userId,
  actionType,
  actionArguments,
  idempotencyKey,
  requestHash,
}) {
  const eventId = String(actionArguments.eventId || "").trim();

  if (!eventId) {
    return failWithAudit({
      deps,
      executionId,
      statusCode: 400,
      status: "failed",
      error: "CALENDAR_EVENT_NOT_FOUND",
      actionId,
      userId,
      actionType,
      idempotencyKey,
      requestHash,
      errorType: "validation_failed",
    });
  }

  const beforeEvent = await deps.getCalendarEvent(eventId);
  if (!beforeEvent || beforeEvent.userId !== userId) {
    return failWithAudit({
      deps,
      executionId,
      statusCode: 403,
      status: "failed",
      error: "FORBIDDEN",
      actionId,
      userId,
      actionType,
      resourceId: eventId,
      idempotencyKey,
      requestHash,
      errorType: "forbidden",
    });
  }

  await deps.deleteCalendarEvent(eventId);
  const afterEvent = await deps.getCalendarEvent(eventId);
  const verified = !afterEvent;
  const status = verified ? "completed" : "verification_failed";
  const audit = await writeAudit(
    deps,
    buildAuditRecord({
      actionId,
      userId,
      actionType,
      status,
      resourceId: eventId,
      idempotencyKey,
      requestHash,
      verified,
      errorType: verified ? "" : "delete_readback_exists",
      serverTimestamp: deps.serverTimestamp,
    })
  );
  const finalStatus = verified && !audit.ok ? "execution_succeeded_audit_failed" : status;

  await finalizeExecution(deps, executionId, {
    status: finalStatus,
    resourceId: eventId,
    verified,
    auditOk: audit.ok,
  });

  return {
    statusCode: verified && audit.ok ? 200 : 500,
    body: {
      ok: verified && audit.ok,
      status: finalStatus,
      actionId,
      resourceId: eventId,
      verified,
      idempotencyKey,
      requestHash,
      audit,
    },
  };
}
