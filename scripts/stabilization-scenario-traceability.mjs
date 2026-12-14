// Reuses original scenario IDs and current approved applicability; no test runs
// or approval statuses are invented by compiling this cross-reference.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const root = 'artifacts/stabilization/2026-12-14';
const original = (await fs.readFile('docs/TAMCAM_PHASE13A_VERIFICATION_REPORT.md', 'utf8')).split('\n')
  .filter(line => /^\| [PWRA]\d{2} \|/.test(line)).map(line => line.split('|').map(x => x.trim()).slice(1, -1));
const previous = (await fs.readFile('docs/TAMCAM_TEST_VERIFICATION_REPORT.md', 'utf8')).split('\n')
  .filter(line => /^\| [PWRA]\d{2} \|/.test(line)).map(line => line.split('|').map(x => x.trim()).slice(1, -1));
assert.equal(original.length, 61); assert.equal(previous.length, 61);
const applicability = new Map(previous.map(row => [row[0], row[2]]));
const emulatorRun = process.argv[2];
if (emulatorRun) assert.match(emulatorRun, /^emulators-\d+$/);
const logs = emulatorRun ? ['workspace-emulator-test', 'group-chat-emulator-test', 'workspace-browser-test', 'group-chat-browser-test'].map(name => `${emulatorRun}/${name}.log`)
  : ['emulators-1797264089358/workspace-emulator-test.log', 'emulators-1797264089358/group-chat-emulator-test.log',
    'emulators-1797264089358/workspace-browser-test.log', 'emulators-1797264386703/group-chat-browser-test.log'];
const observed = [];
for (const log of logs) for (const line of (await fs.readFile(`${root}/${log}`, 'utf8')).split('\n').filter(line => line.startsWith('PASS '))) observed.push({ log, check: line.trim() });
const personal = {
  P01: 'Personal Rules 33 assertions + Workspace emulator personal separation; not full real login acceptance',
  P02: 'calendar-interactions + task-dashboard-sync component fixtures; Personal Rules calendar read/write scope',
  P03: 'rag-source-security fixture + source browser final; no live embedding/QA score',
  P04: 'chat-request-lifecycle fixture + Chat Chrome fixture; no live conversation quality score',
  P05: 'AI business + dashboard sync + bounded Firestore context: legacy completion dates and truthful totals',
  P06: 'personal-cache-privacy + cache-browser-1797264222860; account purge/reload, not all logout variants',
  P07: 'dashboard-sync-after-journal.log + actual Firestore action recovery; not cloud module acceptance',
  P08: 'P01/P08 Workspace emulator + 33 personal Rules assertions + bounded owned query integration',
  P09: 'Group unsupported-boundary fixtures + owned queries; malformed-record full policy adjudication still needs dedicated variants',
};
const rows = original.map(row => {
  const id = row[0], phase = applicability.get(id); assert.ok(phase, id);
  const hits = observed.filter(o => new RegExp(`(^|[^A-Z0-9])${id}([^A-Z0-9]|$)`).test(o.check));
  const unsupported = ['Phase13C', 'Future'].includes(phase);
  return { id, operation: row[7], expectedDecision: row[8], originalPhase: row[13], applicability: phase,
    localStatus: unsupported ? 'DEFERRED: positive scenario not implemented' : hits.length || personal[id] ? 'PARTIALLY VERIFIED: local variants only' : 'DEDICATED VARIANT EVIDENCE REQUIRED',
    observedChecks: hits, otherEvidence: personal[id] || '', cloudStatus: 'BLOCKED: no new authenticated cloud acceptance',
    remaining: unsupported ? 'Do not require positive tests for unimplemented capability; retain unsupported deny regression' : 'Original UI/backend/Rules variants and cloud conditions must be accepted separately; no whole-scenario PASS claim' };
});
const counts = {}; for (const row of rows) counts[row.applicability] = (counts[row.applicability] || 0) + 1;
assert.deepEqual(counts, { Regression: 9, Phase13B: 30, Future: 8, Phase13C: 14 });
await fs.writeFile(`${root}/scenario-traceability.json`, JSON.stringify({ source: 'Original Phase13A IDs + current classification, fresh logs only', counts, rows }, null, 2));
const escape = s => s.replaceAll('|', '/');
const table = rows.map(r => `| ${r.id} | ${escape(r.operation)} | ${r.applicability} | ${r.localStatus} | ${escape(r.observedChecks.map(h => h.check).join('; ') || r.otherEvidence || 'Chưa có check riêng trong lượt mới')} |`).join('\n');
await fs.writeFile('docs/TAMCAM_STABILIZATION_SCENARIO_TRACEABILITY.md', `# Đối chiếu 61 tình huống Phase 13A\n\n14/12/2026. Giữ nguyên IDs, operation và phân loại hiện hành: 30 Phase13B, 14 Phase13C, 9 Regression, 8 Future. **Không tuyên bố 61 tình huống đã đạt.** Bảng này tổng hợp các variant có bằng chứng mới; scenario gốc thường còn nhiều điều kiện UI/backend/Rules và cloud.\n\nStaging-only là chiều môi trường: 0 scenario có primary classification Staging-only; điều kiện cloud của capability đã có vẫn chưa nghiệm thu. Không yêu cầu positive Group AI, owner transfer, original binary hay reminder job khi chưa triển khai. Các guard từ chối vẫn phải đạt.\n\nRaw logs ở ${root}; JSON đầy đủ gồm expected decision gốc, original phase, đường dẫn log và giới hạn: scenario-traceability.json. Dòng không có ID rõ trong tên check không được tự tính là whole-scenario pass.\n\n| ID | Operation gốc | Phạm vi hiện hành | Kết quả local | Bằng chứng/giới hạn |\n|---|---|---|---|---|\n${table}\n\nToàn bộ điều kiện authenticated cloud vẫn BLOCKED trong đợt này; emulator không chứng nhận deployed Rules/IAM/index. Một số ID có thể chỉ có guard hoặc một variant, không đại diện toàn operation gốc.\n`);
console.log(JSON.stringify({ scenarios: rows.length, counts, withExplicitNamedChecks: rows.filter(r => r.observedChecks.length).length, wholeScenarioApprovals: 0 }));
