// Synthetic fault process used only by document-parser-security-test.mjs.
import { scrubDocumentWorkerEnvironment } from "../../server/utils/documentWorkerEnvironment.js";
scrubDocumentWorkerEnvironment();
process.once("message", ({ file }) => {
  if (file.originalname === "hang.txt") { for (;;) { /* simulate a stuck parser */ } }
  if (file.originalname === "crash.txt") process.exit(17);
  if (file.originalname === "heap.txt") {
    const allocations = [];
    for (;;) allocations.push(Array(100000).fill("synthetic heap-budget test"));
  }
  const reply = file.originalname === "invalid-protocol.txt" ? { ok: true, result: {} }
    : { ok: true, result: { text: JSON.stringify(Object.keys(process.env)), dataInsights: null } };
  process.send(reply, () => process.exit(0));
});
