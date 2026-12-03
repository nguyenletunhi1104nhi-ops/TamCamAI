import assert from "node:assert/strict";

import { readFileSync } from "node:fs";

import { createAiActionRuntime } from "../src/services/aiActionRuntimeCore.js";
import {
  extractBearerToken,
  requireFirebaseRequest,
  validateAuthenticatedUserPayload,
  verifyFirebaseIdToken,
} from "../server/utils/firebaseToken.js";

function createMemoryDeps(options = {}) {
  const tasks = new Map();
  const audits = [];
  let nextId = 1;

  const deps = {
    now: () => new Date("2026-08-15T08:00:00.000Z"),
    serverTimestamp: () => "SERVER_TIMESTAMP",
    queryTasks: async (userId) =>
      [...tasks.entries()]
        .filter(([, task]) => task.userId === userId)
        .map(([id, task]) => ({ id, ...task })),
    getTask: async (taskId) => {
      if (options.forceVerificationMismatch && tasks.has(taskId)) {
        return { ...tasks.get(taskId), title: "Mismatched title" };
      }
      return tasks.get(taskId) || null;
    },
    addTask: async (payload) => {
      const id = `task-${nextId}`;
      nextId += 1;
      tasks.set(id, { ...payload });
      return { id };
    },
    updateTask: async (taskId, fields) => {
      if (!tasks.has(taskId)) {
        throw new Error("task-not-found");
      }
      tasks.set(taskId, { ...tasks.get(taskId), ...fields });
    },
    deleteTask: async (taskId) => {
      tasks.delete(taskId);
    },
    writeAudit: async (record) => {
      if (options.auditFails) {
        throw new Error("audit-write-failed");
      }
      audits.push(record);
      return { id: `audit-${audits.length}` };
    },
    tasks,
    audits,
  };

  return deps;
}

const user = { uid: "user-1", email: "user@example.com" };
const otherUser = { uid: "user-2", email: "other@example.com" };
const baseTask = {
  title: "Chấm công",
  deadline: "2026-08-16",
  startTime: "08:00",
  status: "To do",
};

async function testMutationWithoutConfirmation() {
  const deps = createMemoryDeps();
  const runtime = createAiActionRuntime(deps);
  const result = await runtime.createTask({
    user,
    task: baseTask,
    requestedBy: "model-direct-task",
  });

  assert.equal(result.ok, false);
  assert.equal(result.status, "confirmation_required");
  assert.equal(deps.tasks.size, 0);
  assert.equal(deps.audits[0].status, "pending_confirmation");
}

async function testConfirmedMutationAndAudit() {
  const deps = createMemoryDeps();
  const runtime = createAiActionRuntime(deps);
  const result = await runtime.createTask({
    user,
    task: baseTask,
    requestedBy: "suggested-task-review",
    confirmed: true,
  });

  assert.equal(result.ok, true);
  assert.equal(result.verified, true);
  assert.equal(result.status, "created");
  assert.equal(deps.tasks.size, 1);
  assert.equal(deps.audits[0].status, "completed");
  assert.equal(deps.audits[0].resourceId, result.savedTask.id);
  assert.equal(deps.audits[0].verified, true);
}

async function testDuplicateAndRepeatedRequest() {
  const deps = createMemoryDeps();
  const runtime = createAiActionRuntime(deps);
  const first = await runtime.createTask({
    user,
    task: baseTask,
    requestedBy: "suggested-task-review",
    confirmed: true,
  });
  const second = await runtime.createTask({
    user,
    task: baseTask,
    requestedBy: "suggested-task-review",
    confirmed: true,
  });

  assert.equal(first.ok, true);
  assert.equal(second.ok, true);
  assert.equal(second.status, "duplicate");
  assert.equal(deps.tasks.size, 1);
  assert.equal(deps.audits.at(-1).status, "duplicate");
}

async function testVerificationFailure() {
  const deps = createMemoryDeps({ forceVerificationMismatch: true });
  const runtime = createAiActionRuntime(deps);
  const result = await runtime.createTask({
    user,
    task: baseTask,
    requestedBy: "suggested-task-review",
    confirmed: true,
  });

  assert.equal(result.ok, false);
  assert.equal(result.status, "verification_failed");
  assert.equal(deps.audits[0].status, "verification_failed");
}

async function testAuditFailureDoesNotClaimAuditSuccess() {
  const deps = createMemoryDeps({ auditFails: true });
  const runtime = createAiActionRuntime(deps);
  const result = await runtime.createTask({
    user,
    task: baseTask,
    requestedBy: "suggested-task-review",
    confirmed: true,
  });

  assert.equal(result.ok, false);
  assert.equal(result.verified, true);
  assert.equal(result.status, "execution_succeeded_audit_failed");
  assert.equal(result.audit.ok, false);
}

async function testConfirmedMutationWithValidConfirmation() {
  const deps = createMemoryDeps();
  const runtime = createAiActionRuntime(deps);
  const result = await runtime.updateTask({
    user,
    taskId: (
      await runtime.createTask({
        user,
        task: baseTask,
        requestedBy: "suggested-task-review",
        confirmed: true,
      })
    ).savedTask.id,
    updatedFields: { status: "Completed", completed: true },
    actionType: "COMPLETE_TASK",
    requestedBy: "suggested-task-review",
    confirmed: true,
  });

  assert.equal(result.ok, true);
  assert.equal(result.status, "updated");
  assert.equal(result.verified, true);
}

async function testUnauthorizedAndWrongUser() {
  const deps = createMemoryDeps();
  const runtime = createAiActionRuntime(deps);
  const created = await runtime.createTask({
    user,
    task: baseTask,
    requestedBy: "suggested-task-review",
    confirmed: true,
  });

  const updated = await runtime.updateTask({
    user: otherUser,
    taskId: created.savedTask.id,
    updatedFields: { status: "Done" },
    actionType: "UPDATE_TASK",
    requestedBy: "suggested-task-review",
    confirmed: true,
  });

  assert.equal(updated.ok, false);
  assert.equal(updated.status, "execution_failed");
  assert.match(updated.error, /Unauthorized/);
}

async function testDeleteRequiresConfirmation() {
  const deps = createMemoryDeps();
  const runtime = createAiActionRuntime(deps);
  const created = await runtime.createTask({
    user,
    task: baseTask,
    requestedBy: "suggested-task-review",
    confirmed: true,
  });
  const rejected = await runtime.deleteTask({
    user,
    taskId: created.savedTask.id,
    requestedBy: "model-direct-task",
  });
  const deleted = await runtime.deleteTask({
    user,
    taskId: created.savedTask.id,
    requestedBy: "model-direct-task",
    confirmed: true,
  });

  assert.equal(rejected.status, "confirmation_required");
  assert.equal(deleted.ok, true);
  assert.equal(deleted.verified, true);
}

async function testTokenHelpers() {
  assert.equal(
    extractBearerToken({
      get: () => "",
    }),
    ""
  );
  assert.equal(
    extractBearerToken({
      get: () => "Bearer abc.def.ghi",
    }),
    "abc.def.ghi"
  );

  await assert.rejects(
    () => verifyFirebaseIdToken("not-a-token"),
    /invalid-token-format/
  );
}

async function testAuthenticatedUserPayloadValidation() {
  assert.deepEqual(
    validateAuthenticatedUserPayload({ uid: "user-1" }, { userId: "user-1" }),
    { ok: true, uid: "user-1" }
  );

  assert.equal(
    validateAuthenticatedUserPayload(null, { userId: "user-1" }).errorKind,
    "auth-token-missing"
  );
  assert.equal(
    validateAuthenticatedUserPayload({ uid: "user-1" }, { userId: "user-2" }).errorKind,
    "auth-user-mismatch"
  );
}

async function testRequireFirebaseRequestRejectsMissingToken() {
  let statusCode = 0;
  let payload = null;
  let nextCalled = false;

  await requireFirebaseRequest(
    {
      get: () => "",
      body: {},
      query: {},
    },
    {
      status(code) {
        statusCode = code;
        return this;
      },
      json(body) {
        payload = body;
        return this;
      },
    },
    () => {
      nextCalled = true;
    }
  );

  assert.equal(statusCode, 401);
  assert.equal(payload.ok, false);
  assert.equal(payload.status, "auth_required");
  assert.equal(nextCalled, false);
}

async function testFirestoreAuditRulesStaticContract() {
  const rules = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");

  assert.match(rules, /match \/aiActionLogs\/\{actionLogId\}/);
  assert.match(rules, /allow read: if ownsExisting\(\)/);
  assert.match(rules, /allow create, update, delete: if false;/);
  assert.match(rules, /match \/aiActionExecutions\/\{executionId\}/);
  assert.match(rules, /allow read, create, update, delete: if false;/);
}

const tests = [
  testMutationWithoutConfirmation,
  testConfirmedMutationAndAudit,
  testDuplicateAndRepeatedRequest,
  testVerificationFailure,
  testAuditFailureDoesNotClaimAuditSuccess,
  testConfirmedMutationWithValidConfirmation,
  testUnauthorizedAndWrongUser,
  testDeleteRequiresConfirmation,
  testTokenHelpers,
  testAuthenticatedUserPayloadValidation,
  testRequireFirebaseRequestRejectsMissingToken,
  testFirestoreAuditRulesStaticContract,
];

for (const test of tests) {
  await test();
  console.log(`PASS ${test.name}`);
}

console.log(`AI action runtime tests passed: ${tests.length}/${tests.length}`);
