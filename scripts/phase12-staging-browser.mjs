import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {chromium} from 'playwright-core';
import {getAdminFirestore} from '../server/utils/serverFirebase.js';
const project=process.env.FIREBASE_PROJECT_ID,uid=process.env.FIREBASE_TEST_UID;
assert.equal(project,'tamcam-ai-staging-20261206');assert.ok(uid&&process.env.FIREBASE_TEST_EMAIL?.startsWith('tamcam.integration.'));
const base=process.env.INTEGRATION_WEB_URL;
if(process.env.PHASE12_PUBLIC_STAGING==='1')assert.equal(base,'https://tamcam-ai-staging-20261206.web.app');
else assert.equal(new URL(base).hostname,'127.0.0.1');
const db=getAdminFirestore(),marker=`P12UI-${randomUUID().slice(0,8)}`;
const out=`artifacts/staging-phase12.local/browser-${Date.now()}`;await fs.mkdir(out,{recursive:true});
const report={project,scope:'Real isolated staging browser/API/Firestore; no mocked services',steps:[],networkViolations:[]};
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_EXECUTABLE_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
const context=await browser.newContext({viewport:{width:1440,height:1000},timezoneId:'Asia/Ho_Chi_Minh'}),page=await context.newPage();
report.browserErrors=[];
report.apiTimings=[];report.requestFailures=[];report.consoleErrors=[];const startedAt=Date.now();
const serviceHosts=new Set(['127.0.0.1',new URL(base).hostname,new URL(process.env.PHASE12_AI_URL).hostname,new URL(process.env.PHASE12_NODE_URL).hostname]);
page.on('request',request=>{const url=new URL(request.url());if(serviceHosts.has(url.hostname)&&request.method()==='POST')report.apiTimings.push({event:'request',endpoint:url.pathname,port:url.port,elapsedMs:Date.now()-startedAt});});
page.on('response',response=>{const url=new URL(response.url());if(serviceHosts.has(url.hostname)&&(url.pathname==='/chat'||url.pathname.startsWith('/api/')))report.apiTimings.push({event:'response',method:response.request().method(),endpoint:url.pathname,port:url.port,status:response.status(),elapsedMs:Date.now()-startedAt});});
page.on('requestfailed',request=>{const url=new URL(request.url());if(serviceHosts.has(url.hostname))report.requestFailures.push({endpoint:url.pathname,port:url.port,error:request.failure()?.errorText});});
page.on('console',message=>{if(message.type()==='error')report.consoleErrors.push(message.text().replace(/sk-[A-Za-z0-9_-]+/g,'[redacted]').slice(0,350));});
page.on('pageerror',error=>report.browserErrors.push(error.message.replace(/sk-[A-Za-z0-9_-]+/g,'[redacted]').slice(0,400)));
page.setDefaultTimeout(45000);page.setDefaultNavigationTimeout(30000);
await page.route('**/*',route=>{
 const raw=decodeURIComponent(route.request().url());
 if(raw.includes('projects/tamcam---ai/')||/tamcamai(?:-1)?\.onrender\.com/.test(raw)){
  report.networkViolations.push('Production endpoint blocked');return route.abort();
 }
 return route.continue();
});
const pass=name=>{report.steps.push({name,status:'Passed'});report.currentStep=name;};
const tasks=async()=>{const snapshot=await db.collection('tasks').where('userId','==',uid).get();return snapshot.docs.map(doc=>({id:doc.id,...doc.data()}));};
async function send(message){await page.getByRole('textbox',{name:'Soạn tin nhắn'}).fill(message);await page.getByRole('button',{name:'Gửi tin nhắn',exact:true}).click();}
try{
 report.currentStep='Login';
 await page.goto(`${base}/login`);await page.getByPlaceholder('Nhập email').fill(process.env.FIREBASE_TEST_EMAIL);
 await page.getByPlaceholder('Nhập mật khẩu').fill(process.env.FIREBASE_TEST_PASSWORD);
 await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();await page.waitForURL(/\/(welcome|dashboard)$/);
 if(new URL(page.url()).pathname==='/welcome')await page.getByRole('slider',{name:'Kéo sang phải để bắt đầu',exact:true}).press('Enter');
 await page.waitForURL('**/dashboard');assert.equal((await tasks()).length,0);pass('Actual staging login and empty task data');
 report.currentStep='Backend connectivity readiness before opening Chat';
 const connectivityTimeout=process.env.PHASE12_PUBLIC_STAGING==='1'?60000:5000;
 const readiness=await fetch(process.env.PHASE12_AI_URL+'/',{signal:AbortSignal.timeout(connectivityTimeout)});await readiness.text();
 report.aiConnectivity={node:readiness.status};
 report.aiConnectivity.browser=await page.evaluate(async({url,timeout})=>{try{const response=await fetch(url+'/',{signal:AbortSignal.timeout(timeout)});await response.text();return response.status;}catch(error){return error.name;}},{url:process.env.PHASE12_AI_URL,timeout:connectivityTimeout});
 assert.equal(report.aiConnectivity.browser,200,'Browser must reach the actual FastAPI instance before paid QA');
 await page.goto(`${base}/chat`);await page.getByRole('textbox',{name:'Soạn tin nhắn'}).waitFor();
 await page.getByRole('textbox',{name:'Soạn tin nhắn'}).fill('Theo tài liệu');
 await page.getByRole('button',{name:'Gửi tin nhắn',exact:true}).click({trial:true});
 await page.getByRole('textbox',{name:'Soạn tin nhắn'}).fill('');
 const documents=await db.collection('documents').where('userId','==',uid).get();
 if(documents.empty){
   const indexed=page.waitForResponse(response=>response.url().endsWith('/api/documents/reindex')&&response.request().method()==='POST',{timeout:90000});
   await page.locator('input[type="file"]').setInputFiles('scripts/fixtures/phase12-documents/assignment-v1.txt');
   assert.equal((await(await indexed).json()).retrievalMode,'semantic');
   pass('Real browser file upload, Firestore persistence and semantic embedding');
 }
 const qa=page.waitForResponse(response=>response.url().endsWith('/chat')&&response.request().method()==='POST',{timeout:90000});
 await send('Theo tài liệu, hạn nộp báo cáo cuối kỳ là ngày nào?');
 const result=await(await qa).json();assert.match(result.answer||result.reply,/15\/12\/2026/);
 assert.ok(result.sources?.length);assert.equal(result.metadata.provider,'openai');
 assert.match(result.metadata.model,/^gpt-4o(?:-|$)/);report.modelEvidence={provider:result.metadata.provider,model:result.metadata.model,llmCalled:result.metadata.llmCalled};
 assert.equal(result.metadata.llmCalled,true);pass('Browser question retrieves real ingested document and calls GPT-4o');
 const preview=page.waitForResponse(response=>response.url().endsWith('/api/documents/source')&&response.request().method()==='POST');
 await page.getByRole('button',{name:/\[S1\].*\.txt/}).last().click();
 const canonical=await(await preview).json();assert.match(canonical.source.excerpt,/15\/12\/2026/);
 await page.getByText(canonical.source.excerpt,{exact:true}).waitFor();
 pass('Source Preview UI opens canonical excerpt under real authorization');
 await send(`Tạo đúng một công việc tên ${marker}-reject`);
 const proposals=page.getByRole('article',{name:'Đề xuất: Tạo công việc',exact:true});
 await proposals.last().getByRole('button',{name:'Từ chối',exact:true}).click();assert.equal((await tasks()).length,0);
 pass('Rejecting an actual proposal writes no task');
 await send(`Tạo đúng một công việc tên ${marker}`);
 const proposal=proposals.last();await proposal.getByRole('button',{name:'Xác nhận',exact:true}).waitFor();
 const executed=page.waitForResponse(response=>response.url().endsWith('/api/ai-actions/execute')&&response.request().method()==='POST');
 await proposal.getByRole('button',{name:'Xác nhận',exact:true}).evaluate(button=>{button.click();button.click();});
 const execution=await(await executed).json();assert.ok(execution.ok&&execution.verified);
 await proposal.getByText('Đã xác minh',{exact:true}).waitFor();
 let records=await tasks();assert.equal(records.length,1);assert.equal(records[0].title,marker);
 pass('Double confirmation creates exactly one verified Firestore task');
 for(const route of ['dashboard','tasks','calendar']){
  await page.goto(`${base}/${route}`);
  if(route==='dashboard'){
    const card=page.locator('.dashboard-stat').filter({has:page.getByText(/^(Tổng công việc|Tổng task)$/)});
    await card.getByRole('heading',{name:'1',exact:true}).waitFor();
  }else {await page.getByText(marker,{exact:true}).first().waitFor({state:'attached'});}
  pass(`Actual ${route} reflects created task`);
 }
 await page.goto(`${base}/task/${records[0].id}`);await page.getByRole('button',{name:'Hoàn thành',exact:true}).click();
 await page.getByRole('button',{name:'Đã hoàn thành',exact:true}).waitFor();
 records=await tasks();assert.ok(records[0].completedAt);pass('Task Detail persists real completedAt');
 await page.goto(`${base}/dashboard`);
 await page.locator('.dashboard-stat').filter({has:page.getByText('Hoàn thành',{exact:true})}).getByRole('heading',{name:'1',exact:true}).waitFor();
 await page.goto(`${base}/analytics`);
 await page.locator('p').filter({has:page.getByText('Đã hoàn thành',{exact:true})}).locator('b').filter({hasText:'1'}).waitFor();
 pass('Dashboard and Analytics reflect actual completion');
 await page.goto(`${base}/chat`);await page.getByRole('textbox',{name:'Soạn tin nhắn'}).waitFor();
 await page.getByText('Đã kết nối 1 công việc',{exact:true}).waitFor();
 await send('Tôi đã hoàn thành bao nhiêu công việc?');await page.getByText(/Bạn đã hoàn thành 1 công việc/).last().waitFor();
 pass('AI Chat shared business query agrees with completed task and statistics');
 await page.screenshot({path:path.join(out,'final.png'),fullPage:true});
 assert.deepEqual(report.networkViolations,[]);report.status='Passed within executed scope';
}catch(error){report.status='Failed';report.errorType=error.name;report.errorMessage=error.message.replace(/sk-[A-Za-z0-9_-]+/g,'[redacted]').slice(0,500);report.pageUrl=page.url();process.exitCode=1;
 await fs.writeFile(path.join(out,'visible-text.txt'),(await page.locator('body').innerText()).slice(-12000));
 await page.screenshot({path:path.join(out,'failure.png'),fullPage:true});
}finally{await browser.close();await fs.writeFile(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({status:report.status,steps:report.steps,output:out}));}
