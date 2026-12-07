import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {initializeApp,deleteApp} from 'firebase/app';
import {getAuth,createUserWithEmailAndPassword,deleteUser} from 'firebase/auth';
const project='tamcam-ai-staging-20261206';
const config=JSON.parse(await fs.readFile('artifacts/staging-phase12.local/web-config.json','utf8'));assert.equal(config.projectId,project);
const credential=JSON.parse(await fs.readFile('artifacts/staging-deploy.local/firebase-render-staging.json','utf8'));assert.equal(credential.project_id,project);
const out=`artifacts/staging-deploy.local/verify-${Date.now()}`;await fs.mkdir(out,{recursive:true});
const apps=[],users=[],report={project,scope:'Public Firebase Hosting + both public Render staging backends; synthetic disposable accounts',steps:[],cleanup:[]};
process.env.FIREBASE_PROJECT_ID=project;process.env.FIREBASE_SERVICE_ACCOUNT_JSON=JSON.stringify(credential);
process.env.FIREBASE_SERVICE_ACCOUNT_BASE64='';process.env.FIREBASE_CLIENT_EMAIL='';process.env.FIREBASE_PRIVATE_KEY='';
const {getAdminFirestore}=await import('../server/utils/serverFirebase.js');const db=getAdminFirestore();
async function run(script,env,args=[]){const child=spawn(process.execPath,[script,...args],{env,windowsHide:true,stdio:['ignore','pipe','pipe']});let output='';child.stdout.on('data',d=>output+=d);child.stderr.on('data',d=>output+=d);const code=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',resolve);});await fs.writeFile(`${out}/${script.split('/').pop()}.log`,output);report.steps.push({script,status:code===0?'Passed':'Failed'});assert.equal(code,0);}
try{
 for(let i=0;i<2;i++){const app=initializeApp(config,`deployed-staging-${randomUUID()}`);apps.push(app);const email=`tamcam.integration.${randomUUID()}@example.com`,password=`${randomUUID()}Aa1!`;const user=(await createUserWithEmailAndPassword(getAuth(app),email,password)).user;users.push({user,email,password});}
 const env={...process.env,PHASE12_STAGING_PROJECT_ID:project,PHASE12_NODE_URL:'https://tamcam-staging-api-20261206.onrender.com',PHASE12_AI_URL:'https://tamcam-staging-ai-20261206.onrender.com',
  PHASE12_TEST_UID:users[0].user.uid,PHASE12_ID_TOKEN:await users[0].user.getIdToken(),PHASE12_OTHER_TEST_UID:users[1].user.uid,PHASE12_OTHER_ID_TOKEN:await users[1].user.getIdToken(),PHASE12_RETAIN_TEST_DOCUMENTS:'1',
  FIREBASE_TEST_UID:users[0].user.uid,FIREBASE_TEST_EMAIL:users[0].email,FIREBASE_TEST_PASSWORD:users[0].password,INTEGRATION_WEB_URL:'https://tamcam-ai-staging-20261206.web.app',PHASE12_PUBLIC_STAGING:'1'};
 if(!process.argv.includes('--browser-only'))await run('scripts/phase12-staging.mjs',env,['--run']);
 await run(process.argv.includes('--calendar-notes')?'scripts/calendar-note-staging-browser.mjs':'scripts/phase12-staging-browser.mjs',env);report.status='Passed within executed public staging scope';
}catch(error){report.status='Failed';report.errorType=error.name;process.exitCode=1;}
finally{
 for(const {user}of users){try{for(const name of ['documentVectors','documents','tasks','calendarEvents','aiActionExecutions','aiActionLogs','chatConversations','chatFeedback']){const records=await db.collection(name).where('userId','==',user.uid).get();for(const record of records.docs)await record.ref.delete();}await deleteUser(user);report.cleanup.push({status:'Passed'});}catch{report.cleanup.push({status:'Failed'});process.exitCode=1;}}
 for(const app of apps)await deleteApp(app);await fs.writeFile(`${out}/report.json`,JSON.stringify(report,null,2));console.log(JSON.stringify({...report,output:out}));await db.terminate();
}
