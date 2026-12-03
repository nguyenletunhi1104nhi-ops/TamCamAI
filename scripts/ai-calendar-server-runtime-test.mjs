import assert from "node:assert/strict";

import { buildActionRequestHash, stableActionHash, stableStringify } from "../src/services/aiActionRuntimeCore.js";
import { createAiActionServerRuntime } from "../server/utils/aiActionServerRuntime.js";

const user = { uid: "user-1", email: "user@example.com" };
const otherUser = { uid: "user-2", email: "other@example.com" };

function createMemoryDeps() {
  const calendarEvents = new Map();
  const executions = new Map();
  const audits = [];
  let nextEventId = 1;

  return {
    calendarEvents,
    executions,
    audits,
    serverTimestamp: () => "SERVER_TIMESTAMP",
    claimExecution: async ({ executionId, record }) => {
      if (executions.has(executionId)) {
        return {
          claimed: false,
          record: executions.get(executionId),
        };
      }

      executions.set(executionId, { id: executionId, ...record });
      return {
        claimed: true,
        record,
      };
    },
    updateExecution: async (executionId, patch) => {
      executions.set(executionId, {
        ...(executions.get(executionId) || {}),
        ...patch,
      });
    },
    findTaskByIdempotencyKey: async () => null,
    addTask: async () => {
      throw new Error("unexpected-task-write");
    },
    getTask: async () => null,
    updateTask: async () => {},
    deleteTask: async () => {},
    findCalendarEventByIdempotencyKey: async (userId, idempotencyKey) => {
      for (const [id, event] of calendarEvents.entries()) {
        if (event.userId === userId && event.aiIdempotencyKey === idempotencyKey) {
          return { id, ...event };
        }
      }

      return null;
    },
    queryCalendarEvents: async (userId, { startDate = "", endDate = "" } = {}) => {
      return [...calendarEvents.entries()]
        .filter(([, event]) => event.userId === userId)
        .filter(([, event]) => !startDate || event.startDate >= startDate)
        .filter(([, event]) => !endDate || event.startDate <= endDate)
        .map(([id, event]) => ({ id, ...event }));
    },
    addCalendarEvent: async (payload) => {
      const id = `event-${nextEventId}`;
      nextEventId += 1;
      calendarEvents.set(id, { ...payload });
      return { id };
    },
    getCalendarEvent: async (eventId) => {
      const event = calendarEvents.get(eventId);
      return event ? { id: eventId, ...event } : null;
    },
    updateCalendarEvent: async (eventId, fields) => {
      calendarEvents.set(eventId, {
        ...(calendarEvents.get(eventId) || {}),
        ...fields,
      });
    },
    deleteCalendarEvent: async (eventId) => {
      calendarEvents.delete(eventId);
    },
    writeAudit: async (record) => {
      audits.push(record);
      return { id: `audit-${audits.length}` };
    },
  };
}

function buildBody({ userId = user.uid, actionType, args, idempotencyKey, confirmed = true }) {
  const actionId = `${actionType}:${stableActionHash(
    stableStringify({ userId, actionType, args, idempotencyKey })
  )}`;
  const requestHash = buildActionRequestHash({
    userId,
    actionId,
    actionType,
    arguments: args,
    idempotencyKey,
  });

  return {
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
  };
}

async function execute(deps, authUser, body) {
  return createAiActionServerRuntime(deps).execute({ authUser, body });
}

function buildEvent(overrides = {}) {
  return {
    title: "Hoc IELTS Reading",
    startDate: "2026-08-17",
    endDate: "2026-08-17",
    startTime: "20:00",
    endTime: "21:00",
    category: "Study",
    priority: "Trung binh",
    ...overrides,
  };
}

async function seedEvent(deps, owner = user.uid, overrides = {}) {
  const id = `seed-${deps.calendarEvents.size + 1}`;
  deps.calendarEvents.set(id, {
    userId: owner,
    status: "scheduled",
    source: "test",
    ...buildEvent(overrides),
  });
  return id;
}

async function testCreateWithoutConfirmationNoWrite() {
  const deps = createMemoryDeps();
  const result = await execute(
    deps,
    user,
    buildBody({
      actionType: "createCalendarEvent",
      args: { event: buildEvent() },
      idempotencyKey: "calendar:no-confirm",
      confirmed: false,
    })
  );

  assert.equal(result.statusCode, 409);
  assert.equal(result.body.status, "confirmation_required");
  assert.equal(deps.calendarEvents.size, 0);
}

async function testConfirmedCreateWritesAndVerifies() {
  const deps = createMemoryDeps();
  const result = await execute(
    deps,
    user,
    buildBody({
      actionType: "createCalendarEvent",
      args: { event: buildEvent() },
      idempotencyKey: "calendar:create",
    })
  );

  assert.equal(result.statusCode, 200);
  assert.equal(result.body.ok, true);
  assert.equal(result.body.status, "completed");
  assert.equal(result.body.verified, true);
  assert.equal(deps.calendarEvents.size, 1);
  assert.equal(deps.audits.at(-1).status, "completed");
}

async function testRetrySameKeyDoesNotDuplicate() {
  const deps = createMemoryDeps();
  const body = buildBody({
    actionType: "createCalendarEvent",
    args: { event: buildEvent() },
    idempotencyKey: "calendar:retry",
  });

  const first = await execute(deps, user, body);
  const second = await execute(deps, user, body);

  assert.equal(first.body.status, "completed");
  assert.equal(second.body.status, "duplicate");
  assert.equal(deps.calendarEvents.size, 1);
}

async function testConflictRejectsCreate() {
  const deps = createMemoryDeps();
  await seedEvent(deps, user.uid, {
    title: "Lam viec",
    startTime: "20:30",
    endTime: "21:30",
  });

  const result = await execute(
    deps,
    user,
    buildBody({
      actionType: "createCalendarEvent",
      args: { event: buildEvent() },
      idempotencyKey: "calendar:conflict",
    })
  );

  assert.equal(result.statusCode, 409);
  assert.equal(result.body.status, "calendar_conflict");
  assert.equal(result.body.error, "CALENDAR_CONFLICT");
  assert.equal(deps.calendarEvents.size, 1);
}

async function testTouchingBoundaryIsAllowed() {
  const deps = createMemoryDeps();
  await seedEvent(deps, user.uid, {
    title: "Lam viec",
    startTime: "19:00",
    endTime: "20:00",
  });

  const result = await execute(
    deps,
    user,
    buildBody({
      actionType: "createCalendarEvent",
      args: { event: buildEvent() },
      idempotencyKey: "calendar:touching",
    })
  );

  assert.equal(result.statusCode, 200);
  assert.equal(result.body.status, "completed");
  assert.equal(deps.calendarEvents.size, 2);
}

async function testInvalidDatetimeRejects() {
  const deps = createMemoryDeps();
  const result = await execute(
    deps,
    user,
    buildBody({
      actionType: "createCalendarEvent",
      args: { event: buildEvent({ startTime: "21:00", endTime: "20:00" }) },
      idempotencyKey: "calendar:bad-time",
    })
  );

  assert.equal(result.statusCode, 400);
  assert.equal(result.body.error, "INVALID_DATETIME");
  assert.equal(deps.calendarEvents.size, 0);
}

async function testUpdateWrongOwnerRejects() {
  const deps = createMemoryDeps();
  const eventId = await seedEvent(deps, otherUser.uid);
  const result = await execute(
    deps,
    user,
    buildBody({
      actionType: "updateCalendarEvent",
      args: { eventId, updatedFields: { title: "Ten moi" } },
      idempotencyKey: "calendar:update-wrong-owner",
    })
  );

  assert.equal(result.statusCode, 403);
  assert.equal(result.body.error, "FORBIDDEN");
}

async function testUpdateValidatesAndVerifies() {
  const deps = createMemoryDeps();
  const eventId = await seedEvent(deps);
  const result = await execute(
    deps,
    user,
    buildBody({
      actionType: "updateCalendarEvent",
      args: { eventId, updatedFields: { title: "Hoc IELTS Writing" } },
      idempotencyKey: "calendar:update-ok",
    })
  );

  assert.equal(result.statusCode, 200);
  assert.equal(result.body.status, "completed");
  assert.equal(result.body.savedEvent.title, "Hoc IELTS Writing");
}

async function testDeleteRequiresOwnershipAndConfirmation() {
  const deps = createMemoryDeps();
  const eventId = await seedEvent(deps);
  const noConfirm = await execute(
    deps,
    user,
    buildBody({
      actionType: "deleteCalendarEvent",
      args: { eventId },
      idempotencyKey: "calendar:delete-no-confirm",
      confirmed: false,
    })
  );

  assert.equal(noConfirm.statusCode, 409);
  assert.equal(deps.calendarEvents.has(eventId), true);

  const deleted = await execute(
    deps,
    user,
    buildBody({
      actionType: "deleteCalendarEvent",
      args: { eventId },
      idempotencyKey: "calendar:delete-ok",
    })
  );

  assert.equal(deleted.statusCode, 200);
  assert.equal(deleted.body.status, "completed");
  assert.equal(deps.calendarEvents.has(eventId), false);
}

await testCreateWithoutConfirmationNoWrite();
await testConfirmedCreateWritesAndVerifies();
await testRetrySameKeyDoesNotDuplicate();
await testConflictRejectsCreate();
await testTouchingBoundaryIsAllowed();
await testInvalidDatetimeRejects();
await testUpdateWrongOwnerRejects();
await testUpdateValidatesAndVerifies();
await testDeleteRequiresOwnershipAndConfirmation();

console.log("PASS AI calendar server runtime tests");
