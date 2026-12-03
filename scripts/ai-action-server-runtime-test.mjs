import assert from "node:assert/strict";

import { buildActionRequestHash, stableActionHash, stableStringify } from "../src/services/aiActionRuntimeCore.js";
import { createAiActionServerRuntime } from "../server/utils/aiActionServerRuntime.js";

const user = { uid: "user-1", email: "user@example.com" };
const otherUser = { uid: "user-2", email: "other@example.com" };

function createMemoryDeps(options = {}) {
  const tasks = new Map();
  const executions = new Map();
  const audits = [];
  let nextTaskId = 1;

  return {
    tasks,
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
    findTaskByIdempotencyKey: async (userId, idempotencyKey) => {
      for (const [id, task] of tasks.entries()) {
        if (task.userId === userId && task.aiIdempotencyKey === idempotencyKey) {
          return { id, ...task };
        }
      }

      return null;
    },
    addTask: async (payload) => {
      const id = `task-${nextTaskId}`;
      nextTaskId += 1;
      tasks.set(id, { ...payload });
      return { id };
    },
    getTask: async (taskId) => {
      if (options.forceVerificationMismatch && tasks.has(taskId)) {
        return { ...tasks.get(taskId), title: "Wrong title" };
      }

      return tasks.get(taskId) || null;
    },
    updateTask: async (taskId, fields) => {
      tasks.set(taskId, {
        ...(tasks.get(taskId) || {}),
        ...fields,
      });
    },
    deleteTask: async (taskId) => {
      tasks.delete(taskId);
    },
    writeAudit: async (record) => {
      if (options.auditFails) {
        throw new Error("audit-failed");
      }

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

async function seedTask(deps, owner = user.uid) {
  const id = "seed-task";
  deps.tasks.set(id, {
    userId: owner,
    title: "Chấm công",
    deadline: "2026-08-16",
    startTime: "08:00",
    status: "To do",
  });
  return id;
}

async function testMissingAuthRejects() {
  const deps = createMemoryDeps();
  const result = await execute(
    deps,
    null,
    buildBody({
      actionType: "createTask",
      args: { task: { title: "Chấm công" } },
      idempotencyKey: "create:auth",
    })
  );

  assert.equal(result.statusCode, 401);
  assert.equal(result.body.ok, false);
  assert.equal(deps.tasks.size, 0);
}

async function testUnsupportedActionRejects() {
  const deps = createMemoryDeps();
  const result = await execute(deps, user, {
    actionType: "runAnything",
    arguments: {},
  });

  assert.equal(result.statusCode, 400);
  assert.equal(result.body.error, "UNSUPPORTED_ACTION");
}

async function testCreateWithoutConfirmationNoWrite() {
  const deps = createMemoryDeps();
  const result = await execute(
    deps,
    user,
    buildBody({
      actionType: "createTask",
      args: { task: { title: "Chấm công", deadline: "2026-08-16" } },
      idempotencyKey: "create:no-confirm",
      confirmed: false,
    })
  );

  assert.equal(result.statusCode, 409);
  assert.equal(result.body.status, "confirmation_required");
  assert.equal(deps.tasks.size, 0);
  assert.equal(deps.audits.at(-1).status, "pending_confirmation");
}

async function testConfirmedCreateWritesAndVerifies() {
  const deps = createMemoryDeps();
  const result = await execute(
    deps,
    user,
    buildBody({
      actionType: "createTask",
      args: { task: { title: "Chấm công", deadline: "2026-08-16", startTime: "08:00" } },
      idempotencyKey: "create:ok",
    })
  );

  assert.equal(result.statusCode, 200);
  assert.equal(result.body.ok, true);
  assert.equal(result.body.status, "completed");
  assert.equal(result.body.verified, true);
  assert.equal(deps.tasks.size, 1);
  assert.equal(deps.audits.at(-1).status, "completed");
}

async function testRetrySameKeyNoDuplicateResource() {
  const deps = createMemoryDeps();
  const body = buildBody({
    actionType: "createTask",
    args: { task: { title: "Chấm công", deadline: "2026-08-16" } },
    idempotencyKey: "create:retry",
  });
  const first = await execute(deps, user, body);
  const second = await execute(deps, user, body);

  assert.equal(first.body.ok, true);
  assert.equal(second.body.status, "duplicate");
  assert.equal(deps.tasks.size, 1);
}

async function testWrongSchemaRejectsAndAudits() {
  const deps = createMemoryDeps();
  const result = await execute(
    deps,
    user,
    buildBody({
      actionType: "createTask",
      args: { task: { title: "" } },
      idempotencyKey: "create:bad",
    })
  );

  assert.equal(result.statusCode, 400);
  assert.equal(result.body.status, "failed");
  assert.equal(deps.tasks.size, 0);
  assert.equal(deps.audits.at(-1).status, "failed");
}

async function testUpdateWrongOwnerRejects() {
  const deps = createMemoryDeps();
  const taskId = await seedTask(deps, otherUser.uid);
  const result = await execute(
    deps,
    user,
    buildBody({
      actionType: "updateTask",
      args: { taskId, updatedFields: { status: "Completed" } },
      idempotencyKey: "update:wrong-owner",
    })
  );

  assert.equal(result.statusCode, 403);
  assert.equal(result.body.error, "FORBIDDEN");
}

async function testUpdateWithoutConfirmationRejects() {
  const deps = createMemoryDeps();
  const taskId = await seedTask(deps);
  const result = await execute(
    deps,
    user,
    buildBody({
      actionType: "updateTask",
      args: { taskId, updatedFields: { status: "Completed" } },
      idempotencyKey: "update:no-confirm",
      confirmed: false,
    })
  );

  assert.equal(result.statusCode, 409);
  assert.equal(deps.tasks.get(taskId).status, "To do");
}

async function testValidUpdateVerifies() {
  const deps = createMemoryDeps();
  const taskId = await seedTask(deps);
  const result = await execute(
    deps,
    user,
    buildBody({
      actionType: "updateTask",
      args: { taskId, updatedFields: { status: "Completed", completed: true } },
      idempotencyKey: "update:ok",
    })
  );

  assert.equal(result.statusCode, 200);
  assert.equal(result.body.verified, true);
  assert.equal(deps.tasks.get(taskId).status, "Completed");
}

async function testDeleteWrongOwnerRejects() {
  const deps = createMemoryDeps();
  const taskId = await seedTask(deps, otherUser.uid);
  const result = await execute(
    deps,
    user,
    buildBody({
      actionType: "deleteTask",
      args: { taskId },
      idempotencyKey: "delete:wrong-owner",
    })
  );

  assert.equal(result.statusCode, 403);
  assert.equal(deps.tasks.has(taskId), true);
}

async function testDeleteWithoutConfirmationRejects() {
  const deps = createMemoryDeps();
  const taskId = await seedTask(deps);
  const result = await execute(
    deps,
    user,
    buildBody({
      actionType: "deleteTask",
      args: { taskId },
      idempotencyKey: "delete:no-confirm",
      confirmed: false,
    })
  );

  assert.equal(result.statusCode, 409);
  assert.equal(deps.tasks.has(taskId), true);
}

async function testValidDeleteVerifiesAbsence() {
  const deps = createMemoryDeps();
  const taskId = await seedTask(deps);
  const result = await execute(
    deps,
    user,
    buildBody({
      actionType: "deleteTask",
      args: { taskId },
      idempotencyKey: "delete:ok",
    })
  );

  assert.equal(result.statusCode, 200);
  assert.equal(result.body.verified, true);
  assert.equal(deps.tasks.has(taskId), false);
}

async function testVerificationFailureLogged() {
  const deps = createMemoryDeps({ forceVerificationMismatch: true });
  const result = await execute(
    deps,
    user,
    buildBody({
      actionType: "createTask",
      args: { task: { title: "Chấm công", deadline: "2026-08-16" } },
      idempotencyKey: "create:verify-fail",
    })
  );

  assert.equal(result.statusCode, 500);
  assert.equal(result.body.status, "verification_failed");
  assert.equal(deps.audits.at(-1).status, "verification_failed");
}

async function testAuditFailureDoesNotClaimSuccess() {
  const deps = createMemoryDeps({ auditFails: true });
  const result = await execute(
    deps,
    user,
    buildBody({
      actionType: "createTask",
      args: { task: { title: "Chấm công", deadline: "2026-08-16" } },
      idempotencyKey: "create:audit-fail",
    })
  );

  assert.equal(result.statusCode, 500);
  assert.equal(result.body.status, "execution_succeeded_audit_failed");
  assert.equal(result.body.verified, true);
  assert.equal(result.body.audit.ok, false);
}

const tests = [
  testMissingAuthRejects,
  testUnsupportedActionRejects,
  testCreateWithoutConfirmationNoWrite,
  testConfirmedCreateWritesAndVerifies,
  testRetrySameKeyNoDuplicateResource,
  testWrongSchemaRejectsAndAudits,
  testUpdateWrongOwnerRejects,
  testUpdateWithoutConfirmationRejects,
  testValidUpdateVerifies,
  testDeleteWrongOwnerRejects,
  testDeleteWithoutConfirmationRejects,
  testValidDeleteVerifiesAbsence,
  testVerificationFailureLogged,
  testAuditFailureDoesNotClaimSuccess,
];

for (const test of tests) {
  await test();
  console.log(`PASS ${test.name}`);
}

console.log(`AI server action runtime tests passed: ${tests.length}/${tests.length}`);
