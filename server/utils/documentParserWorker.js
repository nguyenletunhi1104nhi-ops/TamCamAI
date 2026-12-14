import { scrubDocumentWorkerEnvironment } from "./documentWorkerEnvironment.js";
import { DocumentParseError } from "./documentLimits.js";
scrubDocumentWorkerEnvironment();
const { parseDocumentCore } = await import("./documentParserCore.js");

// No dotenv/Admin/AI imports, credentials, file paths or user code execution.
process.once("message", async ({ file } = {}) => {
  let reply;
  try { reply = { ok: true, result: await parseDocumentCore(file) }; }
  catch (error) { reply = { ok: false, code: error instanceof DocumentParseError ? error.code : "DOCUMENT_INVALID" }; }
  if (process.connected) process.send(reply, () => process.exit(0));
  else process.exit(0);
});
