import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { parseDocument } from "../server/utils/documentParser.js";
const directory = `artifacts/phase12.local/extraction-${Date.now()}`;
await fs.mkdir(directory, { recursive: true });
const results = [];
for (const name of ["assignment-v1.txt", "assignment-text.pdf", "assignment-table.docx", "scan-no-text.pdf"]) {
  try {
    const { text } = await parseDocument({ originalname: name, buffer: await fs.readFile(`scripts/fixtures/phase12-documents/${name}`) });
    if (name === "scan-no-text.pdf") assert.equal(text.trim(), "", "Scan without OCR must not become page-number-only evidence");
    else { assert.match(text, /15\/12\/2026/); assert.match(text, /TC-P12-ML-A/); }
    results.push({ name, status: "Passed", extractedCharacters: text.trim().length, scope: "Real local extraction, not embedding/LLM/storage" });
  } catch (error) { results.push({ name, status: "Failed", error: error.message }); }
}
await fs.writeFile(`${directory}/report.json`, JSON.stringify({ results, docxVisualReview: "Blocked: bundled LibreOffice unavailable; binary and text extraction tested" }, null, 2));
console.log(JSON.stringify({ directory, results }));
if (results.some(result => result.status === "Failed")) process.exitCode = 1;
