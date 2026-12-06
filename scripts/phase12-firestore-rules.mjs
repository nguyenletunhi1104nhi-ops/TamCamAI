// Requires a local emulator and @firebase/rules-unit-testing. Never contacts cloud.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
const address = process.env.FIRESTORE_EMULATOR_HOST || "";
if (!/^(localhost|127\.0\.0\.1):\d+$/.test(address)) {
  console.log("BLOCKED: FIRESTORE_EMULATOR_HOST must point to an already-running local emulator"); process.exit(2);
}
let rules;
try { rules = await import("@firebase/rules-unit-testing"); }
catch { console.log("BLOCKED: install @firebase/rules-unit-testing in the development environment"); process.exit(2); }
const [host, port] = address.split(":");
const projectId = "demo-tamcam-phase12";
const env = await rules.initializeTestEnvironment({ projectId,
  firestore: { host, port: Number(port), rules: await fs.readFile("firestore.rules", "utf8") } });
try {
  const owner = env.authenticatedContext("phase12-owner").firestore();
  const foreign = env.authenticatedContext("phase12-other").firestore();
  const anonymous = env.unauthenticatedContext().firestore();
  let checks = 0;
  for (const collection of ["tasks", "calendarEvents", "documents", "chatConversations", "chatFeedback"]) {
    const ref = doc(owner, collection, "synthetic");
    await rules.assertSucceeds(setDoc(ref, { userId: "phase12-owner", title: "Synthetic" })); checks++;
    await rules.assertSucceeds(getDoc(ref)); checks++;
    await rules.assertFails(getDoc(doc(foreign, collection, "synthetic"))); checks++;
    await rules.assertFails(getDoc(doc(anonymous, collection, "synthetic"))); checks++;
    await rules.assertFails(updateDoc(ref, { userId: "phase12-other" })); checks++;
    await rules.assertFails(setDoc(doc(owner, collection, "spoofed"), { userId: "phase12-other" })); checks++;
  }
  for (const collection of ["documentVectors", "aiActionExecutions", "aiActionLogs"]) {
    await rules.assertFails(setDoc(doc(owner, collection, "synthetic"), { userId: "phase12-owner" })); checks++;
  }
  assert.equal(checks, 33);
  const directory=`artifacts/phase12.local/rules-${Date.now()}`;
  await fs.mkdir(directory,{recursive:true});
  await fs.writeFile(`${directory}/report.json`,JSON.stringify({status:'Passed',assertions:checks,projectId,
    scope:'Actual local Firestore emulator; current firestore.rules; not cloud deployed Rules proof'},null,2));
  console.log(`PASS ${checks} emulator assertions; not a deployed Rules result`);
} finally { await env.clearFirestore(); await env.cleanup(); }
