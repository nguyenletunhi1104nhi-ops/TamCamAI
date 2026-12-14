// Actual HTTP multipart middleware and isolated parsers on loopback only.
// Identity is an explicit fixture here; Firebase verification is tested separately.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import http from "node:http";
import { createRequire } from "node:module";
import { createDocumentUpload, createDocumentAdmission, documentUploadError } from "../server/utils/documentUpload.js";
import { parseDocument } from "../server/utils/documentParser.js";
import { DOCUMENT_LIMITS } from "../server/utils/documentLimits.js";
const express = createRequire(new URL("../server/package.json", import.meta.url))("express");
const app = express(); let parserCalls = 0;
const admission = createDocumentAdmission(), held = [];
app.get("/held", admission, (_req, res) => { held.push(res); });
app.post("/analyze", (req, res, next) => req.headers.authorization === "Bearer synthetic-fixture" ? next() : res.sendStatus(401),
  admission, createDocumentUpload().single("file"), async (req, res) => {
    if (!req.file) return res.sendStatus(400);
    parserCalls += 1;
    const result = await parseDocument(req.file);
    return res.status(result.text.trim() ? 200 : 422).json(result);
  });
app.use(documentUploadError);
app.use((_error, _req, res, _next) => res.status(500).json({ message: "Safe fixture error" }));
const server = app.listen(0, "127.0.0.1");
await new Promise(resolve => server.once("listening", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
async function send(name, content, type = "application/octet-stream", { auth = true, extraFields = 0, extraFile = false } = {}) {
  const form = new FormData(); form.append("file", new Blob([content], { type }), name);
  for (let i = 0; i < extraFields; i++) form.append(`field${i}`, "synthetic");
  if (extraFile) form.append("file", new Blob(["second"]), "second.txt");
  return fetch(`${origin}/analyze`, { method: "POST", headers: auth ? { Authorization: "Bearer synthetic-fixture" } : {}, body: form, signal: AbortSignal.timeout(20000) });
}
try {
  const before = parserCalls;
  assert.equal((await send("denied.txt", "synthetic", "text/plain", { auth: false })).status, 401);
  assert.equal(parserCalls, before, "unauthenticated fixture never reaches upload parser");
  assert.equal((await send("file.exe", "synthetic")).status, 415);
  assert.equal(parserCalls, before, "unsupported extensions denied before worker");
  assert.equal((await send("fake.pdf", "not a PDF", "application/pdf")).status, 422);
  assert.equal((await send("wrong.txt", "text", "application/pdf")).status, 415);
  const text = await send("notes.txt", "Bài tập học kỳ", "text/plain");
  assert.equal(text.status, 200); assert.equal((await text.json()).text, "Bài tập học kỳ");
  const docx = await send("assignment.docx", await fs.readFile("scripts/fixtures/phase12-documents/assignment-table.docx"));
  assert.equal(docx.status, 200); assert.match((await docx.json()).text, /TC-P12-ML-A/);
  assert.equal((await send("scan.pdf", await fs.readFile("scripts/fixtures/phase12-documents/scan-no-text.pdf"))).status, 422);
  console.log("PASS real loopback HTTP: auth-order fixture, type/MIME/magic, TXT/DOCX extraction and scan-empty semantics");

  assert.equal((await send("large.txt", Buffer.alloc(DOCUMENT_LIMITS.fileBytes + 1, 65), "text/plain")).status, 413);
  assert.equal((await send("fields.txt", "text", "text/plain", { extraFields: 9 })).status, 413);
  assert.equal((await send("fields-boundary.txt", "text", "text/plain", { extraFields: 8 })).status, 200);
  assert.equal((await send("one.txt", "text", "text/plain", { extraFile: true })).status, 413);
  const response = await send("private.exe", "PRIVATE_SYNTHETIC_DOCUMENT_CONTENT");
  const body = await response.text();
  assert.ok(!body.includes("PRIVATE_SYNTHETIC_DOCUMENT_CONTENT") && !body.includes("server/utils") && !body.includes("stack"));
  console.log("PASS actual multipart file/count/field limits and sanitized HTTP errors");

  // Abort midway through an authenticated multipart upload. No worker should start.
  const calls = parserCalls;
  await new Promise(resolve => {
    const request = http.request(`${origin}/analyze`, { method: "POST", headers: { Authorization: "Bearer synthetic-fixture", "Content-Type": "multipart/form-data; boundary=fixture-boundary" } });
    request.on("error", () => resolve());
    request.write('--fixture-boundary\r\nContent-Disposition: form-data; name="file"; filename="partial.txt"\r\nContent-Type: text/plain\r\n\r\npartial synthetic body');
    setTimeout(() => { request.destroy(); resolve(); }, 50);
  });
  assert.equal(parserCalls, calls);
  assert.equal((await send("after-abort.txt", "Server still works", "text/plain")).status, 200);
  console.log("PASS aborted real multipart upload leaves the server usable and starts no parser job");
  const pending = Array.from({ length: DOCUMENT_LIMITS.uploadConcurrency }, () => fetch(`${origin}/held`));
  const start = Date.now();
  while (held.length < DOCUMENT_LIMITS.uploadConcurrency) {
    if (Date.now() - start > 3000) throw new Error("Admission fixture did not enter");
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  const rejected = await send("busy.txt", "text", "text/plain");
  assert.equal(rejected.status, 503); assert.equal(rejected.headers.get("Retry-After"), "2");
  for (const response of held) response.end();
  await Promise.all(pending);
  assert.equal((await send("after-busy.txt", "Capacity recovered", "text/plain")).status, 200);
  console.log("PASS admission bounds simultaneous upload buffers before Multer and releases slots after response");
} finally {
  for (const response of held) if (!response.writableEnded) response.end();
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
}
