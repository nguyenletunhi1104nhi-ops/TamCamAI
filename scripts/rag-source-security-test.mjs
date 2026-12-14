import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { createRequire } from "node:module";
import { parseDocument } from "../server/utils/documentParser.js";
import { sourcePreview, createDocumentSourceHandler, retrieveOwnedDocumentChunks } from "../server/utils/documentSources.js";
import { buildSelectiveChatContext } from "../src/utils/productivityContext.js";
import { evidenceSources } from "../src/utils/responseProvenance.js";

const document = { id: "doc-a", userId: "alice", fileName: "assignment.pdf", sourceHash: "rev-1", documentType: "assignment",
  documentChunks: [{ id: "chunk-a", text: "Assignment due 15/12. <script>alert(1)</script>", heading: "Submission", lineStart: 12 }] };
const source = { documentId: document.id, chunkId: "chunk-a", sourceHash: "rev-1", userId: "alice" };
assert.equal(sourcePreview(document, source).status, 200);
assert.equal(sourcePreview(document, source).source.page, undefined);
assert.equal(sourcePreview(document, { ...source, userId: "bob" }).status, 404);
assert.equal(sourcePreview(null, source).status, 404);
assert.equal(sourcePreview(document, { ...source, sourceHash: "old" }).status, 409);
assert.equal(sourcePreview(document, { ...source, chunkId: "missing" }).status, 404);
assert.equal(sourcePreview(document, source).source.originalAvailable, false);
const legacy = { ...document, documentChunks: [], textPreview: "Legacy excerpt" };
assert.equal(sourcePreview(legacy, { ...source, chunkId: "doc-a_fallback_001" }).source.excerpt, "Legacy excerpt");
console.log("PASS canonical source, no invented pages/original URL, owner check, missing/revised/legacy documents");

const handler = createDocumentSourceHandler({ loadDocument: async id => id === document.id ? document : null });
async function call(userId, body, override = handler) {
  const result = { headers: {}, set(key, value) { this.headers[key] = value; return this; }, status(code) { this.code = code; return this; }, json(data) { this.data = data; return this; } };
  await override({ authUser: { uid: userId }, body }, result); return result;
}
assert.equal((await call("alice", source)).code, 200);
const forbidden = await call("bob", source), missing = await call("alice", { ...source, documentId: "missing" });
assert.deepEqual(forbidden.data, missing.data);
assert.ok(!JSON.stringify(forbidden.data).includes("Assignment"));
assert.equal(forbidden.headers["Cache-Control"], "private, no-store");
assert.equal((await call("alice", { ...source, documentId: "../doc" })).code, 400);
const outage = await call("alice", source, createDocumentSourceHandler({ loadDocument: async () => { throw new Error("PRIVATE_DOCUMENT_TEXT"); } }));
assert.equal(outage.code, 503); assert.ok(!JSON.stringify(outage).includes("PRIVATE_DOCUMENT_TEXT"));
const server = await fs.readFile("server/index.js", "utf8");
assert.match(server, /app\.post\("\/api\/documents\/source", requireFirebaseRequest/);
console.log("PASS authenticated source handler, identical denied/missing response, no-store and safe errors");

await assert.rejects(async () => parseDocument({ originalname: "private-file.bin", buffer: Buffer.from("unsupported") }), { code: "DOCUMENT_TYPE" });
const JSZip = createRequire(new URL("../server/package.json", import.meta.url))("jszip");
const slide = new JSZip(); slide.file("ppt/slides/slide1.xml", '<p:sld><p:pic/></p:sld>');
assert.equal((await parseDocument({ originalname: "scan.pptx", buffer: await slide.generateAsync({ type: "nodebuffer" }) })).text, "");
assert.equal((await parseDocument({ originalname: "scan.pdf", buffer: await fs.readFile("scripts/fixtures/phase12-documents/scan-no-text.pdf") })).text.trim(), "");
assert.equal((await parseDocument({ originalname: "source.txt", buffer: Buffer.from("Actual source content") })).text, "Actual source content");
assert.match(server, /if \(!String\(text \|\| ""\)\.trim\(\)\)/);
assert.match(server, /res\.status\(422\)/);
console.log("PASS extraction: unsupported, image-only slides and empty PDF do not become synthetic document evidence");

let called = false;
const result = await retrieveOwnedDocumentChunks({ userId: "alice", documents: [document, { ...document, id: "bob-doc", userId: "bob" }], query: "assignment", retrieve: async options => {
  called = true; assert.deepEqual(options.documentIds, ["doc-a"]);
  return { evidenceSufficient: true, chunks: [
    { id: "chunk-a", documentId: "doc-a", text: "FORGED_VECTOR_TEXT", metadata: { sourceHash: "rev-1" } },
    { id: "chunk-a", documentId: "bob-doc", text: "BOB_SECRET" },
    { id: "chunk-a", documentId: "deleted-doc", text: "DELETED_SECRET" },
    { id: "chunk-a", documentId: "doc-a", metadata: { sourceHash: "old" } },
  ] };
} });
assert.ok(called); assert.equal(result.chunks.length, 1);
assert.equal(result.chunks[0].text, document.documentChunks[0].text);
assert.equal(result.citations[0].chunkId, "chunk-a");
assert.ok(!JSON.stringify(result).includes("SECRET"));
await retrieveOwnedDocumentChunks({ userId: "alice", documents: [], retrieve: () => assert.fail("No wildcard vector search when ownership scope is empty") });
console.log("PASS vector results are scoped and rehydrated against current ownership, revision and chunk existence");

const evidence = { ...source, fileName: document.fileName, text: document.documentChunks[0].text, heading: "Submission", documentType: "assignment", citationId: "S1", lineStart: 12 };
const context = buildSelectiveChatContext({ message: "Tóm tắt tài liệu", userId: "alice", relevantContext: [evidence], documents: [document] });
assert.equal(context.relevantContext[0].documentId, "doc-a");
assert.equal(context.relevantContext[0].chunkId, "chunk-a");
assert.equal(context.relevantContext[0].sourceHash, "rev-1");
assert.equal(evidenceSources([evidence])[0].excerpt, evidence.text);
assert.equal(evidenceSources([evidence])[0].heading, "Submission");
console.log("PASS identifiers, actual location, excerpt and section survive bounded context and source metadata");
