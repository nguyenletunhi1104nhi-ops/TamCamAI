// Least-privilege credential for the isolated staging Node backend only.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
assert.ok(process.argv.includes('--provision'),'Explicit --provision required');
const project='tamcam-ai-staging-20261206',accountId='tamcam-staging-node';
const email=`${accountId}@${project}.iam.gserviceaccount.com`;
const require=createRequire(import.meta.url),cli=path.join(process.env.APPDATA,'npm/node_modules/firebase-tools/lib');
const auth=require(path.join(cli,'auth.js')),account=auth.getGlobalDefaultAccount();
const access=await auth.getAccessToken(account.tokens.refresh_token,['https://www.googleapis.com/auth/cloud-platform','https://www.googleapis.com/auth/firebase']);
async function call(url,body,allowed=[200]){
 const response=await fetch(url,{method:body?'POST':'GET',headers:{Authorization:`Bearer ${access.access_token}`,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(30000)});
 const data=await response.json();assert.ok(allowed.includes(response.status),`Staging provisioning status ${response.status}: ${data.error?.status||''} ${data.error?.message||''}`);return data;
}
const base=`https://iam.googleapis.com/v1/projects/${project}/serviceAccounts`;
let service=await call(`${base}/${email}`,undefined,[200,404]);
if(service.error?.code===404)service=await call(base,{accountId,serviceAccount:{displayName:'TamCam staging Node — Firestore only'}});
assert.equal(service.email,email);
const policyBase=`https://cloudresourcemanager.googleapis.com/v1/projects/${project}`;
const policy=await call(`${policyBase}:getIamPolicy`,{options:{requestedPolicyVersion:3}});
const member=`serviceAccount:${email}`;
const granted=(policy.bindings||[]).filter(binding=>binding.members?.includes(member));
assert.ok(granted.every(binding=>binding.role==='roles/datastore.user'),'Unexpected broader role on staging identity');
if(!granted.length){const binding=policy.bindings.find(binding=>binding.role==='roles/datastore.user'&&!binding.condition);
 if(binding)binding.members.push(member);else policy.bindings.push({role:'roles/datastore.user',members:[member]});
 await call(`${policyBase}:setIamPolicy`,{policy});
}
const out=path.resolve('artifacts/staging-deploy.local');await fs.mkdir(out,{recursive:true});
const credentialPath=path.join(out,'firebase-render-staging.json');let credential;
try{credential=JSON.parse(await fs.readFile(credentialPath,'utf8'));}catch(error){if(error.code!=='ENOENT')throw error;}
if(!credential){const key=await call(`${base}/${email}/keys`,{privateKeyType:'TYPE_GOOGLE_CREDENTIALS_FILE',keyAlgorithm:'KEY_ALG_RSA_2048'});
 credential=JSON.parse(Buffer.from(key.privateKeyData,'base64').toString('utf8'));await fs.writeFile(credentialPath,JSON.stringify(credential),{mode:0o600});}
assert.equal(credential.project_id,project);assert.equal(credential.client_email,email);
console.log(JSON.stringify({project,serviceAccount:email,roles:['roles/datastore.user'],credentialPrepared:true,credentialDirectoryIgnored:true}));
