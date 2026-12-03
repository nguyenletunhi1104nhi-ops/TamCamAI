export const ACTION_AUDIT_COLLECTION = "aiActionLogs";

const WRITE_ACTIONS = new Set([
  "CREATE_TASK",
  "UPDATE_TASK",
  "UPDATE_TASK_SCHEDULE",
  "COMPLETE_TASK",
  "REOPEN_TASK",
  "GENERATE_CHECKLIST",
  "CREATE_CALENDAR_EVENT",
  "UPDATE_CALENDAR_EVENT",
]);

const DELETE_ACTIONS = new Set(["DELETE_TASK", "DELETE_CALENDAR_EVENT"]);

export function normalizeActionText(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/đ/g, "d")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function stableActionHash(value) {
  const text = typeof value === "string" ? value : JSON.stringify(value || {});
  let hash = 0;

  for (let index = 0; index < text.length; index += 1) {
    hash = (hash << 5) - hash + text.charCodeAt(index);
    hash |= 0;
  }

  return Math.abs(hash).toString(36);
}

export function stableStringify(value) {
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(",")}]`;
  }

  if (value && typeof value === "object") {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
      .join(",")}}`;
  }

  return JSON.stringify(value);
}

export function buildActionRequestHash({
  userId = "",
  actionId = "",
  actionType = "",
  arguments: actionArguments = {},
  idempotencyKey = "",
} = {}) {
  return stableActionHash(
    stableStringify({
      userId,
      actionId,
      actionType,
      arguments: actionArguments,
      idempotencyKey,
    })
  );
}

export function isMutationAction(actionType) {
  return WRITE_ACTIONS.has(actionType) || DELETE_ACTIONS.has(actionType);
}

export function evaluateConfirmationGate({
  actionType,
  confirmed = false,
  mutationCount = 1,
  requestedBy = "ai",
} = {}) {
  if (!isMutationAction(actionType)) {
    return {
      allowed: true,
      required: false,
      reason: "read-action",
    };
  }

  const requester = normalizeActionText(requestedBy);
  const isTrustedDirectUserCommand =
    requester.includes("chat-local-action") ||
    requester.includes("explicit-user-command");
  const requiresConfirmation =
    mutationCount > 1 ||
    DELETE_ACTIONS.has(actionType) ||
    !isTrustedDirectUserCommand;

  if (requiresConfirmation && !confirmed) {
    return {
      allowed: false,
      required: true,
      reason: "confirmation-required",
    };
  }

  return {
    allowed: true,
    required: requiresConfirmation,
    reason: requiresConfirmation ? "confirmed" : "policy-allowed-single-write",
  };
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

function toChecklistItems(task, nowMs) {
  if (Array.isArray(task?.checklist)) {
    return task.checklist
      .map((item, index) => ({
        id: item?.id || `step-${nowMs}-${index}`,
        title: String(item?.title || item || "").trim(),
        completed: Boolean(item?.completed),
      }))
      .filter((item) => item.title);
  }

  if (Array.isArray(task?.suggestedSteps)) {
    return task.suggestedSteps
      .map((step, index) => ({
        id: `step-${nowMs}-${index}`,
        title: String(step || "").trim(),
        completed: false,
      }))
      .filter((item) => item.title);
  }

  return [];
}

function buildTaskIdentity(userId, task) {
  return [
    userId,
    normalizeActionText(task?.title),
    task?.startDate || task?.deadline || "",
    task?.startTime || "",
    task?.recurrence || task?.repeat || "",
  ].join("|");
}

export function buildTaskIdempotencyKey(userId, task, actionType = "CREATE_TASK") {
  return `${actionType.toLowerCase()}:${stableActionHash(buildTaskIdentity(userId, task))}`;
}

function buildCalendarEventIdentity(userId, event) {
  return [
    userId,
    normalizeActionText(event?.title),
    event?.startDate || "",
    event?.startTime || "",
    event?.endDate || event?.startDate || "",
    event?.endTime || "",
  ].join("|");
}

export function buildCalendarEventIdempotencyKey(
  userId,
  event,
  actionType = "CREATE_CALENDAR_EVENT"
) {
  return `${actionType.toLowerCase()}:${stableActionHash(
    buildCalendarEventIdentity(userId, event)
  )}`;
}

export function validateTaskForExecution(task) {
  const errors = [];
  const title = String(task?.title || "").trim();

  if (!title) {
    errors.push("Missing task title.");
  }

  if (title.length > 90) {
    errors.push("Task title is too long. Shorten it before creating.");
  }

  if (!isValidIsoDate(task?.startDate) || !isValidIsoDate(task?.deadline)) {
    errors.push("Invalid date. Expected YYYY-MM-DD.");
  }

  if (!isValidTime(task?.startTime) || !isValidTime(task?.endTime)) {
    errors.push("Invalid time. Expected HH:mm.");
  }

  return {
    ok: errors.length === 0,
    errors,
  };
}

function verifyChangedFields(savedTask, changedFields) {
  return Object.entries(changedFields || {}).every(([key, value]) => {
    if (value === undefined) return true;
    return String(savedTask?.[key] ?? "") === String(value ?? "");
  });
}

function makeActionId({ actionType, userId, idempotencyKey, resourceId = "" }) {
  return `${normalizeActionText(actionType)}:${stableActionHash(
    [userId, idempotencyKey, resourceId].join("|")
  )}`;
}

function buildAuditRecord({
  actionId,
  userId,
  actionType,
  status,
  resourceId = "",
  idempotencyKey = "",
  verified = false,
  source = "TamCam AI",
  errorType = "",
  error = "",
  details = {},
  timestamp,
}) {
  return {
    actionId,
    userId,
    actionType,
    status,
    resourceId,
    idempotencyKey,
    verified,
    source,
    errorType,
    error,
    details,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

async function safeAudit(deps, record) {
  try {
    const result = await deps.writeAudit(record);
    return { ok: true, id: result?.id || "" };
  } catch (error) {
    return {
      ok: false,
      error: error?.message || "audit-failed",
    };
  }
}

function requireUser(user, actionLabel) {
  const userId = user?.uid;

  if (!userId) {
    throw new Error(`Authentication required before ${actionLabel}.`);
  }

  return userId;
}

function normalizeTask({ task, user, actionSource, requestedBy, nowMs, timestamp }) {
  return {
    ...task,
    title: String(task?.title || "").trim(),
    description: String(task?.description || "").trim(),
    startDate: task?.startDate || task?.deadline || "",
    deadline: task?.deadline || task?.startDate || "",
    startTime: task?.startTime || "",
    endTime: task?.endTime || "",
    category: task?.category || "General",
    type: task?.type || "Task",
    priority: task?.priority || "Trung bình",
    assignee: task?.assignee || "Tôi",
    status: task?.status || "To do",
    completed: false,
    checklist: toChecklistItems(task, nowMs),
    source: actionSource,
    userId: user.uid,
    userEmail: user?.email || "",
    requestedBy,
    createdAtLocal: timestamp,
    updatedAtLocal: timestamp,
  };
}

export function createAiActionRuntime(deps) {
  const getNow = deps.now || (() => new Date());
  const getTimestamp = () => {
    const now = getNow();
    return typeof now === "string" ? now : now.toISOString();
  };
  const getNowMs = () => {
    const now = getNow();
    return now instanceof Date ? now.getTime() : Date.parse(now) || Date.now();
  };

  async function createTask({
    user,
    task,
    actionSource = "TamCam AI",
    requestedBy = "ai",
    confirmed = false,
    mutationCount = 1,
  }) {
    const userId = requireUser(user, "creating an AI task");
    const timestamp = getTimestamp();
    const normalizedTask = normalizeTask({
      task,
      user,
      actionSource,
      requestedBy,
      nowMs: getNowMs(),
      timestamp,
    });
    const actionType = "CREATE_TASK";
    const idempotencyKey = buildTaskIdempotencyKey(userId, normalizedTask, actionType);
    const actionId = makeActionId({ actionType, userId, idempotencyKey });
    const gate = evaluateConfirmationGate({
      actionType,
      confirmed,
      mutationCount,
      requestedBy,
    });

    if (!gate.allowed) {
      const audit = await safeAudit(
        deps,
        buildAuditRecord({
          actionId,
          userId,
          actionType,
          status: "pending_confirmation",
          idempotencyKey,
          source: actionSource,
          errorType: gate.reason,
          details: { confirmationRequired: gate.required },
          timestamp,
        })
      );

      if (!audit.ok) {
        return {
          status: "pending_confirmation_audit_failed",
          ok: false,
          verified: false,
          requiresConfirmation: true,
          audit,
          idempotencyKey,
        };
      }

      return {
        status: "confirmation_required",
        ok: false,
        verified: false,
        requiresConfirmation: true,
        audit,
        idempotencyKey,
      };
    }

    const validation = validateTaskForExecution(normalizedTask);

    if (!validation.ok) {
      const audit = await safeAudit(
        deps,
        buildAuditRecord({
          actionId,
          userId,
          actionType,
          status: "failed",
          idempotencyKey,
          source: actionSource,
          errorType: "validation_failed",
          details: { errors: validation.errors, title: normalizedTask.title },
          timestamp,
        })
      );

      return {
        status: "validation_failed",
        ok: false,
        verified: false,
        errors: validation.errors,
        audit,
        idempotencyKey,
      };
    }

    const existingTasks = await deps.queryTasks(userId);
    const duplicateTask = existingTasks.find((existingTask) => {
      if (existingTask.aiIdempotencyKey === idempotencyKey) return true;
      return buildTaskIdentity(userId, existingTask) === buildTaskIdentity(userId, normalizedTask);
    });

    if (duplicateTask) {
      const audit = await safeAudit(
        deps,
        buildAuditRecord({
          actionId,
          userId,
          actionType,
          status: "duplicate",
          resourceId: duplicateTask.id,
          idempotencyKey,
          verified: true,
          source: actionSource,
          details: { title: duplicateTask.title },
          timestamp,
        })
      );

      return {
        status: "duplicate",
        ok: true,
        verified: true,
        audit,
        savedTask: duplicateTask,
        duplicateTask,
        idempotencyKey,
      };
    }

    try {
      const created = await deps.addTask({
        ...normalizedTask,
        aiIdempotencyKey: idempotencyKey,
        aiActionStatus: "pending_verification",
        createdAt: deps.serverTimestamp(),
        updatedAt: deps.serverTimestamp(),
      });
      const resourceId = created.id;
      const savedTask = await deps.getTask(resourceId);
      const verified =
        Boolean(savedTask) &&
        savedTask.userId === userId &&
        normalizeActionText(savedTask.title) === normalizeActionText(normalizedTask.title) &&
        String(savedTask.deadline || "") === String(normalizedTask.deadline || "") &&
        String(savedTask.status || "") === String(normalizedTask.status || "To do");

      if (!verified) {
        const audit = await safeAudit(
          deps,
          buildAuditRecord({
            actionId,
            userId,
            actionType,
            status: "verification_failed",
            resourceId,
            idempotencyKey,
            verified: false,
            source: actionSource,
            errorType: "readback_mismatch",
            details: { title: normalizedTask.title },
            timestamp,
          })
        );

        return {
          status: "verification_failed",
          ok: false,
          verified: false,
          audit,
          savedTask: savedTask ? { id: resourceId, ...savedTask } : null,
          idempotencyKey,
        };
      }

      const audit = await safeAudit(
        deps,
        buildAuditRecord({
          actionId,
          userId,
          actionType,
          status: "completed",
          resourceId,
          idempotencyKey,
          verified: true,
          source: actionSource,
          details: { title: normalizedTask.title },
          timestamp,
        })
      );

      if (!audit.ok) {
        return {
          status: "execution_succeeded_audit_failed",
          ok: false,
          verified: true,
          audit,
          savedTask: { id: resourceId, ...savedTask },
          idempotencyKey,
        };
      }

      return {
        status: "created",
        ok: true,
        verified: true,
        audit,
        savedTask: { id: resourceId, ...savedTask },
        idempotencyKey,
      };
    } catch (error) {
      const audit = await safeAudit(
        deps,
        buildAuditRecord({
          actionId,
          userId,
          actionType,
          status: "failed",
          idempotencyKey,
          verified: false,
          source: actionSource,
          errorType: "execution_failed",
          error: error?.message || "create-task-failed",
          timestamp,
        })
      );

      return {
        status: "execution_failed",
        ok: false,
        verified: false,
        audit,
        error: error?.message || "Could not create task.",
        idempotencyKey,
      };
    }
  }

  async function updateTask({
    user,
    taskId,
    updatedFields,
    actionType = "UPDATE_TASK",
    actionSource = "TamCam AI",
    requestedBy = "ai",
    confirmed = false,
    mutationCount = 1,
  }) {
    const userId = requireUser(user, "updating an AI task");
    const timestamp = getTimestamp();
    const idempotencyKey = `${normalizeActionText(actionType)}:${stableActionHash(
      JSON.stringify({ userId, taskId, updatedFields: updatedFields || {} })
    )}`;
    const actionId = makeActionId({ actionType, userId, idempotencyKey, resourceId: taskId });
    const gate = evaluateConfirmationGate({
      actionType,
      confirmed,
      mutationCount,
      requestedBy,
    });

    if (!taskId) {
      return {
        status: "validation_failed",
        ok: false,
        verified: false,
        errors: ["Missing taskId."],
      };
    }

    if (!gate.allowed) {
      const audit = await safeAudit(
        deps,
        buildAuditRecord({
          actionId,
          userId,
          actionType,
          status: "pending_confirmation",
          resourceId: taskId,
          idempotencyKey,
          source: actionSource,
          errorType: gate.reason,
          timestamp,
        })
      );

      if (!audit.ok) {
        return {
          status: "pending_confirmation_audit_failed",
          ok: false,
          verified: false,
          requiresConfirmation: true,
          audit,
          idempotencyKey,
        };
      }

      return {
        status: "confirmation_required",
        ok: false,
        verified: false,
        requiresConfirmation: true,
        audit,
        idempotencyKey,
      };
    }

    try {
      const beforeTask = await deps.getTask(taskId);

      if (!beforeTask) {
        throw new Error("Task not found.");
      }

      if (beforeTask.userId !== userId) {
        throw new Error("Unauthorized task update.");
      }

      const existingKey = beforeTask.aiLastMutationKey;
      if (existingKey === idempotencyKey) {
        const audit = await safeAudit(
          deps,
          buildAuditRecord({
            actionId,
            userId,
            actionType,
            status: "duplicate",
            resourceId: taskId,
            idempotencyKey,
            verified: true,
            source: actionSource,
            timestamp,
          })
        );

        return {
          status: "duplicate",
          ok: true,
          verified: true,
          audit,
          savedTask: { id: taskId, ...beforeTask },
          idempotencyKey,
        };
      }

      await deps.updateTask(taskId, {
        ...updatedFields,
        aiLastMutationKey: idempotencyKey,
        updatedAt: deps.serverTimestamp(),
      });

      const savedTask = await deps.getTask(taskId);
      const verified =
        Boolean(savedTask) &&
        savedTask.userId === userId &&
        verifyChangedFields(savedTask, updatedFields);
      const audit = await safeAudit(
        deps,
        buildAuditRecord({
          actionId,
          userId,
          actionType,
          status: verified ? "completed" : "verification_failed",
          resourceId: taskId,
          idempotencyKey,
          verified,
          source: actionSource,
          errorType: verified ? "" : "readback_mismatch",
          details: { updatedFields: Object.keys(updatedFields || {}) },
          timestamp,
        })
      );

      if (verified && !audit.ok) {
        return {
          status: "execution_succeeded_audit_failed",
          ok: false,
          verified: true,
          audit,
          savedTask: savedTask ? { id: taskId, ...savedTask } : null,
          idempotencyKey,
        };
      }

      return {
        status: verified ? "updated" : "verification_failed",
        ok: verified,
        verified,
        audit,
        savedTask: savedTask ? { id: taskId, ...savedTask } : null,
        idempotencyKey,
      };
    } catch (error) {
      const audit = await safeAudit(
        deps,
        buildAuditRecord({
          actionId,
          userId,
          actionType,
          status: "failed",
          resourceId: taskId,
          idempotencyKey,
          verified: false,
          source: actionSource,
          errorType: "execution_failed",
          error: error?.message || "update-task-failed",
          timestamp,
        })
      );

      return {
        status: "execution_failed",
        ok: false,
        verified: false,
        audit,
        error: error?.message || "Could not update task.",
        idempotencyKey,
      };
    }
  }

  async function deleteTask({
    user,
    taskId,
    actionSource = "TamCam AI",
    requestedBy = "ai",
    confirmed = false,
    mutationCount = 1,
  }) {
    const userId = requireUser(user, "deleting an AI task");
    const timestamp = getTimestamp();
    const actionType = "DELETE_TASK";
    const idempotencyKey = `${normalizeActionText(actionType)}:${stableActionHash(
      JSON.stringify({ userId, taskId })
    )}`;
    const actionId = makeActionId({ actionType, userId, idempotencyKey, resourceId: taskId });
    const gate = evaluateConfirmationGate({
      actionType,
      confirmed,
      mutationCount,
      requestedBy,
    });

    if (!gate.allowed) {
      const audit = await safeAudit(
        deps,
        buildAuditRecord({
          actionId,
          userId,
          actionType,
          status: "pending_confirmation",
          resourceId: taskId,
          idempotencyKey,
          source: actionSource,
          errorType: gate.reason,
          timestamp,
        })
      );

      if (!audit.ok) {
        return {
          status: "pending_confirmation_audit_failed",
          ok: false,
          verified: false,
          requiresConfirmation: true,
          audit,
          idempotencyKey,
        };
      }

      return {
        status: "confirmation_required",
        ok: false,
        verified: false,
        requiresConfirmation: true,
        audit,
        idempotencyKey,
      };
    }

    try {
      const beforeTask = await deps.getTask(taskId);

      if (!beforeTask) {
        const audit = await safeAudit(
          deps,
          buildAuditRecord({
            actionId,
            userId,
            actionType,
            status: "duplicate",
            resourceId: taskId,
            idempotencyKey,
            verified: true,
            source: actionSource,
            details: { alreadyDeleted: true },
            timestamp,
          })
        );

        return {
          status: "duplicate",
          ok: true,
          verified: true,
          audit,
          taskId,
          idempotencyKey,
        };
      }

      if (beforeTask.userId !== userId) {
        throw new Error("Unauthorized task delete.");
      }

      await deps.deleteTask(taskId);
      const afterTask = await deps.getTask(taskId);
      const verified = !afterTask;
      const audit = await safeAudit(
        deps,
        buildAuditRecord({
          actionId,
          userId,
          actionType,
          status: verified ? "completed" : "verification_failed",
          resourceId: taskId,
          idempotencyKey,
          verified,
          source: actionSource,
          errorType: verified ? "" : "delete_readback_exists",
          timestamp,
        })
      );

      if (verified && !audit.ok) {
        return {
          status: "execution_succeeded_audit_failed",
          ok: false,
          verified: true,
          audit,
          taskId,
          idempotencyKey,
        };
      }

      return {
        status: verified ? "deleted" : "verification_failed",
        ok: verified,
        verified,
        audit,
        taskId,
        idempotencyKey,
      };
    } catch (error) {
      const audit = await safeAudit(
        deps,
        buildAuditRecord({
          actionId,
          userId,
          actionType,
          status: "failed",
          resourceId: taskId,
          idempotencyKey,
          verified: false,
          source: actionSource,
          errorType: "execution_failed",
          error: error?.message || "delete-task-failed",
          timestamp,
        })
      );

      return {
        status: "execution_failed",
        ok: false,
        verified: false,
        audit,
        error: error?.message || "Could not delete task.",
        idempotencyKey,
      };
    }
  }

  return {
    createTask,
    updateTask,
    deleteTask,
  };
}
