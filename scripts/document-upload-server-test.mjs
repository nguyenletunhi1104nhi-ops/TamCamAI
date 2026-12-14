import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fork } from "node:child_process";
const root = process.cwd(), directory = path.resolve(`artifacts/stabilization/2026-12-14/server-http-${Date.now()}`);
await fs.mkdir(directory, { recursive: true });
const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
const env = { NODE_ENV: "test", PORT: "0", FIREBASE_PROJECT_ID: "demo-tamcam-stabilization",
  REQUIRE_FIREBASE_AUTH: "true",
  TAMCAM_TEST_PUBLIC_CERT: publicKey.export({ type: "spki", format: "pem" }),
  AI_SERVICE_URL: "http://127.0.0.1:1/analyze-document", WORKSPACES_ENABLED: "false", GROUP_CHAT_ENABLED: "false" };
for (const key of ["SystemRoot", "WINDIR"]) if (process.env[key]) env[key] = process.env[key];
const child = fork(path.resolve("server/index.js"), [], { cwd: directory, env, windowsHide: true,
  execArgv: ["--import", new URL("./fixtures/server-auth-preload.mjs", import.meta.url).href], stdio: ["ignore", "pipe", "pipe", "ipc"] });
const output = []; child.stdout.on("data", x => output.push(x)); child.stderr.on("data", x => output.push(x));
const exited = new Promise(resolve => child.once("exit", resolve));
let ready;
try {
  ready = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Actual Node server bootstrap timed out")), 15000);
    child.once("error", error => { clearTimeout(timer); reject(error); });
    child.once("exit", () => { clearTimeout(timer); reject(new Error("Actual Node server exited before readiness")); });
    child.on("message", message => { if (message?.type === "server-ready") { clearTimeout(timer); resolve(message); } });
  });
  assert.equal(ready.requestTimeout, 60000); assert.equal(ready.headersTimeout, 30000);
  const origin = `http://127.0.0.1:${ready.port}`;
  assert.equal((await fetch(origin)).status, 200);
  function token(patch = {}) {
    const now = Math.floor(Date.now() / 1000);
    const parts = [Buffer.from(JSON.stringify({ alg: "RS256", kid: "stabilization-fixture" })).toString("base64url"),
      Buffer.from(JSON.stringify({ sub: "synthetic-user", aud: env.FIREBASE_PROJECT_ID, iss: `https://securetoken.google.com/${env.FIREBASE_PROJECT_ID}`,
        iat: now - 1, exp: now + 1000, ...patch })).toString("base64url")].join(".");
    return `${parts}.${crypto.sign("RSA-SHA256", Buffer.from(parts), privateKey).toString("base64url")}`;
  }
  async function upload(name, data, bearer = token(), suffix = "") {
    const form = new FormData(); form.append("file", new Blob([data]), name);
    return fetch(`${origin}/api/analyze-document?mode=extract${suffix}`, { method: "POST", body: form,
      headers: bearer ? { Authorization: `Bearer ${bearer}` } : {}, signal: AbortSignal.timeout(20000) });
  }
  assert.equal((await upload("denied.txt", "text", "")).status, 401);
  assert.equal((await upload("denied.txt", "text", token({ aud: "other-project" }))).status, 401);
  assert.equal((await upload("source.txt", "text", token(), "&workspaceId=foreign-workspace")).status, 501);
  assert.equal((await upload("script.exe", "synthetic")).status, 415);
  assert.equal((await upload("fake.pdf", "invalid PDF")).status, 422);
  const scan = await upload("scan.pdf", await fs.readFile(path.join(root, "scripts/fixtures/phase12-documents/scan-no-text.pdf")));
  assert.equal(scan.status, 422); assert.equal((await scan.json()).errorKind, "document-text-unavailable");
  const result = await upload("assignment.docx", await fs.readFile(path.join(root, "scripts/fixtures/phase12-documents/assignment-table.docx")));
  assert.equal(result.status, 200);
  const body = await result.json();
  assert.match(JSON.stringify(body), /TC-P12-ML-A/);
  assert.ok(!JSON.stringify(body).includes(env.TAMCAM_TEST_PUBLIC_CERT));
  await fs.writeFile(path.join(directory, "report.json"), JSON.stringify({ status: "PASSED", bootstrap: ready,
    scope: "Actual server/index.js and multipart/isolated parsers; real RSA verification with test-only certificate source. NO real Firebase auth/cloud data/model call.",
    checks: ["body/header timeouts", "missing/wrong-audience token", "unsupported workspace", "type/magic guards", "scan empty", "real DOCX extract endpoint"] }, null, 2));
  console.log(`PASS actual server upload endpoint, RSA auth boundary, unsupported-group guard, parser errors and DOCX extraction; report ${directory}/report.json`);
} finally {
  if (!child.killed) child.kill(); await exited;
  await fs.writeFile(path.join(directory, "server.log"), Buffer.concat(output));
}
