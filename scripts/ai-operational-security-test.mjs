import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import { verifyFirebaseIdToken } from "../server/utils/firebaseToken.js";
import { operationalMetrics, observeDatabaseRead, observeRetrieval, recordEmbeddingAttempt, recordEmbeddingUsage } from "../server/utils/operationalMetrics.js";

const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
const originalFetch = globalThis.fetch;
let certRequests = 0;
globalThis.fetch = async (_url, options) => {
  certRequests++;
  assert.ok(options.signal); assert.equal(options.redirect, "error");
  return { ok: true, headers: new Headers({ "cache-control": "max-age=3600" }), json: async () => ({ fixture: publicKey.export({ type: "spki", format: "pem" }) }) };
};
const now = Math.floor(Date.now() / 1000);
const claims = { sub: "alice", aud: "tamcam---ai", iss: "https://securetoken.google.com/tamcam---ai", iat: now - 1, exp: now + 1000 };
function signed(payload, suffix = "") {
  const encoded = [Buffer.from(JSON.stringify({ alg: "RS256", kid: "fixture" })).toString("base64url"), Buffer.from(JSON.stringify(payload)).toString("base64url")].join(".");
  return `${encoded}.${crypto.sign("RSA-SHA256", Buffer.from(encoded), privateKey).toString("base64url")}${suffix}`;
}
try {
  assert.equal((await verifyFirebaseIdToken(signed(claims))).uid, "alice");
  for (const patch of [{ exp: undefined }, { exp: "9999999999" }, { iat: now + 1000 }, { auth_time: now + 1000 }, { sub: "x".repeat(129) }, { aud: "other" }]) {
    await assert.rejects(verifyFirebaseIdToken(signed({ ...claims, ...patch })));
  }
  await assert.rejects(verifyFirebaseIdToken(signed(claims, ".extra")));
  const corrupt = signed(claims).split("."); corrupt[2] = Buffer.alloc(256).toString("base64url");
  await assert.rejects(verifyFirebaseIdToken(corrupt.join(".")));
  assert.equal(certRequests, 1);
} finally { globalThis.fetch = originalFetch; }
console.log("PASS Node real RSA verification, required numeric claims, audience/signature/format, certificate cache and fetch deadline");

function measure(reads, useEmbedding = false) {
  return new Promise((resolve, reject) => {
    const headers = {};
    const response = { set(key, value) { headers[key] = value; }, json(body) { resolve({ body, headers }); } };
    operationalMetrics({}, response, () => {
      (async () => {
        await observeRetrieval(async () => {
          await Promise.all(Array.from({ length: reads }, () => observeDatabaseRead(async () => ({ docs: [{}, {}] }))));
          if (useEmbedding) { recordEmbeddingAttempt(); recordEmbeddingUsage({ prompt_tokens: 12 }); }
        });
        response.json({ success: true });
      })().catch(reject);
    });
  });
}
const [first, second] = await Promise.all([measure(2, true), measure(3)]);
assert.equal(first.body.operationalMetrics.databaseRequests, 2);
assert.equal(first.body.operationalMetrics.documentsReturned, 4);
assert.equal(first.body.operationalMetrics.embeddingApiCalls, 1);
assert.equal(first.body.operationalMetrics.embeddingInputTokens, 12);
assert.equal(second.body.operationalMetrics.databaseRequests, 3);
assert.equal(second.body.operationalMetrics.embeddingInputTokens, undefined);
assert.equal(first.headers["Cache-Control"], "private, no-store");
for (const value of [first, second]) assert.ok(value.body.operationalMetrics.retrievalMs >= 0 && value.body.operationalMetrics.latencyMs >= 0);
console.log("PASS request-scoped DB/retrieval/embedding metrics, no shared context and no estimated tokens");

// Scan built JS for secret formats without printing any matching material.
const assets = await fs.readdir("dist/assets");
let scripts = 0;
for (const name of assets.filter(name => name.endsWith(".js"))) {
  const code = await fs.readFile(`dist/assets/${name}`, "utf8"); scripts++;
  const found = /\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{24,}|\bgsk_[A-Za-z0-9]{24,}|-----BEGIN (?:RSA )?PRIVATE KEY-----/.test(code);
  assert.equal(found, false, `Secret format detected in built asset ${name}; value suppressed`);
}
assert.ok(scripts > 0);
console.log(`PASS secret-format scan across ${scripts} built JavaScript assets (not a guarantee against every secret format)`);
