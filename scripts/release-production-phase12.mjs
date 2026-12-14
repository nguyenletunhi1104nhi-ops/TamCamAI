// Explicit Production release requested by the user. Never deploy Firestore rules.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
const project='tamcam---ai',checkout=path.resolve(process.env.PRODUCTION_CHECKOUT||'C:/Users/ADMIN/.codex/worktrees/staging-20261206/TamCamAI');
const directory=path.resolve(process.env.PRODUCTION_RELEASE_DIR||'artifacts/production-phase12-20261207.local');
const relativeDirectory=path.relative(process.cwd(),directory).replaceAll('\\','/');assert.ok(relativeDirectory.startsWith('artifacts/')&&relativeDirectory.endsWith('.local')&&!relativeDirectory.includes('..'));await fs.mkdir(directory,{recursive:true});
const out=path.join(directory,'web-build');
assert.ok(out.startsWith(directory+path.sep));
const commit=execFileSync('git',['rev-parse','HEAD'],{cwd:checkout}).toString().trim();
assert.equal(commit,process.env.PRODUCTION_COMMIT||'c2decbe881110400728eccbb7355a84f82390711','Only verified staging source may be released');
const configPath=path.join(directory,'firebase.json');
const config={hosting:{site:project,public:out,ignore:['**/.*','**/node_modules/**'],headers:[{regex:'^/[^.]*$|^/index\\.html$',headers:[{key:'Cache-Control',value:'no-cache, max-age=0, must-revalidate'}]}],rewrites:[{source:'**',destination:'/index.html'}]}};
await fs.writeFile(configPath,JSON.stringify(config,null,2));
async function run(name,args,env=process.env,cwd=process.cwd()){
 const child=spawn(process.execPath,args,{cwd,env,windowsHide:true,stdio:['ignore','pipe','pipe']});let output='';
 child.stdout.on('data',d=>output+=d);child.stderr.on('data',d=>output+=d);
 const code=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',resolve);});
 await fs.writeFile(path.join(directory,`${name}.log`),output);assert.equal(code,0,`${name} failed; release stopped`);
}
if(process.argv.includes('--prepare')){
 const require=createRequire(import.meta.url),cli=path.join(process.env.APPDATA,'npm/node_modules/firebase-tools/lib');
 const auth=require(path.join(cli,'auth.js')),account=auth.getGlobalDefaultAccount();
 const access=await auth.getAccessToken(account.tokens.refresh_token,['https://www.googleapis.com/auth/firebase']);
 const response=await fetch(`https://firebasehosting.googleapis.com/v1beta1/sites/${project}/releases?pageSize=1`,{headers:{Authorization:`Bearer ${access.access_token}`},signal:AbortSignal.timeout(30000)});
 assert.ok(response.ok,'Cannot capture Hosting rollback version');const latest=(await response.json()).releases?.[0];assert.ok(latest?.version?.name);
 const backup={project,commit,hostingRelease:latest.name,hostingVersion:latest.version.name,releaseTime:latest.releaseTime,
  previousNodeDeploy:process.env.PREVIOUS_NODE_DEPLOY||'dep-dcahqlss728c73903m4g',previousAiDeploy:process.env.PREVIOUS_AI_DEPLOY||'dep-dcahct4ipgvc73ad05ng'};
 await fs.writeFile(path.join(directory,'before.json'),JSON.stringify(backup,null,2));
 const env={...process.env,VITE_FIREBASE_CONFIG_JSON:'',VITE_API_BASE_URL:'https://tamcamai.onrender.com',VITE_AI_SERVICE_BASE_URL:'https://tamcamai-1.onrender.com'};
 await run('build',[path.join(checkout,'node_modules/vite/bin/vite.js'),'build','--outDir',out,'--emptyOutDir'],env,checkout);
 const files=(await fs.readdir(path.join(out,'assets'))).filter(f=>f.endsWith('.js'));
 const text=(await Promise.all(files.map(f=>fs.readFile(path.join(out,'assets',f),'utf8')))).join('\n');process.loadEnvFile('ai-service/.env');assert.ok(process.env.OPENAI_API_KEY);
 const checks={productionFirebase:text.includes('tamcam---ai.firebaseapp.com'),productionNode:text.includes('https://tamcamai.onrender.com'),productionAi:text.includes('https://tamcamai-1.onrender.com'),staging:text.includes('tamcam-ai-staging-20261206')||text.includes('tamcam-staging-'),providerKey:text.includes(process.env.OPENAI_API_KEY),privateKey:text.includes('BEGIN PRIVATE KEY')};
 await fs.writeFile(path.join(directory,'bundle-check.json'),JSON.stringify(checks,null,2));
 assert.ok(checks.productionFirebase&&checks.productionNode&&checks.productionAi&&!checks.staging&&!checks.providerKey&&!checks.privateKey,'Bundle checks failed');
 console.log(JSON.stringify({status:'Prepared',commit,rollbackCaptured:true,checks}));
}else if(process.argv.includes('--publish-hosting')){
 const live=JSON.parse(await fs.readFile(path.join(directory,'backend-live.json'),'utf8'));
 assert.equal(live.commit,commit);assert.equal(live.node,'live');assert.equal(live.ai,'live');
 const checks=JSON.parse(await fs.readFile(path.join(directory,'bundle-check.json'),'utf8'));
 assert.ok(checks.productionFirebase&&checks.productionNode&&checks.productionAi&&!checks.staging&&!checks.providerKey&&!checks.privateKey);
 await run('hosting-deploy',[path.join(process.env.APPDATA,'npm/node_modules/firebase-tools/lib/bin/firebase.js'),'deploy','--only','hosting','--project',project,'--config',configPath,'--non-interactive']);
 console.log(JSON.stringify({status:'Production Hosting deployed',commit,url:'https://tamcam---ai.web.app'}));
}else throw new Error('Explicit --prepare or --publish-hosting required');
