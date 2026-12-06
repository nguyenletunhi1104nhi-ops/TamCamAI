// Scoring measured search results, never manufacture search output or human scores.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
const filename = process.argv[2];
if (!filename) { console.log("BLOCKED: supply a measured retrieval JSON batch with ground-truth document IDs"); process.exit(2); }
const batch = JSON.parse(await fs.readFile(filename, "utf8"));
assert.equal(batch.unit, "document", "Do not confuse document labels with chunk relevance");
assert.ok(batch.results?.length);
assert.equal(new Set(batch.results.map(row => row.k)).size, 1, "Score one K per batch; do not average different cutoffs");
const results = batch.results.map(row => {
  assert.ok(Array.isArray(row.relevantDocumentIds) && row.relevantDocumentIds.length);
  assert.ok(Array.isArray(row.retrievedDocumentIds));
  assert.ok(Number.isInteger(row.k) && row.k > 0);
  const relevant = new Set(row.relevantDocumentIds), retrieved = [...new Set(row.retrievedDocumentIds)].slice(0, row.k);
  const hits = retrieved.filter(id => relevant.has(id)).length;
  const rank = retrieved.findIndex(id => relevant.has(id));
  return { id: row.id, recallAtK: hits / relevant.size, precisionAtK: hits / row.k, reciprocalRank: rank < 0 ? 0 : 1 / (rank + 1) };
});
console.log(JSON.stringify({ unit: "document", scope: "Measured labeled retrieval only; not citation/answer accuracy",
  count: results.length, recallAtK: results.reduce((n, r) => n + r.recallAtK, 0) / results.length,
  precisionAtK: results.reduce((n, r) => n + r.precisionAtK, 0) / results.length,
  mrr: results.reduce((n, r) => n + r.reciprocalRank, 0) / results.length, results }, null, 2));
