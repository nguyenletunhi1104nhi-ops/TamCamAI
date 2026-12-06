// Real isolated Firebase cloud + real OpenAI, local Node/FastAPI. Never Production.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import net from 'node:net';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {initializeApp, deleteApp} from 'firebase/app';
import {getAuth, createUserWithEmailAndPassword, deleteUser} from 'firebase/auth';

const project='tamcam-ai-staging-20261206';
assert.notEqual(project,'tamcam---ai');
process.loadEnvFile('ai-service/.env');
assert.ok(process.env.OPENAI_API_KEY,'Configured backend OpenAI key required');
assert.ok(!process.env.FIRESTORE_EMULATOR_HOST && !process.env.FIREBASE_AUTH_EMULATOR_HOST,'Cloud staging only');
const out=path.resolve(`artifacts/staging-phase12.local/run-${Date.now()}`);
await fs.mkdir(out,{recursive:true});
const config=JSON.parse(await fs.readFile('artifacts/staging-phase12.local/web-config.json','utf8'));
assert.equal(config.projectId,project);
const require=createRequire(import.meta.url), cliDir=path.join(process.env.APPDATA,'npm/node_modules/firebase-tools/lib');
const cliAuth=require(path.join(cliDir,'auth.js')), cliApi=require(path.join(cliDir,'api.js'));
const account=cliAuth.getGlobalDefaultAccount();
assert.ok(account?.tokens?.refresh_token);
const adc=path.join(out,'credential.local');
await fs.writeFile(adc,JSON.stringify({type:'authorized_user',client_id:cliApi.clientId(),client_secret:cliApi.clientSecret(),refresh_token:account.tokens.refresh_token}),{mode:0o600});
const children=[], apps=[], users=[], report={project,scope:'Local staging services + real Firebase cloud and OpenAI; no production writes',steps:[],cleanup:[]};
async function freePort(){const server=net.createServer();await new Promise((resolve,reject)=>{server.on('error',reject);server.listen(0,'127.0.0.1',resolve);});const port=server.address().port;await new Promise(resolve=>server.close(resolve));return port;}
function start(command,args,env,cwd,label){
  const child=spawn(command,args,{env,cwd,windowsHide:true,stdio:['ignore','pipe','pipe']});children.push(child);
  // Service logs can contain raw model content in future regressions. Keep only numeric/safe status observations here.
  const observe=data=>{for(const line of data.toString().split(/\r?\n/)){
    const access=line.match(/"(GET|POST|OPTIONS) (\/(?:chat|health)) HTTP\/[^\"]+" (\d{3})/);
    if(access)(report.serviceRequests??=[]).push({service:label,method:access[1],endpoint:access[2],status:Number(access[3])});
    if(process.argv.includes('--diagnose')&&label==='ai'&&(/P12HTTP (GET|POST|OPTIONS) \/(?:chat|health)?$/.test(line)||/^\s*File ".+", line \d+ in [\w<>]+\s*$/.test(line))){
      (report.diagnosticFrames??=[]).push(line.trim());
      fs.writeFile(path.join(out,'diagnostic.local.json'),JSON.stringify(report.diagnosticFrames)).catch(()=>{});
    }
  }};
  child.stdout.on('data',observe);child.stderr.on('data',observe);
  child.on('error',error=>{report.steps.push({label,status:'Failed',errorType:error.name});});
  return child;
}
async function ready(url,child){for(let i=0;i<60;i++){if(child.exitCode!==null)throw new Error('Staging service exited');try{if((await fetch(url,{signal:AbortSignal.timeout(1000)})).ok)return;}catch{}await new Promise(resolve=>setTimeout(resolve,500));}throw new Error('Staging readiness timeout');}
async function run(script,env,args=[]){const child=start(process.execPath,[script,...args],env,process.cwd(),script);await new Promise(resolve=>child.once('close',resolve));report.steps.push({script,status:child.exitCode===0?'Passed':'Failed',exitCode:child.exitCode});assert.equal(child.exitCode,0,`Staging runner failed: ${script}`);}
let db;
try{
  for(let i=0;i<2;i++){
    const app=initializeApp(config,`phase12-${randomUUID()}`);apps.push(app);
    const email=`tamcam.integration.${randomUUID()}@example.com`, password=`${randomUUID()}Aa1!`;
    const user=(await createUserWithEmailAndPassword(getAuth(app),email,password)).user;
    users.push({user,email,password});
  }
  report.steps.push({name:'Two isolated staging Auth accounts created',status:'Passed'});
  const nodePort=await freePort(),aiPort=await freePort(),webPort=await freePort();
  const env={...process.env,GOOGLE_APPLICATION_CREDENTIALS:adc,FIREBASE_PROJECT_ID:project,
    FIREBASE_SERVICE_ACCOUNT_JSON:'',FIREBASE_SERVICE_ACCOUNT_BASE64:'',FIREBASE_CLIENT_EMAIL:'',FIREBASE_PRIVATE_KEY:'',
    AI_PROVIDER:'openai',AI_SERVICE_BASE_URL:`http://127.0.0.1:${aiPort}`,AI_SERVICE_URL:`http://127.0.0.1:${aiPort}/analyze-document`,
    API_BASE_URL:`http://127.0.0.1:${nodePort}`,PORT:String(nodePort),REQUIRE_FIREBASE_AUTH:'true',
    RAG_EMBEDDING_PROVIDER:'openai-compatible',RAG_EMBEDDING_API_KEY:process.env.OPENAI_API_KEY,
    RAG_EMBEDDING_BASE_URL:'https://api.openai.com/v1',RAG_EMBEDDING_MODEL:'text-embedding-3-small',RAG_EMBEDDING_DIMENSIONS:'1536',RAG_VECTOR_STORE:'firestore-native',
    PHASE12_STAGING_PROJECT_ID:project,PHASE12_NODE_URL:`http://127.0.0.1:${nodePort}`,PHASE12_AI_URL:`http://127.0.0.1:${aiPort}`,
    PHASE12_RETAIN_TEST_DOCUMENTS:process.argv.includes('--browser')?'1':'0',
    PHASE12_TEST_UID:users[0].user.uid,PHASE12_ID_TOKEN:await users[0].user.getIdToken(),PHASE12_OTHER_TEST_UID:users[1].user.uid,PHASE12_OTHER_ID_TOKEN:await users[1].user.getIdToken(),
    FIREBASE_TEST_UID:users[0].user.uid,FIREBASE_TEST_EMAIL:users[0].email,FIREBASE_TEST_PASSWORD:users[0].password,
    VITE_FIREBASE_CONFIG_JSON:JSON.stringify(config),VITE_API_BASE_URL:`http://127.0.0.1:${nodePort}`,VITE_AI_SERVICE_BASE_URL:`http://127.0.0.1:${aiPort}`,
    INTEGRATION_WEB_URL:`http://127.0.0.1:${webPort}`,CLIENT_ORIGINS:`http://127.0.0.1:${webPort}`};
  env.PHASE12_IPV4_ONLY=process.argv.includes('--ipv4')?'1':'0';env.PHASE12_DIAGNOSE=process.argv.includes('--diagnose')?'1':'0';
  report.networkProfile=env.PHASE12_IPV4_ONLY==='1'?'IPv4-only test-host workaround; TLS/auth unchanged':'Host default dual stack';
  const aiArgs=process.argv.includes('--diagnose')||process.argv.includes('--ipv4')?['-u',path.resolve('scripts/phase12-fastapi-staging.py'),String(aiPort)]:['-m','uvicorn','app:app','--host','127.0.0.1','--port',String(aiPort)];
  const ai=start(path.resolve('ai-service/.venv/Scripts/python.exe'),aiArgs,env,path.resolve('ai-service'),'ai');
  const node=start(process.execPath,['index.js'],env,path.resolve('server'),'node');
  await Promise.all([ready(`${env.API_BASE_URL}/`,node),ready(`${env.AI_SERVICE_BASE_URL}/`,ai)]);
  // Real authentication readiness, not merely an unauthenticated root response.
  let authenticatedReady=false;
  for(let attempt=0;attempt<8;attempt++){
    const health=await fetch(`${env.AI_SERVICE_BASE_URL}/health`,{headers:{Authorization:`Bearer ${env.PHASE12_ID_TOKEN}`},signal:AbortSignal.timeout(8000)});
    if(health.ok){authenticatedReady=true;break;}
    assert.equal(health.status,503,'Auth readiness must not bypass token validation');
    await new Promise(resolve=>setTimeout(resolve,1000));
  }
  assert.ok(authenticatedReady,'Authenticated staging readiness failed');
  report.steps.push({name:'Staging services ready on loopback',status:'Passed'});
  if(!process.argv.includes('--browser-only')) await run('scripts/phase12-staging.mjs',env,['--run']);
  if(process.argv.includes('--browser')){
    const buildPath=path.join(out,'web-build');
    await run('node_modules/vite/bin/vite.js',env,['build','--outDir',buildPath]);
    const web=start(process.execPath,['node_modules/vite/bin/vite.js','preview','--outDir',buildPath,'--host','127.0.0.1','--port',String(webPort)],env,process.cwd(),'web');
    await ready(env.INTEGRATION_WEB_URL,web);
    await run('scripts/phase12-staging-browser.mjs',env);
  }
  process.env.GOOGLE_APPLICATION_CREDENTIALS=adc;process.env.FIREBASE_PROJECT_ID=project;
  process.env.FIREBASE_SERVICE_ACCOUNT_JSON='';process.env.FIREBASE_SERVICE_ACCOUNT_BASE64='';process.env.FIREBASE_CLIENT_EMAIL='';process.env.FIREBASE_PRIVATE_KEY='';
  db=(await import('../server/utils/serverFirebase.js')).getAdminFirestore();
  report.status='Passed within executed scope';
}catch(error){report.status='Failed';report.errorType=error.name;report.failure=error.code || 'staging-check-failed';process.exitCode=1;}
finally{
  for(const child of children)if(child.exitCode===null){const closed=new Promise(resolve=>child.once('close',resolve));child.kill();await closed;}
  // Every UID is from a new account created in this exact run, never supplied user data.
  if(!db){process.env.GOOGLE_APPLICATION_CREDENTIALS=adc;process.env.FIREBASE_PROJECT_ID=project;process.env.FIREBASE_SERVICE_ACCOUNT_JSON='';process.env.FIREBASE_SERVICE_ACCOUNT_BASE64='';process.env.FIREBASE_CLIENT_EMAIL='';process.env.FIREBASE_PRIVATE_KEY='';try{db=(await import('../server/utils/serverFirebase.js')).getAdminFirestore();}catch{}}
  for(const entry of users){
    try{if(db)for(const name of ['documentVectors','documents','tasks','calendarEvents','aiActionExecutions','aiActionLogs','chatConversations','chatFeedback']){
      const snapshots=await db.collection(name).where('userId','==',entry.user.uid).get();
      for(const item of snapshots.docs)await item.ref.delete();
    }
    await deleteUser(entry.user);report.cleanup.push({name:'Run-owned test account and records',status:'Passed'});
    }catch{report.cleanup.push({name:'Run-owned test account and records',status:'Failed'});process.exitCode=1;}
  }
  for(const app of apps)await deleteApp(app);
  await fs.rm(adc,{force:true});
  await fs.writeFile(path.join(out,'launcher-report.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify({project,status:report.status,steps:report.steps,cleanup:report.cleanup,report:out}));
}
