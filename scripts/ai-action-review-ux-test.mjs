import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  AI_ACTION_STATES,
  getServerResultMessage,
  normalizeServerActionStatus,
} from "../src/services/aiActionReviewState.js";

const chatSource = readFileSync(new URL("../src/pages/Chat/Chat.jsx", import.meta.url), "utf8");

function getFunctionBody(name) {
  const start = chatSource.indexOf(`const ${name} =`);
  assert.notEqual(start, -1, `${name} not found`);

  const nextFunction = chatSource.indexOf("\n  const ", start + 1);
  assert.notEqual(nextFunction, -1, `Could not find end of ${name}`);

  return chatSource.slice(start, nextFunction);
}

function getBlockBetween(startText, endText) {
  const start = chatSource.indexOf(startText);
  assert.notEqual(start, -1, `${startText} not found`);

  const end = chatSource.indexOf(endText, start + startText.length);
  assert.notEqual(end, -1, `${endText} not found`);

  return chatSource.slice(start, end);
}

function testStatusMapping() {
  assert.equal(normalizeServerActionStatus("created"), AI_ACTION_STATES.COMPLETED);
  assert.equal(normalizeServerActionStatus("completed"), AI_ACTION_STATES.COMPLETED);
  assert.equal(normalizeServerActionStatus("duplicate"), AI_ACTION_STATES.DUPLICATE);
  assert.equal(
    normalizeServerActionStatus("calendar_conflict"),
    AI_ACTION_STATES.CALENDAR_CONFLICT
  );
  assert.equal(
    normalizeServerActionStatus("verification_failed"),
    AI_ACTION_STATES.VERIFICATION_FAILED
  );
  assert.equal(
    normalizeServerActionStatus("execution_succeeded_audit_failed"),
    AI_ACTION_STATES.EXECUTION_SUCCEEDED_AUDIT_FAILED
  );
}

function testResultMessagesDoNotFalseSuccess() {
  assert.match(
    getServerResultMessage({
      actionType: "createTask",
      result: { status: "verification_failed" },
      taskTitle: "Báo cáo",
    }),
    /chưa xác minh/
  );
  assert.doesNotMatch(
    getServerResultMessage({
      actionType: "createTask",
      result: { status: "verification_failed" },
      taskTitle: "Báo cáo",
    }),
    /thành công/
  );
  assert.match(
    getServerResultMessage({
      actionType: "createTask",
      result: { status: "duplicate", verified: true },
      taskTitle: "Báo cáo",
    }),
    /đã tồn tại/
  );
  assert.match(
    getServerResultMessage({
      actionType: "createTask",
      result: { status: "execution_succeeded_audit_failed", verified: true },
      taskTitle: "Báo cáo",
    }),
    /nhật ký/
  );
  assert.match(
    getServerResultMessage({
      actionType: "createCalendarEvent",
      result: { status: "calendar_conflict" },
      taskTitle: "Học IELTS",
    }),
    /trùng/
  );
}

function testLocalCreateProducesDraftOnly() {
  const body = getFunctionBody("createLocalTaskFromMessage");

  assert.doesNotMatch(body, /createAiTaskWithVerification/);
  assert.match(body, /suggestedTasks:\s*\[newTask\]/);
  assert.match(body, /Xem\/sửa rồi tạo|Xem\/sá»­a rá»“i táº¡o/);
}

function testReviewConfirmIsOnlyCreateExecutionPath() {
  const body = getFunctionBody("handleConfirmReviewedTask");

  assert.match(body, /AI_ACTION_STATES\.EXECUTING/);
  assert.match(body, /handleCreateSuggestedTask/);
  assert.match(body, /shouldAdvance/);
}

function testModelDirectTaskBecomesSuggestedDraft() {
  const block = getBlockBetween("if (data.task) {", "classifyLocalChatIntent(cleanMessage)");

  assert.doesNotMatch(block, /createAiTaskWithVerification/);
  assert.match(block, /suggestedTasks\s*=\s*\[/);
  assert.match(block, /Xem\/sửa rồi tạo|Xem\/sá»­a rá»“i táº¡o/);
}

function testUpdateDeleteUseReview() {
  const mutationBlock = getBlockBetween(
    'const mutationProposal =',
    "if (data.task) {"
  );

  assert.match(mutationBlock, /updatedFields/);
  assert.match(chatSource, /onOpenMutationProposal=.*openMutationActionReview/);
  assert.doesNotMatch(mutationBlock, /await updateAiTaskWithVerification/);
  assert.doesNotMatch(mutationBlock, /await deleteAiTaskWithVerification/);
}

function testCalendarReviewExists() {
  assert.match(chatSource, /pendingCalendarReview/);
  assert.match(chatSource, /handleConfirmCalendarReview/);
  assert.match(chatSource, /createAiCalendarEventWithVerification/);
  assert.match(chatSource, /calendarDrafts/);
}

function testDoubleClickGuardExists() {
  assert.match(chatSource, /pendingMutationReview\.state === AI_ACTION_STATES\.EXECUTING/);
  assert.match(chatSource, /reviewActionState === AI_ACTION_STATES\.EXECUTING/);
  assert.match(chatSource, /pendingCalendarReview\.state === AI_ACTION_STATES\.EXECUTING/);
}

const tests = [
  testStatusMapping,
  testResultMessagesDoNotFalseSuccess,
  testLocalCreateProducesDraftOnly,
  testReviewConfirmIsOnlyCreateExecutionPath,
  testModelDirectTaskBecomesSuggestedDraft,
  testUpdateDeleteUseReview,
  testCalendarReviewExists,
  testDoubleClickGuardExists,
];

for (const test of tests) {
  test();
  console.log(`PASS ${test.name}`);
}

console.log(`AI action review UX tests passed: ${tests.length}/${tests.length}`);
