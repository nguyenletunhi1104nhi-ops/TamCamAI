// Public package names/versions only. No pip config, credentials or AI calls.
import fs from 'node:fs/promises';
const root = 'artifacts/stabilization/2026-12-14';
const packages = JSON.parse(await fs.readFile(`${root}/python-packages.json`, 'utf8'));
const report = { source: 'https://api.osv.dev/v1/querybatch', checkedAt: new Date().toISOString(), ecosystem: 'PyPI',
  scope: 'Installed local ai-service environment; not a cloud image scan', packages: packages.length, status: 'Running' };
try {
  const response = await fetch(report.source, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ queries: packages.map(p => ({ package: { name: p.name, ecosystem: 'PyPI' }, version: p.version })) }), signal: AbortSignal.timeout(45000) });
  if (!response.ok) throw Error(`Public advisory endpoint HTTP ${response.status}`);
  const raw = await response.json();
  if (!Array.isArray(raw.results) || raw.results.length !== packages.length) throw Error('Incomplete advisory response');
  await fs.writeFile(`${root}/python-osv-raw.json`, JSON.stringify(raw, null, 2));
  report.results = packages.map((p, i) => ({ ...p, vulnerabilities: raw.results[i].vulns || [] }));
  report.affectedPackages = report.results.filter(p => p.vulnerabilities.length).length;
  report.status = 'Completed';
} catch (error) { report.status = 'Blocked'; report.reason = error.message; process.exitCode = 2; }
await fs.writeFile(`${root}/python-advisories.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ status: report.status, packages: report.packages, affectedPackages: report.affectedPackages, reason: report.reason }));
