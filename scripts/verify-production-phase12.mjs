// Deployment smoke only: new disposable identity, no task/event/document writes.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {initializeApp,deleteApp} from 'firebase/app';
import {getAuth,createUserWithEmailAndPassword,deleteUser} from 'firebase/auth';
import {chromium} from 'playwright-core';
import {localDateKey} from '../src/utils/taskState.js';
import {shiftDate} from '../src/utils/productivityContext.js';
const project='tamcam---ai',web='https://tamcam---ai.web.app',node='https://tamcamai.onrender.com',ai='https://tamcamai-1.onrender.com';
const directory=`artifacts/production-phase12-20261207.local/smoke-${Date.now()}`;await fs.mkdir(directory,{recursive:true});
const source=await fs.readFile('src/firebase/firebase.js','utf8'),apiKey=source.match(/apiKey:\s*"([^"]+)"/)[1];
const app=initializeApp({apiKey,projectId:project,authDomain:`${project}.firebaseapp.com`},`release-smoke-${randomUUID()}`);
const report={scope:'Production deployment smoke, disposable account only; no real-user data and no task/calendar/document writes',checks:[],cleanup:[]};
let user,token,browser,page;
async function check(name,condition,details={}){report.checks.push({name,...details,status:condition?'Passed':'Failed'});assert.ok(condition,name);}
async function api(url,body,auth=true){return fetch(url,{method:body?'POST':'GET',headers:{...(auth?{Authorization:`Bearer ${token}`} :{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(90000)});}
try{
 const email=`deploy-phase12-${randomUUID()}@tamcam-test.invalid`,password=`${randomUUID()}Aa1!`;
 user=(await createUserWithEmailAndPassword(getAuth(app),email,password)).user;token=await user.getIdToken();
 await fs.writeFile(`${directory}/identity.json`,JSON.stringify({uid:user.uid,email,createdAt:user.metadata.creationTime}),{mode:0o600});
 for(const [name,url]of [['Node',node+'/api/health'],['FastAPI',ai+'/health']]){const response=await api(url);await check(`${name} authenticated health`,response.ok,{httpStatus:response.status});}
 await check('Unauthenticated AI denied',(await api(ai+'/skills',undefined,false)).status===401);
 await check('Spoofed identity denied',(await api(ai+'/chat',{message:'hi',userId:'another-user'})).status===403);
 browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const context=await browser.newContext({viewport:{width:1440,height:1000},timezoneId:'Asia/Ho_Chi_Minh'});page=await context.newPage();page.setDefaultTimeout(45000);
 report.browserErrors=[];report.networkViolations=[];
 page.on('pageerror',error=>report.browserErrors.push(error.name));
 await page.route('**/*',route=>{const url=decodeURIComponent(route.request().url());if(url.includes('tamcam-ai-staging-20261206')||url.includes('tamcam-staging-')){report.networkViolations.push('Staging request blocked');return route.abort();}return route.continue();});
 await page.goto(web+'/login');await page.getByPlaceholder('Nhập email').fill(email);await page.getByPlaceholder('Nhập mật khẩu').fill(password);await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();await page.waitForURL(/\/(welcome|dashboard)$/);
 if(new URL(page.url()).pathname==='/welcome')await page.getByRole('slider',{name:'Kéo sang phải để bắt đầu',exact:true}).press('Enter');
 await page.waitForURL('**/dashboard');await check('Production browser login',true);
 await page.goto(web+'/chat');await page.getByRole('textbox',{name:'Soạn tin nhắn'}).waitFor();
 if(process.argv.includes('--calendar-notes')){
  const today=localDateKey(new Date(),'Asia/Ho_Chi_Minh');
  for(const [message,day,time]of [['Mai 9h sáng tôi có lịch thi bạn note lại cho tôi',shiftDate(today,1),'09:00'],['chiều nay 5h tôi có lịch kiểm tra',today,'17:00']]){
   const pending=page.waitForResponse(r=>r.url()===ai+'/chat'&&r.request().method()==='POST',{timeout:90000});
   await page.getByRole('textbox',{name:'Soạn tin nhắn'}).fill(message);await page.getByRole('button',{name:'Gửi tin nhắn',exact:true}).click();const data=await(await pending).json();
   await check(`Calendar note clarifies ${time}`,data.requiresClarification===true&&data.answer.includes(day)&&data.answer.includes(time)&&data.calendarDrafts?.length===0&&data.suggestedTasks?.length===0&&data.metadata?.llmCalled===false);
  }
  const pending=page.waitForResponse(r=>r.url()===ai+'/chat'&&r.request().method()==='POST',{timeout:90000});await page.getByRole('textbox',{name:'Soạn tin nhắn'}).fill('1 tiếng');await page.getByRole('button',{name:'Gửi tin nhắn',exact:true}).click();const data=await(await pending).json(),event=data.calendarDrafts?.[0];
  await check('Duration produces one correct proposal without confirmation or automatic task write',data.calendarDrafts?.length===1&&data.suggestedTasks?.length===0&&event.title==='Kiểm tra'&&event.startDate===today&&event.startTime==='17:00'&&event.endTime==='18:00'&&data.requiresConfirmation===true);
  await page.getByRole('article',{name:'Đề xuất: Tạo sự kiện lịch',exact:true}).last().waitFor();
 }else{
 const answer=page.waitForResponse(response=>response.url()===ai+'/chat'&&response.request().method()==='POST',{timeout:90000});
 await page.getByRole('textbox',{name:'Soạn tin nhắn'}).fill('Giải thích ngắn gọn overfitting là gì.');await page.getByRole('button',{name:'Gửi tin nhắn',exact:true}).click();
 const response=await answer,data=await response.json();
 await check('Actual Production GPT-4o browser response',response.ok&&data.metadata?.provider==='openai'&&/^gpt-4o(?:-|$)/.test(data.metadata?.model)&&data.metadata?.llmCalled===true&&Boolean((data.answer||data.reply||'').trim()),{provider:data.metadata?.provider,model:data.metadata?.model,processingMode:data.metadata?.processingMode});
 await check('Knowledge response proposes no writes',!(data.suggestedTasks?.length||data.structuredActions?.length));
 }
 for(const route of ['calendar','tasks','dashboard']){await page.goto(`${web}/${route}`);await page.waitForURL(`**/${route}`);await page.getByRole('link',{name:'Đăng xuất',exact:true}).count().catch(()=>0);await page.locator('.app-main').waitFor();}
 await check('Signed-in navigation survives reloads',new URL(page.url()).pathname==='/dashboard');
 await check('No staging network or browser script error',report.networkViolations.length===0&&report.browserErrors.length===0);
 await page.screenshot({path:`${directory}/production.png`,fullPage:true});report.status='Passed within deployment smoke scope';
}catch(error){report.status='Failed';report.errorType=error.name;report.errorMessage=error.message.replace(/sk-[A-Za-z0-9_-]+/g,'[redacted]').slice(0,500);process.exitCode=1;if(page)await page.screenshot({path:`${directory}/failure.png`,fullPage:true}).catch(()=>{});}
finally{
 if(browser)await browser.close();
 if(user){
  try{const db=`https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents`;
   // No feedback action is performed; the existing Production rules do not grant
   // client access to chatFeedback. Do not broaden rules for test cleanup.
   for(const collection of ['chatConversations','tasks','calendarEvents','documents']){
    const response=await api(db+':runQuery',{structuredQuery:{from:[{collectionId:collection}],where:{fieldFilter:{field:{fieldPath:'userId'},op:'EQUAL',value:{stringValue:user.uid}}}}});assert.ok(response.ok);
    const records=(await response.json()).map(row=>row.document).filter(Boolean);
    if(['tasks','calendarEvents','documents'].includes(collection))await check(`No ${collection} written`,records.length===0);
    for(const record of records){assert.equal(record.fields?.userId?.stringValue,user.uid);assert.ok(record.name.startsWith(`projects/${project}/databases/(default)/documents/${collection}/`));const removed=await fetch(`https://firestore.googleapis.com/v1/${record.name}`,{method:'DELETE',headers:{Authorization:`Bearer ${token}`},signal:AbortSignal.timeout(30000)});assert.ok(removed.ok);}
   }
   await deleteUser(user);report.cleanup.push({name:'Disposable Auth identity and its conversation records',status:'Passed'});
  }catch(error){report.cleanup.push({status:'Failed',errorType:error.name});report.status='Failed';process.exitCode=1;}
 }
 await deleteApp(app);await fs.writeFile(`${directory}/report.json`,JSON.stringify(report,null,2));console.log(JSON.stringify({status:report.status,checks:report.checks,cleanup:report.cleanup,output:directory}));
}
