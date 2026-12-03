// Use the existing Firebase CLI login and an ephemeral test account.
// Credentials live only in a temporary directory and child process environments.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { initializeApp, deleteApp } from "firebase/app";
import { getAuth, createUserWithEmailAndPassword, deleteUser } from "firebase/auth";

process.loadEnvFile("ai-service/.env");
assert.ok(process.env.OPENAI_API_KEY, "ai-service/.env needs OPENAI_API_KEY");
assert.ok(!process.env.FIRESTORE_EMULATOR_HOST && !process.env.FIREBASE_AUTH_EMULATOR_HOST, "Real services required");
const require = createRequire(import.meta.url);
const cliDir = process.env.FIREBASE_CLI_LIB || path.join(process.env.APPDATA || "", "npm/node_modules/firebase-tools/lib");
const cliAuth = require(path.join(cliDir, "auth.js"));
const cliApi = require(path.join(cliDir, "api.js"));
const account = cliAuth.getGlobalDefaultAccount();
assert.ok(account?.tokens?.refresh_token, "Run firebase login first");
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "tamcam-real-integration-"));
const credentialFile = path.join(tempDir, "adc.json");
const nodeLog = path.join(tempDir, "node.log");
const aiLog = path.join(tempDir, "ai.log");
const webLog = path.join(tempDir, "web.log");
const children = [];
const logStreams = [];
let app;
let user;

async function waitForIndexes() {
  const token = await cliAuth.getAccessToken(account.tokens.refresh_token, [
    "https://www.googleapis.com/auth/cloud-platform", "https://www.googleapis.com/auth/firebase",
  ]);
  const required = JSON.parse(fs.readFileSync("firestore.indexes.json", "utf8")).indexes;
  const groups = [...new Set(required.map((index) => index.collectionGroup))];
  const signature = (index) => JSON.stringify(index.fields.filter((field) => field.fieldPath !== "__name__"));
  for (let attempt = 0; attempt < 120; attempt++) {
    const inventories = await Promise.all(groups.map(async (group) => {
      const response = await fetch(`https://firestore.googleapis.com/v1/projects/tamcam---ai/databases/(default)/collectionGroups/${group}/indexes`, {
        headers: { Authorization: `Bearer ${token.access_token}` }, signal: AbortSignal.timeout(15000),
      });
      assert.ok(response.ok, "Cannot inspect Firestore indexes");
      return { group, indexes: (await response.json()).indexes || [] };
    }));
    const matches = required.map((wanted) => inventories.find((inventory) => inventory.group === wanted.collectionGroup)
      .indexes.find((index) => signature(index) === signature(wanted)));
    assert.ok(matches.every(Boolean), "Deploy firestore.indexes.json before running the integration check");
    if (matches.every((index) => index.state === "READY")) return;
    assert.ok(matches.every((index) => index.state !== "NEEDS_REPAIR"), "Firestore index needs repair");
    if (attempt === 0) console.log("Waiting for Firestore indexes to become READY...");
    await new Promise((resolve) => setTimeout(resolve, 5000));
  }
  throw new Error("Firestore indexes are still building; retry later");
}

async function freePort() {
  const server = net.createServer();
  await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
  const port = server.address().port;
  await new Promise((resolve) => server.close(resolve));
  return port;
}

function start(command, args, env, logFile, cwd = process.cwd()) {
  const log = fs.createWriteStream(logFile);
  logStreams.push(log);
  const child = spawn(command, args, { cwd, env, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
  child.stdout.pipe(log, { end: false });
  child.stderr.pipe(log, { end: false });
  children.push(child);
  return child;
}

async function ready(url, child) {
  for (let attempt = 0; attempt < 60; attempt++) {
    if (child.exitCode !== null) throw new Error(`Service exited before readiness at ${new URL(url).port}`);
    try { if ((await fetch(url, { signal: AbortSignal.timeout(1000) })).ok) return; } catch { /* Starting up. */ }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`Service did not become ready at ${new URL(url).port}`);
}

try {
  await waitForIndexes();
  fs.writeFileSync(credentialFile, JSON.stringify({
    type: "authorized_user", client_id: cliApi.clientId(), client_secret: cliApi.clientSecret(),
    refresh_token: account.tokens.refresh_token,
  }), { mode: 0o600 });
  const [nodePort, aiPort] = await Promise.all([freePort(), freePort()]);
  const webPort = process.env.INTEGRATION_BROWSER === "1" ? await freePort() : null;
  const env = {
    ...process.env,
    GOOGLE_APPLICATION_CREDENTIALS: credentialFile,
    FIREBASE_PROJECT_ID: "tamcam---ai",
    API_BASE_URL: `http://127.0.0.1:${nodePort}`,
    AI_SERVICE_BASE_URL: `http://127.0.0.1:${aiPort}`,
    AI_SERVICE_URL: `http://127.0.0.1:${aiPort}/analyze-document`,
    PORT: String(nodePort),
    REQUIRE_FIREBASE_AUTH: "true",
    AI_PROVIDER: "openai",
    RAG_EMBEDDING_PROVIDER: "openai-compatible",
    RAG_EMBEDDING_API_KEY: process.env.OPENAI_API_KEY,
    RAG_EMBEDDING_BASE_URL: "https://api.openai.com/v1",
    RAG_EMBEDDING_MODEL: "text-embedding-3-small",
    RAG_EMBEDDING_DIMENSIONS: "1536",
    RAG_VECTOR_STORE: "firestore-native",
    CLIENT_ORIGINS: [process.env.CLIENT_ORIGINS, webPort ? `http://127.0.0.1:${webPort}` : ""].filter(Boolean).join(","),
  };
  const projectSource = fs.readFileSync("src/firebase/firebase.js", "utf8");
  const apiKey = projectSource.match(/apiKey:\s*"([^"]+)"/)?.[1];
  assert.ok(apiKey, "Firebase web API key missing");
  app = initializeApp({ apiKey, projectId: env.FIREBASE_PROJECT_ID }, `integration-${randomUUID()}`);
  const email = `tamcam.integration.${randomUUID()}@example.com`;
  const password = `${randomUUID()}Aa1!`;
  user = (await createUserWithEmailAndPassword(getAuth(app), email, password)).user;
  env.FIREBASE_ID_TOKEN = await user.getIdToken();
  env.FIREBASE_TEST_UID = user.uid;
  env.FIREBASE_TEST_EMAIL = email;
  env.FIREBASE_TEST_PASSWORD = password;
  console.log(`Created temporary test account: ${user.uid}`);
  const ai = start(path.resolve("ai-service/.venv/Scripts/python.exe"), [
    "-m", "uvicorn", "app:app", "--host", "127.0.0.1", "--port", String(aiPort),
  ], env, aiLog, path.resolve("ai-service"));
  const node = start(process.execPath, ["server/index.js"], env, nodeLog);
  await Promise.all([ready(env.API_BASE_URL, node), ready(env.AI_SERVICE_BASE_URL, ai)]);
  console.log("Local backends ready; testing real OpenAI and Firebase services.");
  const test = spawn(process.execPath, ["scripts/real-service-integration.mjs"], {
    env, windowsHide: true, stdio: ["ignore", "pipe", "pipe"],
  });
  test.stdout.pipe(process.stdout);
  test.stderr.pipe(process.stderr);
  const code = await new Promise((resolve, reject) => { test.once("error", reject); test.once("close", resolve); });
  process.exitCode = code || 0;
  if (code === 0 && process.env.INTEGRATION_BROWSER === "1") {
    env.INTEGRATION_WEB_URL = `http://127.0.0.1:${webPort}`;
    env.VITE_API_BASE_URL = env.API_BASE_URL;
    env.VITE_AI_SERVICE_BASE_URL = env.AI_SERVICE_BASE_URL;
    const web = start(process.execPath, ["node_modules/vite/bin/vite.js", "--host", "127.0.0.1", "--port", String(webPort), "--strictPort"], env, webLog);
    await ready(env.INTEGRATION_WEB_URL, web);
    const ui = spawn(process.execPath, ["scripts/real-browser-integration.mjs"], { env, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    ui.stdout.pipe(process.stdout);
    ui.stderr.pipe(process.stderr);
    const uiCode = await new Promise((resolve, reject) => { ui.once("error", reject); ui.once("close", resolve); });
    process.exitCode = uiCode || 0;
  }
} catch (error) {
  console.error(`FAIL local integration: ${error.code || error.name}`);
  process.exitCode = 1;
} finally {
  for (const child of children) {
    if (child.exitCode === null) {
      const closed = new Promise((resolve) => child.once("close", resolve));
      child.kill();
      await closed;
    }
  }
  await Promise.all(logStreams.map((log) => new Promise((resolve) => log.end(resolve))));
  if (process.exitCode) {
    for (const file of [nodeLog, aiLog, webLog]) {
      if (!fs.existsSync(file)) continue;
      const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
      // Only diagnostic lines, with known credential values removed.
      const diagnostics = lines.filter((line) => /error|failed|401|403|500|index/i.test(line)).slice(-12);
      for (let line of diagnostics) {
        for (const secret of [process.env.OPENAI_API_KEY, account.tokens.refresh_token]) {
          if (secret) line = line.replaceAll(secret, "[redacted]");
        }
        console.error(line.slice(0, 500));
      }
    }
  }
  if (user) {
    try { await deleteUser(user); console.log("Deleted temporary Firebase Auth account."); }
    catch { console.error(`FAIL account cleanup: ${user.uid}`); process.exitCode = 1; }
  }
  if (app) await deleteApp(app);
  for (const file of [credentialFile, nodeLog, aiLog, webLog]) if (fs.existsSync(file)) fs.unlinkSync(file);
  fs.rmdirSync(tempDir);
}
