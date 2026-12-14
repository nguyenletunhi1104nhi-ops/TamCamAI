// Cached local emulators only. Never loads .env or CLI credentials; never deploys.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import net from 'node:net';
import { spawn } from 'node:child_process';

const root = process.cwd();
const out = path.resolve(`artifacts/stabilization/2026-12-14/emulators-${Date.now()}`);
await fs.mkdir(out, { recursive: true });
const env = Object.fromEntries(['SystemRoot', 'WINDIR', 'PATH', 'TEMP', 'TMP', 'COMSPEC', 'PATHEXT'].filter(k => process.env[k]).map(k => [k, process.env[k]]));
Object.assign(env, { NODE_ENV: 'test', PYTHON_DOTENV_DISABLED: '1', FIREBASE_CLI_DISABLE_UPDATE_CHECK: 'true', FIREBASE_ANALYTICS_DISABLED: 'true', GOOGLE_CLOUD_PROJECT: 'demo-tamcam-stabilization' });
const children = new Set();
const report = { scope: 'Synthetic demo projects; installed local Firestore/Auth emulators; not cloud or live provider', status: 'Running', steps: [] };
const save = () => fs.writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
async function freePort() {
  const server = net.createServer();
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve)); return port;
}
function start(command, args, label, extra = {}) {
  const child = spawn(command, args, { cwd: root, env: { ...env, ...extra }, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  children.add(child);
  const pending = [];
  for (const stream of [child.stdout, child.stderr]) stream.on('data', data => pending.push(fs.appendFile(path.join(out, `${label}.log`), data)));
  child.done = new Promise(resolve => { child.once('error', error => { child.spawnError = error.message; }); child.once('close', async code => { children.delete(child); await Promise.all(pending); resolve(code); }); });
  return child;
}
async function ready(url, child) {
  for (let i = 0; i < 120; i++) {
    if (child.exitCode !== null || child.spawnError) throw Error(`Emulator exited: ${child.spawnError || child.exitCode}`);
    try { if ((await fetch(url, { signal: AbortSignal.timeout(1000) })).ok) return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  throw Error('Local emulator readiness timed out');
}
try {
  const java = path.resolve('artifacts/toolchain.local/jdk-21.0.13.1+2-jre/bin/java.exe');
  const jar = path.resolve('artifacts/toolchain.local/emulators/cloud-firestore-emulator-v1.21.0.jar');
  const cli = 'C:/Users/ADMIN/AppData/Roaming/npm/node_modules/firebase-tools/lib';
  for (const file of [java, jar, path.join(cli, 'emulator/auth/server.js')]) await fs.access(file);
  const firestorePort = await freePort(), authPort = await freePort();
  env.FIRESTORE_EMULATOR_HOST = `127.0.0.1:${firestorePort}`;
  env.FIREBASE_AUTH_EMULATOR_HOST = `127.0.0.1:${authPort}`;
  report.addresses = { firestore: env.FIRESTORE_EMULATOR_HOST, auth: env.FIREBASE_AUTH_EMULATOR_HOST };
  const firestore = start(java, ['-Xmx512m', '-jar', jar, '--host=127.0.0.1', `--port=${firestorePort}`, '--project_id=demo-tamcam-stabilization', '--single_project_mode=false'], 'firestore');
  const auth = start(process.execPath, ['scripts/fixtures/stabilization-auth-emulator.cjs', cli, String(authPort)], 'auth');
  await Promise.all([ready(`http://${env.FIRESTORE_EMULATOR_HOST}/`, firestore), ready(`http://${env.FIREBASE_AUTH_EMULATOR_HOST}/`, auth)]);
  const allSuites = ['phase12-firestore-rules', 'workspace-emulator-test', 'group-chat-emulator-test', 'workspace-browser-test', 'group-chat-browser-test', 'ai-action-recovery-emulator-test', 'bounded-firestore-emulator-test', 'conversation-history-emulator-test'];
  const requested = process.argv.slice(2);
  assert.ok(requested.every(name => allSuites.includes(name)), 'Only the local suite allowlist may be selected');
  for (const name of requested.length ? requested : allSuites) {
    const started = Date.now();
    const child = start(process.execPath, [`scripts/${name}.mjs`], name);
    const timer = setTimeout(() => { child.timedOut = true; child.kill(); }, 240000);
    const code = await child.done; clearTimeout(timer);
    report.steps.push({ name, status: code === 0 ? 'Passed' : 'Failed', code, timedOut: !!child.timedOut, elapsedMs: Date.now() - started });
    console.log(`${code === 0 ? 'PASS' : 'FAIL'} ${name}`); await save();
  }
  report.status = report.steps.every(s => s.status === 'Passed') ? 'Passed' : 'Failed';
  assert.equal(report.status, 'Passed');
} catch (error) { report.status = 'Failed'; report.error = error.message; process.exitCode = 1; }
finally {
  for (const child of children) child.kill();
  await Promise.all([...children].map(child => child.done));
  await save(); console.log(JSON.stringify({ status: report.status, report: path.join(out, 'report.json') }));
}
