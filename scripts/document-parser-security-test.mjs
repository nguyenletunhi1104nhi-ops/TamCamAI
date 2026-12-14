import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createDocumentParser, parseDocument } from "../server/utils/documentParser.js";
import { DOCUMENT_LIMITS } from "../server/utils/documentLimits.js";
const require = createRequire(new URL("../server/package.json", import.meta.url));
const JSZip = require("jszip"), XLSX = require("xlsx");
const textFile = name => ({ originalname: name, buffer: Buffer.from("synthetic document") });
const denied = (file, code, parser = parseDocument, options) => assert.rejects(async () => parser(file, options), { code });

await denied(textFile("payload.exe"), "DOCUMENT_TYPE");
await denied({ ...textFile("notes.txt"), mimetype: "application/pdf" }, "DOCUMENT_TYPE");
await denied({ originalname: "empty.txt", buffer: Buffer.alloc(0) }, "DOCUMENT_INVALID");
await denied({ originalname: "large.txt", buffer: Buffer.alloc(DOCUMENT_LIMITS.fileBytes + 1) }, "DOCUMENT_LIMIT");
await denied(textFile("fake.pdf"), "DOCUMENT_INVALID");
await denied(textFile("fake.xls"), "DOCUMENT_INVALID");
await denied(textFile("fake.docx"), "DOCUMENT_INVALID");
await denied({ originalname: "binary.txt", buffer: Buffer.from([0, 1, 2]) }, "DOCUMENT_INVALID");
await denied({ originalname: "long.txt", buffer: Buffer.alloc(DOCUMENT_LIMITS.textBytes + 1, 65) }, "DOCUMENT_LIMIT");
assert.match((await parseDocument({ originalname: "safe.txt", mimetype: "application/octet-stream", buffer: Buffer.from("Học tập") })).text, /Học tập/);
console.log("PASS type/MIME/magic/empty/binary/upload/output limits and real text child extraction");

async function office(entries, extension = "docx") {
  const zip = new JSZip();
  for (const [name, text] of Object.entries(entries)) zip.file(name, text);
  return { originalname: `sample.${extension}`, buffer: await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }) };
}
await denied(await office({ "not-a-document.xml": "missing required path" }), "DOCUMENT_INVALID");
await denied(await office({ "word/document.xml": '<!DOCTYPE x [<!ENTITY x "test">]><w:document/>' }), "DOCUMENT_INVALID");
const largeZip = await office({ "word/document.xml": "x".repeat(DOCUMENT_LIMITS.entryBytes + 1) });
await denied(largeZip, "DOCUMENT_LIMIT");
const lying = { ...largeZip, buffer: Buffer.from(largeZip.buffer) };
const cd = lying.buffer.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02]));
const documentCd = lying.buffer.indexOf(Buffer.from("word/document.xml"), cd) - 46;
assert.equal(lying.buffer.readUInt32LE(documentCd), 0x02014b50);
lying.buffer.writeUInt32LE(1, documentCd + 24);
await denied(lying, "DOCUMENT_LIMIT"); // actual inflation is bounded, even if metadata lies
const many = {};
for (let i = 1; i <= DOCUMENT_LIMITS.slides + 1; i++) many[`ppt/slides/slide${i}.xml`] = '<a:t>Synthetic</a:t>';
await denied(await office(many, "pptx"), "DOCUMENT_LIMIT");
const tooMany = { "word/document.xml": "document" };
for (let i = 0; i <= DOCUMENT_LIMITS.zipEntries; i++) tooMany[`extras/${i}.txt`] = "";
await denied(await office(tooMany), "DOCUMENT_LIMIT");
console.log("PASS actual ZIP expansion cap, dishonest ZIP sizes, required Office entries, XML declarations, slide/entry limits");

for (const [rows, columns] of [[DOCUMENT_LIMITS.rows + 1, 1], [1, DOCUMENT_LIMITS.columns + 1]]) {
  const book = XLSX.utils.book_new(), sheet = XLSX.utils.aoa_to_sheet([["Synthetic"]]);
  sheet["!ref"] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: rows - 1, c: columns - 1 } });
  XLSX.utils.book_append_sheet(book, sheet, "Boundary");
  await denied({ originalname: "boundary.xlsx", buffer: XLSX.write(book, { type: "buffer", bookType: "xlsx" }) }, "DOCUMENT_LIMIT");
}
await denied({ originalname: "rows.csv", buffer: Buffer.from(Array(DOCUMENT_LIMITS.rows + 1).fill("x").join("\n")) }, "DOCUMENT_LIMIT");
for (const [sheetCount, rows, columns] of [[DOCUMENT_LIMITS.sheets + 1, 1, 1], [3, 3000, 30]]) {
  const book = XLSX.utils.book_new();
  for (let i = 0; i < sheetCount; i++) {
    const sheet = XLSX.utils.aoa_to_sheet([["Synthetic"]]);
    sheet["!ref"] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: rows - 1, c: columns - 1 } });
    XLSX.utils.book_append_sheet(book, sheet, `Boundary${i}`);
  }
  await denied({ originalname: "workbook-boundaries.xlsx", buffer: XLSX.write(book, { type: "buffer", bookType: "xlsx" }) }, "DOCUMENT_LIMIT");
}
// Valid 201-page PDF with empty page dictionaries, generated locally.
function pdfPages(count) {
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', `<< /Type /Pages /Count ${count} /Kids [${Array.from({ length: count }, (_, i) => `${i + 3} 0 R`).join(" ")}] >>`,
    ...Array(count).fill('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Resources << >> >>')];
  let body = "%PDF-1.4\n", offsets = [0];
  for (const [i, object] of objects.entries()) { offsets.push(Buffer.byteLength(body)); body += `${i + 1} 0 obj\n${object}\nendobj\n`; }
  const start = Buffer.byteLength(body);
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.slice(1).map(n => `${String(n).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`;
  return Buffer.from(body);
}
await denied({ originalname: "pages.pdf", buffer: pdfPages(DOCUMENT_LIMITS.pdfPages + 1) }, "DOCUMENT_LIMIT");
console.log("PASS workbook row/column bounds, CSV row limit and actual PDF page count");

const faultUrl = new URL("./fixtures/parser-worker-fault.mjs", import.meta.url);
const fault = createDocumentParser({ workerUrl: faultUrl, timeoutMs: 1500 });
await denied(textFile("crash.txt"), "DOCUMENT_WORKER", fault);
const heapLimited = createDocumentParser({ workerUrl: faultUrl, heapMb: 32, timeoutMs: 3000 });
await denied(textFile("heap.txt"), "DOCUMENT_WORKER", heapLimited);
await denied(textFile("invalid-protocol.txt"), "DOCUMENT_LIMIT", fault);
const timed = createDocumentParser({ workerUrl: faultUrl, timeoutMs: 350 });
await denied(textFile("hang.txt"), "DOCUMENT_TIMEOUT", timed);
assert.ok((await fault(textFile("safe.txt"))).text, "subsequent jobs still work after child failure");
const env = JSON.parse((await fault(textFile("environment.txt"))).text);
assert.ok(env.every(name => ["SystemRoot", "WINDIR", "NODE_ENV", "ENABLE_SECONDARY_FORECAST"].includes(name)), "parser inherits no credentials or unrelated environment variables");
console.log("PASS owned child crash/timeout/protocol failure cleanup and environment allowlist");

const bounded = createDocumentParser({ workerUrl: faultUrl, timeoutMs: 3000, maxQueue: 1 });
const active = new AbortController(), queued = new AbortController();
const first = denied(textFile("hang.txt"), "DOCUMENT_CANCELLED", bounded, { signal: active.signal });
const second = denied(textFile("waiting.txt"), "DOCUMENT_CANCELLED", bounded, { signal: queued.signal });
await denied(textFile("excess.txt"), "DOCUMENT_BUSY", bounded);
queued.abort(); await second;
active.abort(); await first;
assert.ok((await bounded(textFile("recovered.txt"))).text);
const already = new AbortController(); already.abort();
await denied(textFile("cancelled.txt"), "DOCUMENT_CANCELLED", bounded, { signal: already.signal });
console.log("PASS bounded concurrency/queue, abort while queued/running and recovery without leaked slots");
