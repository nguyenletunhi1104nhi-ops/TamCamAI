import fs from "node:fs";

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function read(path) {
  return fs.readFileSync(path, "utf8");
}

const chatPath = "src/pages/Chat/Chat.jsx";
const chatSource = read(chatPath);
const lineCount = chatSource.split(/\n/).length;
const expectedComponents = [
  "src/pages/Chat/components/ChatChrome.jsx",
  "src/pages/Chat/components/ChatMessages.jsx",
  "src/pages/Chat/components/CreatedTaskPreview.jsx",
  "src/pages/Chat/components/CalendarReviewModal.jsx",
  "src/pages/Chat/components/MutationReviewModal.jsx",
];

for (const componentPath of expectedComponents) {
  assert(fs.existsSync(componentPath), `Missing extracted Chat component: ${componentPath}`);
}

assert(lineCount < 8744, `Chat.jsx did not shrink from the P1.1 baseline. Current: ${lineCount}`);
assert(
  chatSource.includes("from \"./components/ChatChrome\"") &&
    chatSource.includes("from \"./components/ChatMessages\"") &&
    chatSource.includes("from \"./components/CalendarReviewModal\"") &&
    chatSource.includes("from \"./components/MutationReviewModal\""),
  "Chat.jsx is not wired to the extracted presentation components."
);
assert(
  !chatSource.includes("Duyệt lịch trước khi tạo"),
  "Calendar review modal markup still lives in Chat.jsx."
);
assert(
  !chatSource.includes("Xác nhận thao tác với task"),
  "Mutation review modal markup still lives in Chat.jsx."
);
assert(
  chatSource.includes("handleConfirmCalendarReview") &&
    chatSource.includes("executePendingMutationReview") &&
    chatSource.includes("handleConfirmReviewedTask"),
  "Core confirmation handlers must remain wired after refactor."
);

console.log(`PASS Chat refactor smoke test. Chat.jsx lines: ${lineCount}`);
