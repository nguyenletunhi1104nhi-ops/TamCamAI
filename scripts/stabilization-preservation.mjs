import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
const root = 'artifacts/stabilization/2026-12-14';
const manifest = JSON.parse(await fs.readFile(`${root}/baseline/manifest-before.json`, 'utf8'));
const allowed = new Set([
  'eslint.config.js', 'package.json', 'package-lock.json', 'server/package.json', 'server/package-lock.json',
  'server/index.js', 'server/utils/aiActionFirestoreDeps.js', 'server/utils/aiActionServerRuntime.js',
  'server/utils/contextBuilder.js', 'server/utils/memoryService.js', 'server/utils/extractTasks.js',
  'src/pages/Chat/Chat.jsx', 'src/pages/Settings/Settings.jsx', 'src/pages/GroupChat/GroupChat.jsx', 'src/pages/GroupChat/GroupChat.css',
  'scripts/task-onboarding-test.mjs', 'scripts/phase12-document-extraction.mjs', 'scripts/rag-source-security-test.mjs',
  'scripts/group-chat-browser-test.mjs', 'scripts/task-dashboard-sync-test.mjs', 'scripts/memory-context-test.mjs',
  'scripts/chat-reading-ux-test.mjs', 'scripts/chat-request-lifecycle-test.mjs', 'src/pages/Chat/components/ConversationManager.jsx',
  'scripts/workspace-emulator-test.mjs',
  'scripts/group-chat-emulator-test.mjs',
  'scripts/workspace-browser-test.mjs', 'src/hooks/useUserTasks.js', 'src/hooks/useUserCalendarEvents.js',
  'src/routes/ProtectedRoute.jsx',
  'ai-service/app.py', 'ai-service/requirements.txt',
]);
const hash = buffer => createHash('sha256').update(buffer).digest('hex');
const report = { scope: 'Every original safe source path in immutable snapshot; excludes credentials/generated paths as recorded in baseline', unchanged: 0, preservedDeletions: [], changed: [], unexpected: [] };
for (const entry of manifest.paths) {
  let buffer; try { buffer = await fs.readFile(entry.path); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  if (!entry.exists && !buffer) { report.preservedDeletions.push(entry.path); continue; }
  if (!entry.exists || !buffer) { report.unexpected.push({ path: entry.path, reason: 'Original existence changed' }); continue; }
  const sha256 = hash(buffer);
  if (sha256 === entry.sha256) report.unchanged++;
  else { const change = { path: entry.path, before: entry.sha256, after: sha256 }; report.changed.push(change); if (!allowed.has(entry.path)) report.unexpected.push(change); }
}
report.status = report.unexpected.length ? 'Failed' : 'Passed';
await fs.writeFile(`${root}/preservation-current.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report)); assert.equal(report.status, 'Passed');
