// Explicit local allowlist. Never run live/staging/provision/release scripts.
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
const directory = path.resolve(`artifacts/stabilization/2026-12-14/regression-${Date.now()}`);
await fs.mkdir(directory, { recursive: true });
const env = { PYTHON_DOTENV_DISABLED: "1", OPENAI_API_KEY: "", GROQ_API_KEY: "", GEMINI_API_KEY: "", GOOGLE_API_KEY: "", AI_PROVIDER: "openai",
  AI_QUALITY_OUTPUT_DIR: path.join(directory, "quality") };
for (const key of ["PATH", "Path", "SystemRoot", "WINDIR", "TEMP", "TMP", "USERPROFILE", "HOMEDRIVE", "HOMEPATH", "LANG"]) {
  if (process.env[key]) env[key] = process.env[key];
}
const vmTests = new Set(["welcome-navigation-test", "chat-request-lifecycle-test", "task-dashboard-sync-test", "calendar-interactions-test", "task-onboarding-test", "personal-cache-privacy-test", "personal-listener-isolation-test", "protected-account-scope-test"]);
const names = ["ai-quality-eval", "phase12-context-test", "phase12-document-extraction", "ai-chat-business-test", "ai-chat-provenance-test",
  "rag-source-security-test", "ai-action-server-runtime-test", "ai-calendar-server-runtime-test", "memory-context-test", "document-rag-test",
  "semantic-rag-eval", "api-reliability-test", "ai-action-proposals-test", "ai-action-review-ux-test", "internal-calendar-agent-test",
  "welcome-session-test", "welcome-navigation-test", "chat-request-lifecycle-test", "task-dashboard-sync-test", "calendar-interactions-test",
  "task-onboarding-test", "personal-cache-privacy-test", "document-parser-regression-test", "document-parser-security-test", "pure-refactor-parity-test", "personal-listener-isolation-test", "protected-account-scope-test"];
const results = [];
async function run(name) {
  const args = [...(vmTests.has(name) ? ["--experimental-vm-modules"] : []), `scripts/${name}.mjs`];
  const started = Date.now(); let timedOut = false;
  const chunks = [];
  const outcome = await new Promise(resolve => {
    const child = spawn(process.execPath, args, { env, cwd: process.cwd(), windowsHide: true });
    child.stdout.on("data", value => chunks.push(value)); child.stderr.on("data", value => chunks.push(value));
    const timer = setTimeout(() => { timedOut = true; child.kill(); }, 180000);
    child.once("error", error => { clearTimeout(timer); resolve({ exitCode: null, error: error.code }); });
    child.once("close", code => { clearTimeout(timer); resolve({ exitCode: code }); });
  });
  const output = Buffer.concat(chunks).toString("utf8"), evidence = path.join(directory, `${name}.log`);
  await fs.writeFile(evidence, output);
  const result = { name, ...outcome, status: timedOut ? "BLOCKED" : outcome.exitCode === 0 ? "PASSED" : "FAILED",
    command: [process.execPath, ...args], durationMs: Date.now() - started,
    scope: "Local/fixture/real parser according to suite; NOT cloud or live-provider quality", evidence,
    passGroupLines: output.split(/\r?\n/).filter(line => line.startsWith("PASS ")).length };
  results.push(result);
  await fs.writeFile(path.join(directory, "report.json"), JSON.stringify({ running: true, results }, null, 2));
  console.log(`${result.status} ${name}: ${result.durationMs}ms`);
}
for (let i = 0; i < names.length; i += 3) await Promise.all(names.slice(i, i + 3).map(run));
const report = { running: false, totalSuites: results.length, passed: results.filter(r => r.status === "PASSED").length,
  failed: results.filter(r => r.status === "FAILED").length, blocked: results.filter(r => r.status === "BLOCKED").length, results };
await fs.writeFile(path.join(directory, "report.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ directory, ...Object.fromEntries(Object.entries(report).filter(([key]) => key !== "results")) }));
if (report.failed || report.blocked) process.exitCode = 1;
