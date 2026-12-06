import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
const directory = `artifacts/phase12.local/regression-${Date.now()}`;
await fs.mkdir(directory, { recursive: true });
async function run(name, executable, args, options = {}) {
  const result = await new Promise(resolve => {
    const child = spawn(executable, args, { cwd: process.cwd(), ...options, windowsHide: true });
    let output = "";
    child.stdout.on("data", data => { output += data; }); child.stderr.on("data", data => { output += data; });
    child.on("error", error => resolve({ name, status: "Failed", errorType: error.name }));
    child.on("close", code => resolve({ name, status: code === 0 ? "Passed" : "Failed", exitCode: code, output }));
  });
  if (result.output) { await fs.writeFile(`${directory}/${name}.log`, result.output); delete result.output; }
  console.log(`${result.status}: ${name}`);
  return result;
}
const build = await run("build", process.execPath, ["node_modules/vite/bin/vite.js", "build"]);
const nodeChecks = [
  ["quality-regression", "scripts/ai-quality-eval.mjs"],
  ["context-phase12", "scripts/phase12-context-test.mjs"],
  ["actual-file-extraction", "scripts/phase12-document-extraction.mjs"],
  ["request-lifecycle", "--experimental-vm-modules", "scripts/chat-request-lifecycle-test.mjs"],
  ["business", "scripts/ai-chat-business-test.mjs"],
  ["source-isolation", "scripts/rag-source-security-test.mjs"],
  ["action-execution", "scripts/ai-action-server-runtime-test.mjs"],
  ["calendar-actions", "scripts/ai-calendar-server-runtime-test.mjs"],
];
// Cap concurrency rather than starting many Vite/React/test processes at once.
const results = [build];
for (let i = 0; i < nodeChecks.length; i += 3) {
  results.push(...await Promise.all(nodeChecks.slice(i, i+3).map(([name, ...args]) => run(name, process.execPath, args,
    name === "quality-regression" ? { env: { ...process.env, AI_QUALITY_OUTPUT_DIR: `${directory}/quality` } } : {}))));
}
results.push(await run("backend", path.resolve("ai-service/.venv/Scripts/python.exe"),
  ["-X", "utf8", "-m", "unittest", "discover", "-s", "tests", "-q"], { cwd: path.resolve("ai-service"),
    env: {...process.env, PYTHON_DOTENV_DISABLED: "1", OPENAI_API_KEY: "", GROQ_API_KEY: "", GEMINI_API_KEY: "", AI_PROVIDER: "openai"} }));
if (build.status === "Passed") results.push(await run("security-build", process.execPath, ["scripts/ai-operational-security-test.mjs"]));
const report = { scope: "Local regression; real parsers and local RSA; AI/Firestore mocked where required. No staging E2E claim.",
  results, status: results.every(result => result.status === "Passed") ? "Passed" : "Failed" };
await fs.writeFile(`${directory}/report.json`, JSON.stringify(report, null, 2));
console.log(`Report: ${directory}/report.json`);
if (report.status !== "Passed") process.exitCode = 1;
