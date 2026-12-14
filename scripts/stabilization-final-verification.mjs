import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { sourceManifest } from './stabilization-source-manifest.mjs';
const out = path.resolve(`artifacts/stabilization/2026-12-14/final-verification-${Date.now()}`); await fs.mkdir(out, { recursive: true });
const before = await sourceManifest(); await fs.writeFile(path.join(out, 'source-before.json'), JSON.stringify(before, null, 2));
const env = { PYTHON_DOTENV_DISABLED: '1', NODE_ENV: 'test', AI_PROVIDER: 'openai', PIP_CONFIG_FILE: 'NUL' };
for (const key of ['SystemRoot', 'WINDIR', 'PATH', 'TEMP', 'TMP', 'COMSPEC', 'PATHEXT', 'USERPROFILE', 'HOMEDRIVE', 'HOMEPATH']) if (process.env[key]) env[key] = process.env[key];
const report = { codeDigest: before.codeDigest, scope: 'Local unit/component/parser/emulator/browser checks only; no live provider/cloud writes', status: 'Running', results: [] };
const save = () => fs.writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
async function run(name, command, args, cwd = process.cwd(), timeout = 240000) {
  const started = performance.now(), chunks = [];
  const child = spawn(command, args, { cwd, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  for (const stream of [child.stdout, child.stderr]) stream.on('data', b => chunks.push(b));
  let timedOut = false; const timer = setTimeout(() => { timedOut = true; child.kill(); }, timeout);
  const code = await new Promise(resolve => { child.once('error', e => { chunks.push(Buffer.from(e.message)); resolve(null); }); child.once('close', resolve); }); clearTimeout(timer);
  await fs.writeFile(path.join(out, `${name}.log`), Buffer.concat(chunks));
  report.results.push({ name, status: code === 0 && !timedOut ? 'Passed' : 'Failed', exitCode: code, timedOut, elapsedMs: Math.round(performance.now() - started), log: `${name}.log` });
  console.log(`${code === 0 ? 'PASS' : 'FAIL'} ${name}`); await save();
}
const node = process.execPath;
await Promise.all([
  run('regression', node, ['scripts/stabilization-regression.mjs']),
  run('emulators', node, ['scripts/stabilization-emulator-regression.mjs'], process.cwd(), 1200000),
  (async () => {
    await run('lint', node, ['node_modules/eslint/bin/eslint.js', '.']);
    await run('build', node, ['--input-type=module', '-e', `process.env.NODE_ENV='production';const {build}=await import('vite');await build({envDir:false,build:{outDir:${JSON.stringify(path.join(out, 'web-build'))},emptyOutDir:false}})`]);
    await run('fastapi', path.resolve('ai-service/.venv/Scripts/python.exe'), ['-B', '-X', 'utf8', '-m', 'unittest', 'discover', '-s', 'tests', '-q'], path.resolve('ai-service'));
    for (const name of ['ai-operational-security-test', 'ai-action-runtime-test', 'chat-refactor-smoke-test', 'document-upload-http-test', 'document-upload-server-test']) await run(name, node, [`scripts/${name}.mjs`]);
    for (const name of ['chat-reading-ux-test', 'rag-source-ui-test', 'ai-action-proposal-ui-test', 'personal-cache-browser-test', 'calendar-layout-browser-test']) await run(name, node, [`scripts/${name}.mjs`]);
  })(),
]);
const after = await sourceManifest(); await fs.writeFile(path.join(out, 'source-after.json'), JSON.stringify(after, null, 2));
report.finalCodeDigest = after.codeDigest; report.sourceStable = before.codeDigest === after.codeDigest;
report.status = report.sourceStable && report.results.every(r => r.status === 'Passed') ? 'Passed' : 'Failed';
await save(); console.log(JSON.stringify({ status: report.status, sourceStable: report.sourceStable, checks: report.results.length, report: path.join(out, 'report.json') }));
if (report.status !== 'Passed') process.exitCode = 1;
