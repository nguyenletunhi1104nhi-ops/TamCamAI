import {
  buildActionRequestHash,
  buildCalendarEventIdempotencyKey,
  buildTaskIdempotencyKey,
  stableActionHash,
  stableStringify,
  validateTaskForExecution,
} from "../../src/services/aiActionRuntimeCore.js";
import {
  checkCalendarConflict,
  normalizeCalendarEventDraft,
  validateCalendarEvent,
} from "../../src/utils/internalCalendarUtils.js";
import { createHash } from "node:crypto";
import { validateActionArguments, pickActionFields, TASK_ACTION_FIELDS, EVENT_ACTION_FIELDS } from "../../src/services/aiActionSchema.js";
import { isTaskCompleted } from "../../src/utils/taskState.js";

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
  "endDate", "timezone", "allDay", "durationMinutes",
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
    ...pickActionFields(rawTask, TASK_ACTION_FIELDS),
    title: String(rawTask?.title || "").trim(),
    description: String(rawTask?.description || "").trim(),
    category: rawTask?.category || "General",
    type: rawTask?.type || "Task",
    domain: rawTask?.domain || "General",
    difficulty: rawTask?.difficulty || "Trung bình",
    necessity: rawTask?.necessity || "Trung bình",
    priority: rawTask?.priority || "Trung bình",
    startDate: rawTask?.startDate || "",
    deadline: rawTask?.deadline || "",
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
    source: "TamCam AI",
    userId,
    userEmail: "",
    createdAtLocal: nowIso,
    updatedAtLocal: nowIso,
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
    source: "TamCam AI",
    createdAtLocal: nowIso,
    updatedAtLocal: nowIso,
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
    return stableStringify(savedTask?.[key] ?? "") === stableStringify(value ?? "");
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
  } catch {
    return {
      ok: false,
      error: "audit-failed",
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

    if (typeof body?.actionType !== "string") return errorResult(400, "unsupported_action", "UNSUPPORTED_ACTION");
    const actionType = normalizeServerActionType(body?.actionType);
    if (!actionType) {
      return errorResult(400, "unsupported_action", "UNSUPPORTED_ACTION");
    }
    if (["actionId", "idempotencyKey"].some(key => body?.[key] != null && typeof body[key] !== "string")) return errorResult(400, "failed", "INVALID_ACTION_IDENTIFIER");

    const actionArguments = body?.arguments || {};
    const schema = validateActionArguments(actionType, actionArguments);
    if (!schema.ok) {
      await writeAudit(deps, buildAuditRecord({ actionId: String(body?.actionId || "").slice(0, 512), userId, actionType,
        status: "failed", idempotencyKey: String(body?.idempotencyKey || "").slice(0, 512), requestHash: "", errorType: "validation_failed", serverTimestamp: deps.serverTimestamp }));
      return errorResult(400, "failed", actionType.includes("Calendar") && schema.errors.some(error => /DATE|TIME|DURATION|Ngày|ngày|Giờ|giờ|kết thúc|Sự kiện/.test(error)) ? "INVALID_DATETIME" : "VALIDATION_FAILED", { actionId: String(body?.actionId || ""), validationErrors: schema.errors, errors: schema.errors });
    }
    const linkedTaskId = actionArguments.event?.taskId || actionArguments.updatedFields?.taskId;
    if (actionType.includes("Calendar") && linkedTaskId) {
      const linkedTask = await deps.getTask(linkedTaskId);
      if (!linkedTask || linkedTask.userId !== userId) return errorResult(403, "forbidden", "FORBIDDEN_LINKED_TASK");
    }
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
    if (actionId.length > 512 || idempotencyKey.length > 512) return errorResult(400, "failed", "INVALID_ACTION_IDENTIFIER");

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

    const legacyExecutionId = `${userId}_${stableActionHash(idempotencyKey)}`;
    const executionId = `v2_${createHash("sha256").update(`${userId}:${idempotencyKey}`).digest("hex")}`;
    const requestFingerprint = createHash("sha256").update(stableStringify({ actionType, arguments: actionArguments })).digest("hex");
    const claimed = await deps.claimExecution({
      executionId,
      legacyExecutionId,
      record: {
        requestFingerprint,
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
      if (existing.userId !== userId || existing.actionType !== actionType ||
          (existing.requestFingerprint ? existing.requestFingerprint !== requestFingerprint : existing.requestHash !== requestHash)) {
        return errorResult(409, "idempotency_conflict", "IDEMPOTENCY_PAYLOAD_MISMATCH", { actionId, verified: false });
      }

      const receipt = existing.mutationReceipt;
      const recoverable = receipt && receipt.actionType === actionType && receipt.requestFingerprint === requestFingerprint &&
        receipt.resourceId === existing.resourceId && typeof deps.confirmReconciledExecution === "function";
      if (["completed", "duplicate", "execution_succeeded_audit_failed"].includes(existing.status) || recoverable) {
        const calendar = actionType.includes("Calendar"), deleting = actionType.startsWith("delete");
        const saved = calendar ? await deps.getCalendarEvent(existing.resourceId) : await deps.getTask(existing.resourceId);
        const expected = actionType.startsWith("update") ? actionArguments.updatedFields : actionArguments[calendar ? "event" : "task"] || actionArguments;
        const normalizedCreate = calendar ? normalizeCalendarEventDraft(expected, userId) : sanitizeCreateTask(expected, userId, deps.serverTimestamp);
        if (!calendar) normalizedCreate.completed = isTaskCompleted(expected);
        const checkedFields = actionType.startsWith("update") ? expected : pickActionFields(normalizedCreate, Object.keys(schema.payload || {}));
        const verified = deleting ? !saved : saved?.userId === userId && verifyFields(saved, checkedFields);
        if (!verified) return errorResult(409, "verification_failed", "REPLAY_RESULT_CHANGED", { actionId, verified: false });
        const reconciled = Boolean(recoverable && !["completed", "duplicate"].includes(existing.status));
        if (reconciled) {
          try {
            await deps.confirmReconciledExecution({ executionId, userId, requestFingerprint, resourceId: existing.resourceId, calendar,
              verifyResource: current => deleting ? !current : current?.userId === userId && verifyFields(current, checkedFields),
              audit: buildAuditRecord({ actionId, userId, actionType, status: "completed", resourceId: existing.resourceId,
                idempotencyKey, requestHash, verified: true, details: { reconciled: true }, serverTimestamp: deps.serverTimestamp }) });
          } catch (error) {
            if (error.message === "REPLAY_RESULT_CHANGED") return errorResult(409, "verification_failed", "REPLAY_RESULT_CHANGED", { actionId, verified: false });
            return errorResult(503, "unknown_execution_state", "RECONCILIATION_UNAVAILABLE", { actionId, resourceId: existing.resourceId, verified: true });
          }
        }
        return {
          statusCode: 200,
          body: {
            ok: true,
            status: "duplicate",
            actionId,
            resourceId: existing.resourceId || "",
            verified: true,
            ...(reconciled ? { reconciled: true } : {}),
            ...(saved ? { [calendar ? "savedEvent" : "savedTask"]: { ...saved, id: existing.resourceId } } : {}),
            idempotencyKey,
            requestHash,
          },
        };
      }

      return {
        statusCode: 409,
        body: {
          ok: false,
          status: existing.status === "failed" && !["validation_failed", "forbidden", "calendar_conflict"].includes(existing.errorType) ? "unknown_execution_state" : existing.status || "executing",
          error: "ACTION_ALREADY_IN_PROGRESS",
          actionId,
          idempotencyKey,
          requestHash,
        },
      };
    }

    const executionDeps = deps.forExecution ? deps.forExecution({ executionId, userId, actionType, requestFingerprint, attemptId: claimed.record.attemptId }) : deps;
    try {
      if (actionType === "createTask") {
        return await executeCreateTask({
          deps: executionDeps,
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
          deps: executionDeps,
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
          deps: executionDeps,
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
          deps: executionDeps,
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
          deps: executionDeps,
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
        deps: executionDeps,
        executionId,
        actionId,
        userId,
        actionType,
        actionArguments,
        idempotencyKey,
        requestHash,
      });
    } catch {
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
          error: "action-execution-failed",
          serverTimestamp: deps.serverTimestamp,
        })
      );
      await finalizeExecution(executionDeps, executionId, {
        status: "failed",
        error: "action-execution-failed",
        auditOk: audit.ok,
      });

      return {
        statusCode: 500,
        body: {
          ok: false,
          status: "failed",
          error: "EXECUTION_FAILED",
          message: "Action execution failed.",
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
    verifyFields(savedTask, { ...pickActionFields(task, TASK_ACTION_FIELDS), completed: isTaskCompleted(task) });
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
      savedTask: savedTask?.userId === userId ? { ...savedTask, id: created.id } : null,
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
  const mergedSchedule = { ...beforeTask, ...updatedFields };
  const scheduleChanged = ["startDate", "endDate", "deadline", "startTime", "endTime", "allDay"].some(key => Object.hasOwn(updatedFields, key));
  if (scheduleChanged && mergedSchedule.startDate && mergedSchedule.deadline && mergedSchedule.deadline < mergedSchedule.startDate) validationErrors.push("Hạn hoàn thành phải từ ngày bắt đầu trở đi.");
  if (scheduleChanged && !mergedSchedule.allDay && mergedSchedule.startTime && mergedSchedule.endTime && (!mergedSchedule.endDate || mergedSchedule.endDate === mergedSchedule.startDate) && mergedSchedule.endTime <= mergedSchedule.startTime) validationErrors.push("Giờ kết thúc phải sau giờ bắt đầu.");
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
  }, userId);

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
      savedTask: savedTask?.userId === userId ? { ...savedTask, id: taskId } : null,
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

  await deps.deleteTask(taskId, userId);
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
    verifyFields(savedEvent, pickActionFields(expectedEvent, EVENT_ACTION_FIELDS))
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
      savedEvent: savedEvent?.userId === userId ? { ...savedEvent, id: created.id } : null,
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
  }, userId);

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
      savedEvent: savedEvent?.userId === userId ? { ...savedEvent, id: eventId } : null,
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

  await deps.deleteCalendarEvent(eventId, userId);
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
