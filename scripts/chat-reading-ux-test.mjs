import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { createServer } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { chromium } from "playwright-core";

const root = path.resolve("artifacts/chat-reading.local");
await fs.mkdir(root, { recursive: true });
const markdown = '# Kế hoạch học\n\n**Nội dung đậm** và *in nghiêng*.\n\n1. Đọc tài liệu\n2. Làm bài\n\n- [x] Đã đọc\n- [ ] Chưa làm\n\n> Một ghi chú hữu ích\n\n| Cột A | Cột B | Cột C | Cột D |\n|---|---|---|---|\n| Nội dung | Nội dung | Nội dung | Nội dung |\n\n`inlineCode`\n\n```javascript\nconst value = "' + 'X'.repeat(400) + '";\nconsole.log(value);\n```\n\nCông thức $E=mc^2$.\n\n[Nguồn ngoài](https://example.org) [XSS](javascript:alert(1))\n\n<script>window.injected=true</script><img src="https://tracker.invalid/pixel" onerror="window.injected=true">\n\nĐoạn trích có thật [S1]. Tin nhắn cuối cùng.';
await fs.writeFile(path.join(root, "index.html"), '<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><div id="root"></div><script type="module" src="/main.jsx"></script></html>');
await fs.writeFile(path.join(root, "fixture.css"), '@import "../../src/styles/global.css";\n@source "../../src";\n@source "./main.jsx";');
await fs.writeFile(path.join(root, "auth.js"), `export const auth = {currentUser: {uid:'fixture-owner',email:'fixture@example.invalid',displayName:'Bạn', getIdToken:async()=> 'fixture-token'}}; export const db={}; export const useAuthUser=()=>auth.currentUser;`);
await fs.writeFile(path.join(root, "health.js"), "export const useAiCloudHealth=()=>({status:{ok:false,phase:'failed',errorKind:'timeout'},retry(){}});");
await fs.writeFile(path.join(root, "memory.js"), "export const extractMemoryFromMessage=async()=>({handled:false});export const buildServerContext=async()=>({context:{userId:'fixture-owner'}});");
await fs.writeFile(path.join(root, "firestore.js"), `
const history = Array.from({length:80},(_,i)=>({id:'history-'+i,role:i%2?'assistant':'user',content:'Nội dung hội thoại trước '+i}));
history.push({id:'last-user',role:'user',content:'Explain this document'});
history.push({id:'last-answer',role:'assistant',content:${JSON.stringify(markdown)},metadata:{provenanceVersion:1,processingMode:'document_retrieval',sources:[{citationId:'S1',documentId:'doc',chunkId:'chunk',fileName:'assignment.pdf'}]}});
window.fixtureRecords = {chatConversations:Array.from({length:35},(_,i)=>({id:'conversation-'+i,userId:'fixture-owner',title:i===0?'Hội thoại đang đọc':'Hội thoại '+i,updatedAtLocal:1000-i,messages:i===0?history:[{id:'hello-'+i,role:'assistant',content:'Xin chào'}]})),tasks:[],calendarEvents:[],documents:[]};
window.fixtureWrites=[];window.fixtureDeletes=[];
const listeners=new Set();
const snapshot=ref=>{let values=[...(window.fixtureRecords[ref.name]||[])];for(const c of ref.constraints||[]){if(c.kind==='where')values=values.filter(v=>v[c.field]===c.value);}if(ref.constraints?.length){values.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);for(const c of ref.constraints){if(c.kind==='after')values=values.filter(v=>v.id>c.id);if(c.kind==='limit')values=values.slice(0,c.count);}}return{data:()=>({fullName:'Bạn'}),docs:values.map(value=>({id:value.id,data:()=>value})),metadata:{fromCache:false}};};
export const collection=(_db,name)=>({name});export const doc=(_db,name,id)=>({name,id});export const where=(field,op,value)=>({kind:'where',field,op,value});export const query=(ref,...constraints)=>({...ref,constraints});export const limit=count=>({kind:'limit',count});export const startAfter=doc=>({kind:'after',id:doc.id});
export const getDocs=async ref=>{window.fixtureReads??=[];window.fixtureReads.push({name:ref.name,constraints:ref.constraints});return snapshot(ref)};export const getDoc=async ref=>{const value=(window.fixtureRecords[ref.name]||[]).find(v=>v.id===ref.id);return{id:ref.id,exists:()=>!!value,data:()=>value||{}}};
export const onSnapshot=(ref,...args)=>{const callback=args.find(arg=>typeof arg==='function');const run=()=>callback(snapshot(ref));listeners.add(run);queueMicrotask(run);return()=>listeners.delete(run);};
export const serverTimestamp=()=>({seconds:Math.floor(Date.now()/1000)});
export const updateDoc=async(ref,payload)=>{window.fixtureWrites.push({id:ref.id,payload});if(window.failSave)throw new Error('fixture');const rows=window.fixtureRecords[ref.name];const row=rows.find(item=>item.id===ref.id);if(row)Object.assign(row,payload);};
export const setDoc=async(ref,payload)=>{window.fixtureWrites.push({id:ref.id,payload});const rows=window.fixtureRecords[ref.name];let row=rows.find(item=>item.id===ref.id);if(row)Object.assign(row,payload);else rows.push({id:ref.id,...payload});};
export const addDoc=async(ref,payload)=>{const id='new-'+crypto.randomUUID();window.fixtureRecords[ref.name].push({id,...payload});return{id};};
export const deleteDoc=async ref=>{if(window.failDelete)throw new Error('fixture delete');window.fixtureDeletes.push(ref.id);window.fixtureRecords[ref.name]=window.fixtureRecords[ref.name].filter(item=>item.id!==ref.id);};`);
await fs.writeFile(path.join(root, "main.jsx"), `import React from 'react';import {createRoot} from 'react-dom/client';import {MemoryRouter,Routes,Route} from 'react-router-dom';import MainLayout from '../../src/layouts/MainLayout.jsx';import Chat from '../../src/pages/Chat/Chat.jsx';import './fixture.css';
createRoot(document.getElementById('root')).render(<MemoryRouter initialEntries={['/chat']}><Routes><Route element={<MainLayout/>}><Route path="/chat" element={<Chat/>}/></Route></Routes></MemoryRouter>);`);
const server = await createServer({ root, configFile: false, plugins: [tailwindcss(), { name: "fixture-markdown-render-count", enforce: "pre", transform(code, id) {
    if (!id.replaceAll("\\", "/").endsWith("/ChatMarkdown.jsx")) return;
    return code.replace("memo(function ChatMarkdown({ content, sources = EMPTY_SOURCES, onCitation }) {", "memo(function ChatMarkdown({ content, sources = EMPTY_SOURCES, onCitation }) { window.fixtureMarkdownRenders = (window.fixtureMarkdownRenders || 0) + 1;");
  } }],
  resolve: { alias: [
    { find: /.*\/firebase\/firebase$/, replacement: path.join(root, "auth.js") },
    { find: /.*(?:\/hooks\/useAuthUser|\.\/useAuthUser)(?:\.js)?$/, replacement: path.join(root, "auth.js") },
    { find: "firebase/firestore", replacement: path.join(root, "firestore.js") },
    { find: /.*\/hooks\/useAiCloudHealth$/, replacement: path.join(root, "health.js") },
    { find: /.*\/services\/memoryApi$/, replacement: path.join(root, "memory.js") },
  ] },
  define: { "import.meta.env.VITE_AI_SERVICE_BASE_URL": JSON.stringify("https://ai.invalid"), "import.meta.env.VITE_API_BASE_URL": JSON.stringify("https://node.invalid") },
  server: { host: "127.0.0.1", fs: { allow: [path.resolve("."), await fs.realpath("node_modules")] } }, oxc: { jsx: { runtime: "automatic" } },
});
let browser;
try {
  await server.listen(); const port = server.httpServer.address().port;
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
  const context = await browser.newContext();
  await context.addInitScript(() => { Object.defineProperty(navigator, "clipboard", { value: { writeText: async text => { window.copiedText = text; } } }); });
  const page = await context.newPage(), errors = [], requests = [];
  page.on("pageerror", error => errors.push(error.message));
  let acceptDialog = true;
  page.on("dialog", dialog => acceptDialog ? dialog.accept() : dialog.dismiss());
  let responseMode = "success";
  await page.route("https://ai.invalid/chat", route => {
    requests.push(route.request().postDataJSON());
    return route.fulfill({ status: responseMode === "error" ? 429 : 200, json: responseMode === "error" ? {} : { reply: "Phản hồi mới cho: " + route.request().postDataJSON().message } });
  });
  await page.route("https://node.invalid/api/documents/source", route => route.fulfill({ json: { source: {documentId:'doc',chunkId:'chunk',fileName:'assignment.pdf',excerpt:'Nguồn đã kiểm chứng',lineStart:3} } }));
  const measurements = [];
  for (const [width, height] of [[320,568],[390,844],[614,678],[768,800],[1024,768],[1440,900],[307,339],[1228,1356]]) {
    await page.setViewportSize({ width, height }); await page.goto(`http://127.0.0.1:${port}`);
    const feed = page.getByRole("log"); await feed.getByText("Tin nhắn cuối cùng.", { exact: false }).waitFor();
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.chat-basic')).display === 'flex');
    const size = await page.evaluate(() => {
      const feed=document.querySelector('[role=log]'),composer=document.querySelector('.chat-composer');
      return { width:innerWidth,height:innerHeight,feed:Math.round(feed.getBoundingClientRect().height),composerBottom:Math.round(composer.getBoundingClientRect().bottom),horizontal:document.documentElement.scrollWidth>innerWidth,
        outerScroll:document.querySelector('.app-content').scrollHeight>document.querySelector('.app-content').clientHeight+1,
        panels:[...document.querySelector('.chat-basic').children].map(element=>({tag:element.tagName,height:Math.round(element.getBoundingClientRect().height),class:element.className})) };
    });
    assert.equal(size.horizontal,false,JSON.stringify(size)); assert.equal(size.outerScroll,false,JSON.stringify(size)); assert.ok(size.feed>70,JSON.stringify(size)); assert.ok(size.composerBottom<=height+1,JSON.stringify(size));
    if(width===614) assert.ok(size.feed>=390,`Message space ${size.feed}px`);
    measurements.push(size);
    if([390,614,1440].includes(width))await page.screenshot({path:path.join(root,`chat-${width}.png`),fullPage:true});
  }
  await fs.writeFile(path.join(root,"measurements.json"),JSON.stringify(measurements,null,2));
  console.log("PASS flexible layout across 8 viewports including 614x678 and equivalent 50%/200% CSS viewports", measurements.find(item=>item.width===614));
  await page.setViewportSize({width:614,height:678});
  await page.locator('.chat-markdown h1').waitFor({state:'attached'});
  await page.locator('.chat-markdown strong').waitFor({state:'attached'});
  await page.locator('.chat-markdown em').waitFor({state:'attached'});
  assert.equal(await page.locator('.chat-markdown h1').count(),1);assert.equal(await page.locator('.chat-markdown strong').count(),1);assert.equal(await page.locator('.chat-markdown em').count(),1);
  assert.ok(await page.locator('.chat-markdown .hljs-keyword').count());assert.ok(await page.locator('.chat-markdown .katex').count());
  assert.equal(await page.evaluate(()=>window.injected),undefined); assert.equal(await page.locator('a[href^="javascript:"]').count(),0); assert.equal(await page.locator('img[src*="tracker.invalid"]').count(),0);
  await page.getByRole('button',{name:'Sao chép mã',exact:true}).click();assert.ok((await page.evaluate(()=>window.copiedText)).startsWith('const value'));
  await page.getByRole('button',{name:'Xem nguồn S1',exact:true}).click();await page.getByRole('region').getByText('Nguồn đã kiểm chứng').waitFor();
  console.log("PASS Markdown/GFM/highlight/math, copy code, verified citations and blocked HTML/script/unsafe links/images");
  const renderedBeforeTyping = await page.evaluate(() => window.fixtureMarkdownRenders);
  assert.ok(renderedBeforeTyping > 0);
  for (let i = 0; i < 12; i++) await page.getByRole('textbox', {name:'Soạn tin nhắn'}).fill(`Bản nháp ${i}`);
  assert.equal(await page.evaluate(() => window.fixtureMarkdownRenders), renderedBeforeTyping);
  await page.getByRole('textbox', {name:'Soạn tin nhắn'}).fill('');
  await fs.writeFile(path.join(root, 'render-performance.json'), JSON.stringify({scope:'browser-fixture',composerUpdates:12,markdownRendersBefore:renderedBeforeTyping,additionalMarkdownRenders:0},null,2));
  console.log('PASS 12 composer updates cause no additional Markdown renders for unchanged visible messages');
  const feed=page.getByRole('log');
  await page.getByRole('textbox', {name:'Soạn tin nhắn'}).evaluate(element => element.blur());
  await feed.evaluate(element=>{element.scrollTop=0;element.dispatchEvent(new Event('scroll'));});
  await page.waitForFunction(() => document.querySelector('[role="log"]').scrollTop === 0);
  const before=await feed.evaluate(element=>element.scrollTop);
  await page.getByRole('button',{name:'Xem tin nhắn cũ hơn'}).click();
  await page.waitForFunction(previous => document.querySelector('[role="log"]').scrollTop > previous, before);
  await feed.evaluate(element=>{element.scrollTop=70;element.dispatchEvent(new Event('scroll'));});
  const readPosition=await feed.evaluate(element=>element.scrollTop);
  const firstVisibleId=await feed.locator('[data-message-id]').first().getAttribute('data-message-id');
  await page.getByRole('textbox',{name:'Soạn tin nhắn'}).fill('Explain gravity'); await page.getByRole('button',{name:'Gửi tin nhắn',exact:true}).click();
  await feed.getByText('Phản hồi mới cho: Explain gravity',{exact:true}).waitFor({state:'attached'});
  assert.equal(await feed.evaluate(element=>element.scrollTop),readPosition);
  assert.equal(await feed.locator('[data-message-id]').first().getAttribute('data-message-id'),firstVisibleId);
  await page.getByRole('button',{name:/Về tin nhắn mới nhất/}).click();
  assert.ok(await feed.evaluate(element=>element.scrollHeight-element.clientHeight-element.scrollTop)<3);
  console.log("PASS prepend preserves reading anchor; incoming replies do not force scrolling; latest-message button works");
  const composer=page.getByRole('textbox',{name:'Soạn tin nhắn'});
  const callsBeforeIme = requests.length;
  await composer.fill('Gõ tiếng Việt'); await composer.dispatchEvent('compositionstart'); await composer.press('Enter');
  await composer.dispatchEvent('compositionend');
  assert.equal(requests.length,callsBeforeIme);
  await composer.fill('Dòng đầu');await composer.press('Shift+Enter');assert.ok((await composer.inputValue()).includes('\n'));assert.equal(requests.length,callsBeforeIme);
  const small=(await composer.boundingBox()).height;await composer.fill('Dòng một\nDòng hai\nDòng ba\nDòng bốn'); assert.ok((await composer.boundingBox()).height>small);
  await composer.fill('Explain rate limits');responseMode='error';await page.getByRole('button',{name:'Gửi tin nhắn',exact:true}).click();await feed.getByText(/giới hạn số yêu cầu/).waitFor();
  assert.equal(await composer.inputValue(),'Explain rate limits');responseMode='success';
  await page.getByRole('button',{name:'Thử lại',exact:true}).click();await feed.getByText('Phản hồi mới cho: Explain rate limits',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Tạo lại',exact:true}).click();await feed.getByText('Phiên bản trước (1)').waitFor();
  await page.getByRole('button',{name:'Chỉnh sửa câu hỏi',exact:true}).click();await composer.fill('Explain light instead');await page.getByRole('button',{name:'Gửi tin nhắn',exact:true}).click();await feed.getByText('Phản hồi mới cho: Explain light instead',{exact:true}).waitFor();
  const persisted=await page.evaluate(()=>window.fixtureRecords.chatConversations.find(item=>item.id==='conversation-0').messages);
  assert.equal(persisted.filter(item=>item.role==='user'&&item.content==='Explain rate limits').length,0);
  assert.ok(persisted.find(item=>item.content==='Explain light instead').previousQuestions.length>0);
  assert.ok(persisted.at(-1).previousVersions.length>=2);
  console.log("PASS auto-growing composer, failed-request draft, retry, safe regeneration and editable last question with retained versions");
  await page.getByRole('button',{name:'Quản lý hội thoại',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'Hội thoại của bạn'});
  const rename=dialog.getByRole('button',{name:/^Đổi tên /}).first();await rename.click();
  await dialog.getByRole('textbox',{name:'Tên hội thoại mới'}).fill('Học tập riêng');await dialog.getByRole('button',{name:'Lưu tên',exact:true}).click();
  await dialog.getByText('Đã đổi tên hội thoại.').waitFor();
  await dialog.getByRole('searchbox',{name:'Tìm hội thoại'}).fill('Hoc tap rieng');assert.equal(await dialog.getByRole('button',{name:'Học tập riêng',exact:true}).count(),1);
  await dialog.getByRole('button',{name:'Học tập riêng',exact:true}).click();
  await composer.fill('Explain sound');await page.getByRole('button',{name:'Gửi tin nhắn',exact:true}).click();await feed.getByText('Phản hồi mới cho: Explain sound',{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>window.fixtureRecords.chatConversations.find(item=>item.id==='conversation-0').customTitle),'Học tập riêng');
  await page.getByRole('button',{name:'Hội thoại 1',exact:true}).click();await page.reload();await feed.getByText('Xin chào',{exact:true}).waitFor();
  assert.equal(await page.locator('.chat-tab[aria-current=page]').innerText(),'Hội thoại 1');
  await page.getByRole('button',{name:'Quản lý hội thoại',exact:true}).click();await dialog.getByRole('button',{name:'Xem thêm hội thoại',exact:true}).click();
  assert.ok(await dialog.getByRole('button',{name:/^Đổi tên /}).count()>20);
  assert.equal(await dialog.getByRole('button',{name:'Xóa tất cả hội thoại…',exact:true}).isDisabled(),true);
  await dialog.getByRole('button',{name:'Tải thêm từ tài khoản',exact:true}).click();
  await page.waitForFunction(()=>!document.querySelector('.chat-history-dialog button[title="Tải hết lịch sử trước khi xóa tất cả"]'));
  assert.equal(await dialog.getByRole('button',{name:/^Đổi tên /}).count(),35);
  const historyReads=await page.evaluate(()=>window.fixtureReads.filter(r=>r.name==='chatConversations'));
  assert.ok(historyReads.every(r=>r.constraints.some(c=>c.kind==='limit'&&c.count===31)));
  assert.ok(historyReads.some(r=>r.constraints.some(c=>c.kind==='after')));
  await dialog.getByRole('button',{name:'Xóa Hội thoại 2',exact:true}).click();await page.waitForFunction(()=>window.fixtureDeletes.includes('conversation-2'));
  assert.ok(!(await page.evaluate(()=>JSON.stringify(window.fixtureRecords.chatConversations))).includes('"id":"conversation-2"'));
  acceptDialog=false;await dialog.getByRole('button',{name:'Xóa Hội thoại 3',exact:true}).click();
  assert.equal(await dialog.getByRole('button',{name:'Hội thoại 3',exact:true}).count(),1);
  acceptDialog=true;await page.evaluate(()=>{window.failDelete=true;});await dialog.getByRole('button',{name:'Xóa Hội thoại 3',exact:true}).click();
  await dialog.getByText('Chưa xóa được hội thoại. Lịch sử vẫn được giữ lại.').waitFor();
  assert.equal(await dialog.getByRole('button',{name:'Hội thoại 3',exact:true}).count(),1);
  await page.evaluate(()=>{window.failDelete=false;});
  await dialog.getByRole('button',{name:'Hội thoại 9',exact:true}).click();await page.reload();await feed.getByText('Xin chào',{exact:true}).waitFor();
  assert.equal(await page.locator('.chat-tab[aria-current=page]').innerText(),'Hội thoại 9');
  console.log("PASS bounded remote history pagination, deletion guard and active restoration outside the first page");
  console.log("PASS conversation rename/search/lazy listing, custom name retention, selection restoration and confirmed single deletion");
  const mobileContext=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const mobile=await mobileContext.newPage();let mobileRequests=0;
  mobile.on('pageerror',error=>errors.push(error.message));
  await mobile.route('https://ai.invalid/chat',route=>{mobileRequests++;return route.fulfill({json:{reply:'Phản hồi trên điện thoại'}});});
  await mobile.goto(`http://127.0.0.1:${port}`);await mobile.getByRole('log').getByText(/Tin nhắn cuối cùng/).waitFor();
  const mobileComposer=mobile.getByRole('textbox',{name:'Soạn tin nhắn'});
  await mobileComposer.fill('Một câu hỏi');await mobileComposer.press('Enter');assert.equal(mobileRequests,0);assert.ok((await mobileComposer.inputValue()).includes('\n'));
  await mobile.getByRole('button',{name:'Gửi tin nhắn',exact:true}).click();await mobile.getByRole('log').getByText('Phản hồi trên điện thoại',{exact:true}).waitFor();assert.equal(mobileRequests,1);
  await mobile.evaluate(()=>{Object.defineProperty(window.visualViewport,'height',{configurable:true,get:()=>320});window.visualViewport.dispatchEvent(new Event('resize'));});
  await mobile.waitForFunction(()=>document.querySelector('.app-shell').getBoundingClientRect().height<=321);
  assert.ok(await mobile.evaluate(()=>document.querySelector('.chat-composer').getBoundingClientRect().bottom<=321));
  assert.ok(await mobile.getByRole('log').evaluate(element=>element.clientHeight)>60);
  await mobileContext.close();
  console.log('PASS desktop IME/Shift+Enter, mobile Enter newline/send button, simulated virtual keyboard and cancelled/failed deletion preserves history');
  assert.deepEqual(errors,[]);
} finally { if(browser)await browser.close();await server.close(); }
