// Reviewable source package only. Never deploys, changes Git or reads credentials.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { sourceManifest } from './stabilization-source-manifest.mjs';
const run = process.argv[2]; assert.match(run || '', /^final-verification-\d+$/);
const root = path.resolve('artifacts/stabilization/2026-12-14');
const verification = JSON.parse(await fs.readFile(path.join(root, run, 'report.json'), 'utf8'));
assert.equal(verification.status, 'Passed'); assert.equal(verification.sourceStable, true);
const source = await sourceManifest(); assert.equal(source.codeDigest, verification.codeDigest, 'Source changed after verification');
const hash = data => createHash('sha256').update(data).digest('hex');
const JSZip = createRequire(new URL('../server/package.json', import.meta.url))('jszip'), zip = new JSZip();
const out = path.join(root, `candidate-${Date.now()}`); await fs.mkdir(out);
const expected = new Map(), add = (name, bytes) => { zip.file(name, bytes); expected.set(name, hash(bytes)); };
for (const entry of source.files) { const bytes = await fs.readFile(entry.path); assert.equal(hash(bytes), entry.sha256); add(`source/${entry.path}`, bytes); }
const packages = JSON.parse(await fs.readFile(path.join(root, 'python-packages.json'), 'utf8'));
for (const p of packages) { assert.match(p.name, /^[A-Za-z0-9_.-]+$/); assert.match(p.version, /^[A-Za-z0-9_.+!-]+$/); }
const pythonConstraints = '# Exact local tested versions; constraints only, not new runtime dependencies.\n' + packages.filter(p => p.name.toLowerCase() !== 'pip').map(p => `${p.name}==${p.version}`).join('\n') + '\n';
await fs.writeFile(path.join(out, 'tested-python-constraints.txt'), pythonConstraints); add('release/tested-python-constraints.txt', Buffer.from(pythonConstraints));
const evidence = [];
for (const relative of [`${run}/report.json`, `${run}/source-before.json`, `${run}/source-after.json`, ...verification.results.map(r => `${run}/${r.log}`),
  'preservation-current.json', 'npm-audit-root-final.json', 'npm-audit-server-after.json', 'python-packages.json', 'python-advisories.json', 'scenario-traceability.json',
  'public-staging-1797265172880.json', 'quality-candidate/manifest.json']) {
  const bytes = await fs.readFile(path.join(root, relative)); evidence.push({ path: relative, sha256: hash(bytes), bytes: bytes.length }); add(`evidence/${relative}`, bytes);
}
const pythonVersion = execFileSync(path.resolve('ai-service/.venv/Scripts/python.exe'), ['-B', '-c', 'import sys;print(sys.version.split()[0])'], { encoding: 'utf8', windowsHide: true }).trim();
const manifest = { name: 'TamCamAI stabilization source candidate', createdAt: new Date().toISOString(), status: 'LOCAL VERIFIED / PROMOTION BLOCKED',
  head: source.head, codeDigest: source.codeDigest, sourceDigest: source.sourceDigest, sourceFiles: source.files, excluded: source.excluded, preservedMissingPaths: source.missing,
  verificationRun: run, evidence, testedRuntime: { node: process.version, python: pythonVersion, platform: process.platform, pythonPackages: packages },
  modelPolicy: 'GPT-4o retained; zero new live-provider quality claims',
  cloudMetadata: { productionBackendSha: '6d0bdb748630b58d22033e16dac4118192ad3837', stagingBackendSha: '3f41b4444cfabc58cf6fb13b94c7bf74b2f2075b', effectiveRulesIndexesIAMEnv: 'UNVERIFIED' },
  featureFlags: { sourceDefaults: { WORKSPACES_ENABLED: false, GROUP_CHAT_ENABLED: false, VITE_WORKSPACES_ENABLED: false, VITE_GROUP_CHAT_ENABLED: false }, actualCloudValues: 'NOT READ/UNVERIFIED' },
  gates: ['No deploy authorized', 'Verify effective Rules/index/IAM/config', 'Target-platform locked install/build and synthetic authenticated Staging E2E', 'Privacy intake/operator decision', 'Live-provider budget and human evaluation; self-review is not independent'],
  rollback: 'docs/TAMCAM_STABILIZATION_RELEASE_PLAN.md; preserve data, receipts/audit/retention; no Git reset',
  buildArtifact: 'envDir:false compilation only; NOT a configured deployment bundle', pythonConstraintsSha256: hash(Buffer.from(pythonConstraints)) };
const manifestBytes = Buffer.from(JSON.stringify(manifest, null, 2)); add('release/manifest.json', manifestBytes);
add('release/README.md', Buffer.from(`# Local source candidate\n\nLOCAL VERIFIED / PROMOTION BLOCKED. No deployment performed.\nCode digest: ${source.codeDigest}\n\nReview release/manifest.json and source/docs/TAMCAM_STABILIZATION_FINAL_REPORT.md. Source files, release inputs and evidence are separate directories. No runtime secrets included.\n\nBefore release: verify cloud Rules/index/IAM/config, approve synthetic staging scope and test locked dependencies on the target platform. Explicitly select Staging: .firebaserc defaults to Production. Group flags default off in source, actual cloud flags unverified.\n\nUse release/tested-python-constraints.txt with ai-service/requirements.txt (or requirements-dev.txt for tests) in a future clean install; constraints do not add unused packages. Npm lockfiles and vendor provenance are inside source/.\n\nBuild a separately configured Staging artifact after approval. The envDir:false verification build is compilation only. Never put backend keys in frontend config or automatically run historical live/provider/deployment scripts.\n\nRollback: source/docs/TAMCAM_STABILIZATION_RELEASE_PLAN.md. Preserve operation receipts, audit, retained chat and user data. Code/flag rollback cannot undo database writes or revoke Firestore grants.\n`));
const bytes = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 6 } });
const reread = await JSZip.loadAsync(bytes);
for (const [name, sha] of expected) assert.equal(hash(await reread.file(name).async('nodebuffer')), sha, name);
const after = await sourceManifest(); assert.equal(after.codeDigest, source.codeDigest); assert.equal(after.sourceDigest, source.sourceDigest);
await fs.writeFile(path.join(out, 'tamcam-stabilization-source.zip'), bytes);
await fs.writeFile(path.join(out, 'manifest.json'), manifestBytes);
await fs.writeFile(path.join(out, 'archive-verification.json'), JSON.stringify({ status: 'Passed', archiveSha256: hash(bytes), archiveBytes: bytes.length, verifiedEntries: expected.size,
  codeDigest: source.codeDigest, sourceDigest: source.sourceDigest, scope: 'SHA256 round-trip of every archive entry; source unchanged during packaging; no deployment' }, null, 2));
console.log(JSON.stringify({ candidate: out, archiveSha256: hash(bytes), sourceFiles: source.files.length, entriesVerified: expected.size, status: manifest.status }));
