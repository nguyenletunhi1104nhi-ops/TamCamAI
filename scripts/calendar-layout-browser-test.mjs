import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { createServer } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { chromium } from "playwright-core";

const root = path.resolve("artifacts/calendar-layout.local");
await fs.mkdir(root, { recursive: true });
await fs.writeFile(path.join(root, "index.html"), '<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.jsx"></script></html>');
await fs.writeFile(path.join(root, "fixture.css"), '@import "../../src/styles/global.css";\n@source "../../src";');
await fs.writeFile(path.join(root, "auth.js"), "export const auth={currentUser:{uid:'fixture-owner',displayName:'Bạn'}};export const db={};export const useAuthUser=()=>auth.currentUser;");
await fs.writeFile(path.join(root, "firestore.js"), `export const collection=(_db,name)=>({name});export const doc=(_db,name,id)=>({name,id});export const query=ref=>ref;export const where=(...args)=>args;
const snapshot=()=>({docs:[],metadata:{fromCache:false},exists:()=>false,data:()=>({})});
export const getDoc=async()=>snapshot();export const getDocs=async()=>snapshot();
const denyWrite=()=>{throw new Error('Layout fixture must not write data');};
export const serverTimestamp=denyWrite,updateDoc=denyWrite,deleteDoc=denyWrite,setDoc=denyWrite,addDoc=denyWrite,runTransaction=denyWrite;
export const onSnapshot=(_ref,...args)=>{const callback=args.find(arg=>typeof arg==='function');queueMicrotask(()=>callback(snapshot()));return()=>{};};`);
await fs.writeFile(path.join(root, "main.jsx"), `import React from 'react';import{createRoot}from'react-dom/client';import{MemoryRouter,Routes,Route}from'react-router-dom';import MainLayout from'../../src/layouts/MainLayout.jsx';import Calendar from'../../src/pages/Calendar/Calendar.jsx';import'./fixture.css';createRoot(document.getElementById('root')).render(<MemoryRouter initialEntries={['/calendar']}><Routes><Route element={<MainLayout/>}><Route path="/calendar" element={<Calendar/>}/></Route></Routes></MemoryRouter>);`);
const server = await createServer({ root, configFile: false, plugins: [tailwindcss()],
  resolve: { alias: [
    { find: /.*\/firebase\/firebase$/, replacement: path.join(root, "auth.js") },
    { find: /.*(?:\/hooks\/useAuthUser|\.\/useAuthUser)(?:\.js)?$/, replacement: path.join(root, "auth.js") },
    { find: "firebase/firestore", replacement: path.join(root, "firestore.js") },
  ] }, server: { host: "127.0.0.1", fs: { allow: [path.resolve("."), await fs.realpath("node_modules")] } }, oxc: { jsx: { runtime: "automatic" } },
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
  const page = await browser.newPage(), errors = [], measurements = [];
  page.on("pageerror", error => errors.push(error.message));
  for (const [width, height] of [[320,568],[375,667],[390,844],[430,932],[768,1024],[1024,768],[1280,800],[1440,900],[1530,695],[1920,1080]]) {
    await page.setViewportSize({ width, height });
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
    await page.locator("[data-calendar-scroll]").waitFor({ state: "visible" });
    const result = await page.evaluate(() => {
      const workspace = document.querySelector('.calendar-workspace'), main = document.querySelector('.calendar-main'), side = document.querySelector('.calendar-sidebar'), feed = document.querySelector('[data-calendar-scroll]'), content = document.querySelector('.app-content');
      const mainRect = main.getBoundingClientRect(), sideRect = side.getBoundingClientRect(), feedRect = feed.getBoundingClientRect();
      return { width: innerWidth, height: innerHeight, workspaceWidth: workspace.clientWidth, columns: getComputedStyle(workspace).gridTemplateColumns, mainTop: mainRect.top, mainRight: mainRect.right, mainBottom: mainRect.bottom, sidebarTop: sideRect.top, sidebarLeft: sideRect.left, feedHeight: feedRect.height, feedBottom: feedRect.bottom, outerOverflow: content.scrollHeight > content.clientHeight + 1, horizontalOverflow: document.documentElement.scrollWidth > innerWidth + 1, pink: getComputedStyle(document.body).backgroundColor };
    });
    assert.equal(result.horizontalOverflow, false, JSON.stringify(result));
    assert.equal(result.outerOverflow, false, JSON.stringify(result));
    assert.ok(result.feedHeight > 120 && result.feedBottom <= height + 1, JSON.stringify(result));
    if (result.workspaceWidth >= 1100) {
      assert.ok(result.sidebarLeft >= result.mainRight, JSON.stringify(result));
      assert.ok(Math.abs(result.sidebarTop - result.mainTop) < 2, JSON.stringify(result));
      assert.ok(await page.locator('.calendar-sidebar').evaluate(element => element.scrollWidth <= element.clientWidth + 1), 'Sidebar cards must fit their column');
      await page.locator('[data-calendar-scroll]').evaluate(element => { element.scrollTop = element.scrollHeight; });
      assert.ok(Math.abs(await page.locator('.calendar-sidebar').evaluate(element => element.getBoundingClientRect().top) - result.sidebarTop) < 2);
    } else if (width > 639) {
      await page.getByRole('button', { name: 'Xem lịch tháng & tiến độ', exact: true }).click();
      await page.locator('.calendar-sidebar-body[data-open="true"]').waitFor({ state: 'visible' });
    } else {
      await page.getByRole('button', { name: 'Lịch tháng và tiến độ', exact: true }).click();
      await page.locator('.calendar-sidebar-body[data-open="true"]').waitFor({ state: 'visible' });
    }
    measurements.push(result);
    if ([390,1530].includes(width)) await page.screenshot({ path: path.join(root, `calendar-${width}.png`), fullPage: true });
  }
  assert.deepEqual(errors, []);
  await fs.writeFile(path.join(root, "measurements.json"), JSON.stringify(measurements, null, 2));
  console.log("PASS calendar geometry at 10 viewports: right column aligned when space permits, bounded grid scroll, narrow info panel, no outer or horizontal overflow");
  console.log(JSON.stringify(measurements.find(item => item.width === 1530)));
} finally { if (browser) await browser.close(); await server.close(); }
