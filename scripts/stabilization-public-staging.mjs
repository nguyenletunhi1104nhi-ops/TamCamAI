// Read-only public HTTP checks. No token, cookie, .env, mutation or AI probe.
import fs from 'node:fs/promises';
const targets = [
  { service: 'hosting', url: 'https://tamcam-ai-staging-20261206.web.app/' },
  { service: 'node-root', url: 'https://tamcam-staging-api-20261206.onrender.com/' },
  { service: 'ai-root', url: 'https://tamcam-staging-ai-20261206.onrender.com/' },
  { service: 'ai-health-unauthenticated', url: 'https://tamcam-staging-ai-20261206.onrender.com/health' },
];
const checks = await Promise.all(targets.map(async target => {
  const attempts = [];
  for (let attempt = 0; attempt < 2; attempt++) {
    const start = performance.now();
    try {
      const response = await fetch(target.url, { redirect: 'error', signal: AbortSignal.timeout(25000), headers: { 'Cache-Control': 'no-cache' } });
      // No response body or authenticated data retained. This does not probe AI.
      attempts.push({ httpStatus: response.status, elapsedMs: Math.round(performance.now() - start) });
      await response.body?.cancel(); break;
    } catch (error) { attempts.push({ result: 'UNVERIFIED', error: error.name, code: error.cause?.code || '', elapsedMs: Math.round(performance.now() - start) }); }
  }
  return { ...target, attempts };
}));
const report = { checkedAt: new Date().toISOString(), scope: 'Public unauthenticated GET only; no Rules/IAM, synthetic writes or provider verification', checks,
  interpretation: '200 confirms public route response; 401/403 confirms an auth gate response only. Connection failure is not proof of staging outage.' };
const file = `artifacts/stabilization/2026-12-14/public-staging-${Date.now()}.json`;
await fs.writeFile(file, JSON.stringify(report, null, 2)); console.log(JSON.stringify({ file, checks }));
