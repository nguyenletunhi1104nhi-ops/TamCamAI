import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
const hash = value => createHash('sha256').update(value).digest('hex');
export async function sourceManifest() {
  const baseline = JSON.parse(await fs.readFile('artifacts/stabilization/2026-12-14/baseline/manifest-before.json', 'utf8'));
  const gitPaths = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], { encoding: 'utf8', windowsHide: true }).split('\0').filter(Boolean);
  const candidates = [...new Set([...baseline.paths.map(p => p.path), ...gitPaths, 'server/vendor/xlsx-0.20.3.tgz'])].sort();
  const files = [], excluded = [], missing = [];
  for (const file of candidates) {
    const parts = file.replaceAll('\\', '/').split('/'), base = parts.at(-1), extension = path.extname(base).toLowerCase();
    let reason = '';
    if (parts.some(p => ['.git', '.venv', 'node_modules', 'artifacts', '.firebase', 'dist', 'dist-ssr', 'build', 'DocEE-en', '__pycache__', '.aws', '.codex', '.agents'].includes(p) || p.endsWith('.local'))) reason = 'generated/dependency/local evidence';
    else if (/^\.env(?:\.|$)/i.test(base) && !/^\.env\.(?:example|sample|template)$/i.test(base)) reason = 'environment secrets not read';
    else if (/(credential|service[-_]?account|private[-_]?key|token\.local)/i.test(base) || ['.pem', '.key', '.p12', '.pfx'].includes(extension)) reason = 'credential-sensitive path not read';
    else if (['.docx', '.pdf'].includes(extension) && !file.startsWith('scripts/fixtures/')) reason = 'generated/reference document, not application input';
    if (reason) { excluded.push({ path: file, reason }); continue; }
    let buffer; try { buffer = await fs.readFile(file); } catch (error) { if (error.code === 'ENOENT') { missing.push(file); continue; } throw error; }
    if (['.js', '.jsx', '.mjs', '.cjs', '.ts', '.tsx', '.py', '.json', '.md', '.txt', '.html', '.yaml', '.yml'].includes(extension) || base.startsWith('.env.')) {
      const text = buffer.toString('utf8');
      // Report path only, never print a match. Firebase web config is public;
      // this guard targets secret-format provider keys and private key material.
      if (/\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{25,}/.test(text) || /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----[\r\n\\n]+[A-Za-z0-9+/=\r\n\\n]{100,}/.test(text)) throw Error(`Secret-format material requires review; path only: ${file}`);
    }
    files.push({ path: file, bytes: buffer.length, sha256: hash(buffer) });
  }
  const codeFiles = files.filter(f => !f.path.startsWith('docs/'));
  return { scope: 'Safe source/config/test/docs paths only; no credential reads, no generated artifacts or runtime env values',
    head: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8', windowsHide: true }).trim(),
    sourceDigest: hash(JSON.stringify(files)), codeDigest: hash(JSON.stringify(codeFiles)), files, excluded, missing };
}
if (process.argv.includes('--capture')) {
  const manifest = await sourceManifest();
  const file = `artifacts/stabilization/2026-12-14/source-${Date.now()}.json`;
  await fs.writeFile(file, JSON.stringify(manifest, null, 2)); console.log(JSON.stringify({ file, files: manifest.files.length, codeDigest: manifest.codeDigest, sourceDigest: manifest.sourceDigest }));
}
