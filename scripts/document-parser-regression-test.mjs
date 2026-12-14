// Real file parsers and synthetic documents; no dotenv, credentials, AI or DB.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import vm from "node:vm";
import { createRequire } from "node:module";
import { inferLocalDocumentMetadata } from "../server/utils/extractTasks.js";
import { parseDocument } from "../server/utils/documentParser.js";
const require = createRequire(new URL("../server/package.json", import.meta.url));
const XLSX = require("xlsx"), JSZip = require("jszip");
let extractText, extractSpreadsheetDataInsights;
const legacy = process.argv.includes("--legacy");
if (legacy) {
  const zip = await JSZip.loadAsync(await fs.readFile("artifacts/stabilization/2026-12-14/baseline/source-before.zip"));
  const source = await zip.file("server/index.js").async("string");
  const helpers = source.slice(source.indexOf("function decodeFileName("), source.indexOf("function createSpreadsheetTasks("));
  const extraction = source.slice(source.indexOf("async function extractText(file)"), source.indexOf('\napp.get("/",'));
  const code = `${helpers}\n${extraction}\n({extractText,extractSpreadsheetDataInsights})`.replaceAll('await import("xlsx")', '__XLSX');
  ({ extractText, extractSpreadsheetDataInsights } = vm.runInNewContext(code, {
    Buffer, inferLocalDocumentMetadata, process: { env: { ENABLE_SECONDARY_FORECAST: "false" } }, __XLSX: XLSX, JSZip, mammoth: require("mammoth"), PDFParse: require("pdf-parse").PDFParse,
  }));
} else ({ extractText, extractSpreadsheetDataInsights } = await import("../server/utils/documentParserCore.js"));
const outcomes = [], files = [];
for (const name of ["assignment-v1.txt", "assignment-text.pdf", "assignment-table.docx", "scan-no-text.pdf"]) {
  const file = { originalname: name, buffer: await fs.readFile(`scripts/fixtures/phase12-documents/${name}`) };
  files.push(file);
  const text = await extractText(file);
  if (name === "scan-no-text.pdf") assert.equal(text.trim(), "");
  else { assert.match(text, /15\/12\/2026/); assert.match(text, /TC-P12-ML-A/); }
  outcomes.push({ name, text, insights: await extractSpreadsheetDataInsights(file) });
}
const rows = [["Môn học", "Điểm", "Số bài nộp"], ["Toán", 8, 2], ["Văn", 9, 3], ["Anh", 7, 4]];
for (const extension of ["xlsx", "xls", "csv"]) {
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(rows), "BangDiem");
  const buffer = extension === "csv" ? Buffer.from(rows.map(row => row.join(",")).join("\n")) : XLSX.write(book, { type: "buffer", bookType: extension === "xls" ? "biff8" : "xlsx" });
  const file = { originalname: `grades.${extension}`, buffer };
  files.push(file);
  const text = await extractText(file), insights = await extractSpreadsheetDataInsights(file);
  assert.match(text, /Điểm/); assert.match(text, /8/);
  assert.equal(insights.sheets.length, 1);
  assert.equal(insights.sheets[0].rowCount, 3);
  assert.ok(insights.numericColumns.length >= 2);
  outcomes.push({ name: file.originalname, text, insights: JSON.parse(JSON.stringify(insights)) });
}
const pptx = new JSZip();
pptx.file("ppt/slides/slide1.xml", '<p:sld><a:t>Học tuần này</a:t><a:t>Báo cáo 15/12/2026</a:t></p:sld>');
const slide = { originalname: "study.pptx", buffer: await pptx.generateAsync({ type: "nodebuffer" }) };
files.push(slide);
const slideText = await extractText(slide);
assert.match(slideText, /Slide 1:/); assert.match(slideText, /Học tuần này/);
outcomes.push({ name: slide.originalname, text: slideText, insights: await extractSpreadsheetDataInsights(slide) });
const jsonFile = { originalname: "study.json", buffer: Buffer.from('{"môn":"Toán","ngày":"15/12/2026"}') };
files.push(jsonFile);
const jsonText = await extractText(jsonFile);
assert.equal(JSON.parse(jsonText).môn, "Toán");
outcomes.push({ name: jsonFile.originalname, text: jsonText, insights: null });
const report = `artifacts/stabilization/2026-12-14/parser-${legacy ? "before" : "after"}.json`;
await fs.writeFile(report, JSON.stringify(outcomes, null, 2));
if (!legacy) {
  const before = JSON.parse(await fs.readFile("artifacts/stabilization/2026-12-14/parser-before.json", "utf8"));
  assert.deepEqual(JSON.parse(JSON.stringify(outcomes)), before, "refactor must preserve extracted text and spreadsheet insights on the real fixtures");
  for (const [index, file] of files.entries()) {
    const actual = await parseDocument(file);
    assert.deepEqual(actual, { text: outcomes[index].text, dataInsights: outcomes[index].insights }, `isolated process parity: ${file.originalname}`);
  }
}
console.log(`PASS ${outcomes.length} real binary/text extraction fixtures, numeric spreadsheet insights and ${legacy ? "pre-refactor baseline" : "exact behavior parity"}`);
