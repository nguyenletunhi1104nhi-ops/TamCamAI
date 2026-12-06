import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { createServer } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { chromium } from "playwright-core";

const root = path.resolve("artifacts/phase6-action-proposals.local");
await fs.mkdir(root, { recursive: true });
await fs.writeFile(path.join(root, "index.html"), '<html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><div id="root"></div><script type="module" src="/main.jsx"></script></html>');
await fs.writeFile(path.join(root, "fixture.css"), '@import "../../src/styles/global.css";\n@source "../../src/pages/Chat/components/ActionProposalCard.jsx";\n@source "../../src/pages/Chat/components/SourceReferences.jsx";\n@source "./main.jsx";');
await fs.writeFile(path.join(root, "auth.js"), "export const auth = { currentUser: null }; export const useAuthUser = () => null;");
await fs.writeFile(path.join(root, "main.jsx"), `import React, {useState} from 'react'; import {createRoot} from 'react-dom/client';
import {ActionProposalCard} from '../../src/pages/Chat/components/ActionProposalCard.jsx'; import './fixture.css';
window.calls = [];
function App() {
 const [status, setStatus] = useState({}); window.finish = () => setStatus(value => ({...value, a:'completed'}));
 const proposals = [
 {actionId:'a', actionType:'createTask', payload:{title:'Hoàn thành bài tập Machine Learning và chuẩn bị báo cáo kết quả', description:'Đọc yêu cầu, thực hiện bài tập và rà soát trước khi nộp.',deadline:'2027-01-05',priority:'Cao',reminder:'Trước 1 giờ',checklist:[{title:'Đọc đề bài'},{title:'Hoàn thành bài tập'},{title:'Rà soát kết quả'}]},sources:[{citationId:'S1',documentId:'doc',chunkId:'chunk',fileName:'Machine_Learning_Assignment.pdf'}]},
 {actionId:'b',actionType:'createCalendarEvent',payload:{title:'Buổi ôn tập',startDate:'2027-01-05',endDate:'2027-01-05',startTime:'08:00',endTime:'09:00',timezone:'Asia/Ho_Chi_Minh',priority:'Trung bình'}},
 {actionId:'c',actionType:'updateTask',payload:{priority:'Cao',deadline:'2027-01-06'}},
 {actionId:'d',actionType:'createTask',payload:{title:'Yêu cầu chưa xác định sau khi mở lại'},executionStatus:'executing'}];
 return <main className="mx-auto max-w-3xl p-4 sm:p-8"><h1 className="text-xl font-semibold">Đề xuất từ TamCam AI</h1>{proposals.map(proposal=><ActionProposalCard key={proposal.actionId} proposal={{...proposal,executionStatus:status[proposal.actionId] || proposal.executionStatus || 'pending_confirmation',result:status[proposal.actionId]==='completed'?{verified:true}:null,resultMessage:status[proposal.actionId]==='completed'?'Đã tạo và xác minh công việc.':''}} target={proposal.actionId==='c'?{title:'Đọc tài liệu',priority:'Thấp'}:null} inFlight={status[proposal.actionId]==='executing'}
 onConfirm={()=>{window.calls.push('confirm-'+proposal.actionId);setStatus(value=>({...value,[proposal.actionId]:'executing'}));}} onEdit={()=>window.calls.push('edit-'+proposal.actionId)} onReject={()=>{window.calls.push('reject-'+proposal.actionId);setStatus(value=>({...value,[proposal.actionId]:'cancelled'}));}} />)}</main>;
} createRoot(document.getElementById('root')).render(<App/>);`);
const server = await createServer({ root, configFile: false, plugins: [tailwindcss()],
  resolve: { alias: [{ find: /.*\/firebase\/firebase$/, replacement: path.join(root, "auth.js") }, { find: /.*\/hooks\/useAuthUser$/, replacement: path.join(root, "auth.js") }] },
  define: { "import.meta.env.VITE_API_BASE_URL": JSON.stringify("https://fixture.invalid") },
  server: { host: "127.0.0.1", fs: { allow: [path.resolve(".")] } }, oxc: { jsx: { runtime: "automatic" } },
});
let browser;
try {
  await server.listen(); const port = server.httpServer.address().port;
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
  const page = await browser.newPage(); const errors = []; page.on("pageerror", error => errors.push(error.message));
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 1100 }); await page.goto(`http://127.0.0.1:${port}`);
    await page.getByRole("heading", { name: "Đề xuất từ TamCam AI" }).waitFor();
    await page.waitForFunction(() => getComputedStyle(document.querySelector('article')).borderRadius === '12px');
    const cards = page.getByRole("article"); assert.equal(await cards.count(), 4);
    await cards.nth(0).getByText("Checklist (3)").click();
    assert.equal(await cards.nth(0).getByText("Đọc đề bài", { exact: true }).count(), 1);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Overflow at ${width}`);
    await page.screenshot({ path: path.join(root, `actions-${width}.png`), fullPage: true });
    await cards.nth(0).getByRole("button", { name: "Xác nhận", exact: true }).click();
    assert.ok(await cards.nth(0).getByRole("button", { name: "Kiểm tra lại", exact: true }).isDisabled());
    assert.deepEqual(await page.evaluate(() => window.calls), ["confirm-a"]);
    await page.evaluate(() => window.finish()); await cards.nth(0).getByText("Đã xác minh", { exact: true }).waitFor();
    assert.equal(await cards.nth(0).getByRole("button", { name: "Xác nhận", exact: true }).count(), 0);
    await cards.nth(1).getByRole("button", { name: "Từ chối", exact: true }).click();
    await cards.nth(1).getByText("Đã từ chối", { exact: true }).waitFor();
    await cards.nth(2).getByRole("button", { name: "Chỉnh sửa", exact: true }).focus(); await page.keyboard.press("Enter");
    assert.ok((await page.evaluate(() => window.calls)).includes("edit-c"));
    assert.ok(await cards.nth(3).getByRole("button", { name: "Kiểm tra lại", exact: true }).isEnabled());
  }
  assert.deepEqual(errors, []);
  console.log("PASS action cards at 320/390/768/1440: fields, checklist, sources, no overflow, confirm lock, reject, keyboard edit and restored-request recovery");
} finally { if (browser) await browser.close(); await server.close(); }
