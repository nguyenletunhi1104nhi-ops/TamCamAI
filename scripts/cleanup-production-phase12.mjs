// Recovery for the one disposable account created by the recorded deployment smoke.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const project='tamcam---ai',started=1796627733855;
const directory='artifacts/production-phase12-20261207.local';
const require=createRequire(import.meta.url),cli=path.join(process.env.APPDATA,'npm/node_modules/firebase-tools/lib');
const auth=require(path.join(cli,'auth.js')),account=auth.getGlobalDefaultAccount();
const access=await auth.getAccessToken(account.tokens.refresh_token,['https://www.googleapis.com/auth/firebase','https://www.googleapis.com/auth/cloud-platform']);
async function call(url,body,method=body?'POST':'GET'){
 const response=await fetch(url,{method,headers:{Authorization:`Bearer ${access.access_token}`,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(30000)});
 const data=await response.json().catch(()=>({}));assert.ok(response.ok,`Recovery HTTP ${response.status} ${data.error?.status||data.error?.message||''}`);return data;
}
const release=await call(`https://firebaserules.googleapis.com/v1/projects/${project}/releases/cloud.firestore`);
const rules=await call(`https://firebaserules.googleapis.com/v1/${release.rulesetName}`);
const content=rules.source.files.find(file=>file.name.endsWith('.rules'))?.content||rules.source.files[0].content;
await fs.writeFile(`${directory}/deployed-firestore.rules`,content);
const local=await fs.readFile('firestore.rules','utf8');
const ruleAudit={sameAsRepository:content.replaceAll('\r\n','\n').trim()===local.replaceAll('\r\n','\n').trim(),sha256:createHash('sha256').update(content).digest('hex'),chatConversations:content.includes('chatConversations'),chatFeedback:content.includes('chatFeedback')};
await fs.writeFile(`${directory}/rules-audit.json`,JSON.stringify(ruleAudit,null,2));console.log(JSON.stringify({ruleAudit}));
const result=await call(`https://identitytoolkit.googleapis.com/v1/projects/${project}/accounts:query`,{expression:[{email:'deploy-phase12-'}],limit:'10',returnUserInfo:true});
// Filter returned rows locally too: never trust a server-side search filter for deletion scope.
const accounts=(result.userInfo||[]).filter(user=>/^deploy-phase12-[0-9a-f-]+@tamcam-test\.invalid$/.test(user.email||'')&&Number(user.createdAt)>=started&&Number(user.createdAt)<started+120000);
assert.equal(accounts.length,1,'Expected exactly the one named deployment account');
const user=accounts[0];assert.match(user.email,/^deploy-phase12-[0-9a-f-]+@tamcam-test\.invalid$/);assert.ok(Number(user.createdAt)>=started&&Number(user.createdAt)<started+120000,'Account must be from the exact recorded run');
const report={scope:'Only disposable identity matched by deployment marker and creation window',uid:user.localId,status:'Identified',collections:[]};
await fs.writeFile(`${directory}/cleanup-recovery.json`,JSON.stringify(report,null,2));
if(process.argv.includes('--clean')){
 const db=`https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents`;
 for(const collection of ['chatConversations','chatFeedback','tasks','calendarEvents','documents']){
  const rows=await call(db+':runQuery',{structuredQuery:{from:[{collectionId:collection}],where:{fieldFilter:{field:{fieldPath:'userId'},op:'EQUAL',value:{stringValue:user.localId}}}}});
  const records=rows.map(row=>row.document).filter(Boolean);
  if(['tasks','calendarEvents','documents'].includes(collection))assert.equal(records.length,0,'Deployment smoke must not write business records');
  for(const record of records){assert.equal(record.fields?.userId?.stringValue,user.localId);assert.ok(record.name.startsWith(`projects/${project}/databases/(default)/documents/${collection}/`));await call(`https://firestore.googleapis.com/v1/${record.name}`,undefined,'DELETE');}
  report.collections.push({collection,deleted:records.length});
 }
 await call(`https://identitytoolkit.googleapis.com/v1/projects/${project}/accounts:delete`,{localId:user.localId});
 const remaining=await call(`https://identitytoolkit.googleapis.com/v1/projects/${project}/accounts:query`,{expression:[{email:user.email}],limit:'1',returnUserInfo:true});
 assert.equal((remaining.userInfo||[]).length,0);report.status='Passed';report.authDeleted=true;
 await fs.writeFile(`${directory}/cleanup-recovery.json`,JSON.stringify(report,null,2));
}
console.log(JSON.stringify({status:report.status,collections:report.collections,authDeleted:report.authDeleted||false}));
