// Explicit isolated test project only. No billing association or service-account keys.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import fs from "node:fs/promises";
const project = "tamcam-ai-staging-20261206";
assert.notEqual(project, "tamcam---ai");
const require = createRequire(import.meta.url);
const auth = require(path.join(process.env.APPDATA, "npm/node_modules/firebase-tools/lib/auth.js"));
const account = auth.getGlobalDefaultAccount();
const access = await auth.getAccessToken(account.tokens.refresh_token, ["https://www.googleapis.com/auth/cloud-platform", "https://www.googleapis.com/auth/firebase"]);
async function call(url, body, method = body ? "POST" : "GET", allowed = [200]) {
  const r = await fetch(url, { method, headers: { Authorization: `Bearer ${access.access_token}`, "Content-Type": "application/json", "x-goog-user-project": project },
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(30000) });
  const data = await r.json();
  if (!allowed.includes(r.status)) throw new Error(`Staging API status ${r.status}; code ${data.error?.status || 'unknown'} at ${new URL(url).pathname}: ${data.error?.message || ''}`);
  return { status: r.status, data };
}
try {
  if (process.argv.includes("--enable-apis")) {
    const result = await call(`https://serviceusage.googleapis.com/v1/projects/${project}/services:batchEnable`,
      { serviceIds: ["firestore.googleapis.com", "identitytoolkit.googleapis.com", "securetoken.googleapis.com", "firebaserules.googleapis.com"] });
    console.log(JSON.stringify({ project, operation: result.data.name, done: result.data.done === true }));
    for (let attempt = 0; result.data.name && !result.data.done && attempt < 12; attempt++) {
      await new Promise(resolve => setTimeout(resolve, 2000));
      const operation = await call(`https://serviceusage.googleapis.com/v1/${result.data.name}`);
      result.data = operation.data;
    }
    if (result.data.error) throw new Error(`Enable APIs failed: ${result.data.error.message}`);
    console.log(JSON.stringify({ project, apisDone: result.data.done === true }));
  }
  if (process.argv.includes('--web-config')) {
    const result = await call(`https://firebase.googleapis.com/v1beta1/projects/${project}/webApps/1:451072568916:web:103dd3743c2956469807c1/config`);
    await fs.mkdir('artifacts/staging-phase12.local', {recursive:true});
    await fs.writeFile('artifacts/staging-phase12.local/web-config.json',JSON.stringify(result.data,null,2));
    console.log(JSON.stringify({project,webConfigSaved:true}));
  }
  if (process.argv.includes("--enable-email-auth")) {
    const cliDir=path.join(process.env.APPDATA,'npm/node_modules/firebase-tools/lib');
    const {provisionFirebaseApp}=require(path.join(cliDir,'management/provisioning/provision.js'));
    const {ProviderMode}=require(path.join(cliDir,'management/provisioning/types.js'));
    await provisionFirebaseApp({project:{parent:{type:'existing_project',projectId:project}},
      app:{platform:'WEB',appId:'1:451072568916:web:103dd3743c2956469807c1'},
      features:{firebaseAuthInput:{emailAuthProviderMode:ProviderMode.PROVIDER_ENABLED}}});
    console.log(JSON.stringify({ project, emailPasswordAuth: "enabled" }));
  }
} catch (error) { console.error(error.message); process.exitCode = 1; }
