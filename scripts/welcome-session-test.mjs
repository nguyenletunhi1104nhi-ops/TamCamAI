import assert from "node:assert/strict";
import * as firstTab from "../src/utils/welcomeSession.js?tab=first";
import * as reopenedTab from "../src/utils/welcomeSession.js?tab=reopened";
import * as reload from "../src/utils/welcomeSession.js?tab=reload";

const values = new Map();
const storage = { getItem: (key) => values.get(key), setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
assert.equal(firstTab.hasEnteredApp("alice", storage), false);
firstTab.enterApp("alice", storage);
assert.equal(firstTab.hasEnteredApp("alice", storage), true);
assert.equal(firstTab.hasEnteredApp("bob", storage), false, "another account still sees welcome");
assert.equal(reload.hasEnteredApp("alice", storage), true, "page reload retains this tab's entry marker");
assert.equal(reopenedTab.hasEnteredApp("alice", { getItem: () => null }), false, "a new tab welcomes a restored authenticated user");
const blocked = { getItem() { throw new Error("Storage blocked"); }, setItem() { throw new Error("Storage blocked"); } };
assert.equal(reopenedTab.hasEnteredApp("carol", blocked), false);
reopenedTab.enterApp("carol", blocked);
assert.equal(reopenedTab.hasEnteredApp("carol", blocked), true, "blocked session storage must not cause a redirect loop");
for (const next of [undefined, "https://example.com", "//example.com", "/welcome", "/welcome?again=1"]) {
  assert.equal(firstTab.welcomeDestination(next), "/dashboard");
}
assert.equal(firstTab.welcomeDestination("/tasks?highlightTaskId=abc#details"), "/tasks?highlightTaskId=abc#details");
console.log("PASS welcome routing: first entry, reload, reopened tab, account isolation, unavailable storage and safe return paths");

firstTab.leaveApp("alice", storage);
assert.equal(firstTab.hasEnteredApp("alice", storage), false, "explicit logout clears the in-memory marker");
assert.equal(reload.hasEnteredApp("alice", storage), false, "explicit logout clears the persisted tab marker");
console.log("PASS explicit logout resets welcome for the next sign-in");