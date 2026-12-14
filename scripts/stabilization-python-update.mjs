import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
const out = path.resolve('artifacts/stabilization/2026-12-14');
const netrc = path.join(out, 'empty.netrc'); await fs.writeFile(netrc, '');
const env = { PIP_CONFIG_FILE: 'NUL', NETRC: netrc, PIP_KEYRING_PROVIDER: 'disabled', PIP_NO_INPUT: '1', PYTHON_DOTENV_DISABLED: '1' };
for (const key of ['SystemRoot', 'WINDIR', 'PATH', 'TEMP', 'TMP']) if (process.env[key]) env[key] = process.env[key];
const python = path.resolve('ai-service/.venv/Scripts/python.exe');
const args = ['-B', '-m', 'pip', '--disable-pip-version-check', 'install', '--only-binary=:all:', '--index-url', 'https://pypi.org/simple', '--no-cache-dir', '--upgrade',
  'anyio==4.14.2', 'certifi==2026.11.20', 'cryptography==50.0.0', 'pyasn1==0.6.5', 'urllib3==2.8.0', 'pip==26.3.1'];
const child = spawn(python, args, { env, windowsHide: true });
const chunks = []; child.stdout.on('data', b => chunks.push(b)); child.stderr.on('data', b => chunks.push(b));
const timer = setTimeout(() => child.kill(), 180000);
const code = await new Promise((resolve, reject) => { child.once('error', reject); child.once('close', resolve); }); clearTimeout(timer);
await fs.writeFile(path.join(out, 'python-security-update.log'), Buffer.concat(chunks));
console.log(JSON.stringify({ exitCode: code, scope: 'Existing project venv only; public binary wheels; no user pip config/keyring/netrc, no source builds' }));
if (code !== 0) process.exitCode = 1;
