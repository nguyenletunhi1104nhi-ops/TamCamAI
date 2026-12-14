// Local browser + real Node router/Firebase verifier + Firestore Emulator.
// Certificate authority, identity directory, and client listeners are fixtures.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID, generateKeyPairSync, createSign } from "node:crypto";
import { createRequire } from "node:module";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { createServer } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { chromium } from "playwright-core";
import { createWorkspaceRouter } from "../server/routes/workspaces.js";
import { requireFirebaseRequest } from "../server/utils/firebaseToken.js";
import { createWorkspaceService } from "../server/utils/workspaceService.js";
import { rejectUnsupportedWorkspaceScope } from "../server/utils/workspaceBoundary.js";

if (!/^(localhost|127\.0\.0\.1):\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST || "")) { console.log("BLOCKED: explicit local emulator required"); process.exit(2); }
const projectId = "demo-tamcam-phase13b-browser"; process.env.FIREBASE_PROJECT_ID = projectId;
const express = createRequire(new URL("../server/package.json", import.meta.url))("express");
const admin = initializeApp({ projectId }, `browser-${randomUUID()}`), db = getFirestore(admin);
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const originalFetch = globalThis.fetch;
globalThis.fetch = (url, options) => String(url).startsWith("https://www.googleapis.com/robot/v1/metadata/x509/")
  ? Promise.resolve(new Response(JSON.stringify({ fixture: publicKey.export({ type: "spki", format: "pem" }) }), { headers: { "Cache-Control": "max-age=3600" } })) : originalFetch(url, options);
const users = Object.fromEntries(["A", "B", "C", "D"].map(uid => [uid, { email: `${uid}@example.test`, emailVerified: true, displayName: uid }]));
function token(uid, audience = projectId) {
  const now = Math.floor(Date.now() / 1000);
  const encode = v => Buffer.from(JSON.stringify(v)).toString("base64url");
  const signed = `${encode({ alg: "RS256", kid: "fixture" })}.${encode({ sub: uid, aud: audience, iss: `https://securetoken.google.com/${audience}`, iat: now, exp: now + 3600, email: users[uid].email, email_verified: true, name: uid })}`;
  const signature = createSign("RSA-SHA256").update(signed).end().sign(privateKey, "base64url");
  return `${signed}.${signature}`;
}
const service = createWorkspaceService({ db, timestamp: () => FieldValue.serverTimestamp(), lookupUser: async uid => users[uid] });
const api = express(); api.use(express.json()); api.use((req, res, next) => { res.set("Access-Control-Allow-Origin", "*"); res.set("Access-Control-Allow-Headers", "Authorization,Content-Type"); if (req.method === "OPTIONS") return res.sendStatus(204); next(); });
api.use("/api/workspaces", requireFirebaseRequest, createWorkspaceRouter({ serviceFactory: () => service, enabled: () => true }));
let aiCalls = 0;
api.use("/api", rejectUnsupportedWorkspaceScope); api.post("/api/context/build", (req, res) => { aiCalls++; res.json({}); });
const http = api.listen(0, "127.0.0.1"); await new Promise(resolve => http.once("listening", resolve));
const apiUrl = `http://127.0.0.1:${http.address().port}`;
const root = path.resolve(`artifacts/phase13b.local/browser-${Date.now()}`); await fs.mkdir(root, { recursive: true });
await fs.writeFile(path.join(root, "index.html"), '<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.jsx"></script></html>');
await fs.writeFile(path.join(root, "auth.js"), `const uid=new URLSearchParams(location.search).get('actor')||'A';const tokens=${JSON.stringify(Object.fromEntries(Object.keys(users).map(u => [u, token(u)])))};export const auth={currentUser:{uid,email:uid+'@example.test',displayName:uid,emailVerified:true,getIdToken:async()=>tokens[uid],reload:async()=>{}}};export const db={};export const useAuthUser=()=>auth.currentUser;`);
await fs.writeFile(path.join(root, "firestore.js"), "export const doc=(...args)=>args;export const collection=(...args)=>args;export const query=(...args)=>args;export const where=(...args)=>args;export const orderBy=(...args)=>args;export const limit=(...args)=>args;export const startAfter=(...args)=>args;export const onSnapshot=()=>()=>{};");
await fs.writeFile(path.join(root, "firebase-auth.js"), "export const sendEmailVerification=async()=>{};export const signOut=async()=>{};");
await fs.writeFile(path.join(root, "fixture.css"), '@import "../../../src/styles/global.css";\n@source "../../../src";');
await fs.writeFile(path.join(root, "main.jsx"), `import React from'react';import{createRoot}from'react-dom/client';import{MemoryRouter,Routes,Route}from'react-router-dom';import MainLayout from'../../../src/layouts/MainLayout.jsx';import Workspaces from'../../../src/pages/Workspaces/Workspaces.jsx';import'./fixture.css';const entry=new URLSearchParams(location.search).get('entry')||'/workspaces';createRoot(document.getElementById('root')).render(<MemoryRouter initialEntries={[entry]}><Routes><Route element={<MainLayout/>}><Route path="/workspaces" element={<Workspaces/>}/><Route path="/workspaces/:wid" element={<Workspaces/>}/><Route path="/workspaces/:wid/invitations/:iid" element={<Workspaces/>}/></Route></Routes></MemoryRouter>);`);
const vite = await createServer({ root, cacheDir: path.join(root, '.vite-cache'), configFile: false, plugins: [tailwindcss()], define: { "import.meta.env.VITE_API_BASE_URL": JSON.stringify(apiUrl), "import.meta.env.VITE_WORKSPACES_ENABLED": '"true"' },
  resolve: { alias: [ { find: /.*\/firebase\/firebase$/, replacement: path.join(root, "auth.js") }, { find: /.*\/hooks\/useAuthUser$/, replacement: path.join(root, "auth.js") }, { find: "firebase/firestore", replacement: path.join(root, "firestore.js") }, { find: "firebase/auth", replacement: path.join(root, "firebase-auth.js") } ] },
  server: { host: "127.0.0.1", fs: { allow: [path.resolve("."), await fs.realpath("node_modules")] } }, oxc: { jsx: { runtime: "automatic" } } });
let browser, owner; const report = { projectId, scope: "Local browser + real router/verifier/Firestore Emulator; fixture signing authority/identity directory/listeners; NOT staging", checks: [], viewports: [], pageErrors: [] };
try {
  await vite.listen(); const origin = `http://127.0.0.1:${vite.httpServer.address().port}`;
  const missing = await originalFetch(`${apiUrl}/api/workspaces`); assert.equal(missing.status, 401);
  assert.equal((await originalFetch(`${apiUrl}/api/workspaces`, { headers: { Authorization: `Bearer ${token("A", "wrong-project")}` } })).status, 401);
  const groupAI = await originalFetch(`${apiUrl}/api/context/build`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contextBundle: { workspaceId: "group" } }) });
  assert.equal(groupAI.status, 501); assert.equal(aiCalls, 0); report.checks.push("HTTP authentication/audience binding; group boundary before context handler");
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
  const errors = report.pageErrors;
  const context = await browser.newContext();
  await context.route("**/*", route => /^https?:\/\/127\.0\.0\.1:/.test(route.request().url()) ? route.continue() : route.abort());
  owner = await context.newPage(); owner.on("pageerror", e => errors.push(e.message));
  await owner.goto(`${origin}/?actor=A`);
  await owner.getByLabel("Tên nhóm", { exact: true }).fill("Nhóm kiểm thử tổng hợp");
  await owner.getByRole("button", { name: "Tạo nhóm", exact: true }).click();
  await owner.getByRole("heading", { name: "Nhóm kiểm thử tổng hợp", exact: true }).waitFor();
  const wid = await owner.getByLabel("Chuyển không gian nhóm").inputValue();
  await owner.getByLabel("Email người nhận").fill("D@example.test");
  await owner.getByRole("button", { name: "Mời thành viên", exact: true }).click();
  const linkInput = owner.getByLabel("Liên kết mời (chỉ hiển thị lần này)"); await linkInput.waitFor();
  const invitation = new URL(await linkInput.inputValue());
  const memberPage = await context.newPage(); memberPage.on("pageerror", e => errors.push(e.message));
  await memberPage.goto(`${origin}/?actor=D&entry=${encodeURIComponent(invitation.pathname + invitation.hash)}`);
  await memberPage.getByRole("button", { name: "Chấp nhận lời mời", exact: true }).click();
  await memberPage.getByRole("heading", { name: "Nhóm kiểm thử tổng hợp", exact: true }).waitFor();
  report.checks.push("Create Workspace → Invite bound Member → Accept through actual Firebase token verifier and Auth-directory fixture");
  await owner.getByRole("button", { name: "Tải lại", exact: true }).click();
  await owner.getByLabel("Giao cho", { exact: true }).selectOption("D");
  await owner.getByLabel("Tên công việc", { exact: true }).fill("Công việc nhóm với tiêu đề dài để kiểm tra bố cục trên điện thoại nhỏ");
  await owner.getByLabel("Các bước cần làm", { exact: false }).fill("Đọc đề bài\nHoàn thành bài tập");
  await owner.getByRole("button", { name: "Tạo công việc", exact: true }).click();
  await owner.getByRole("heading", { name: /Công việc nhóm với tiêu đề dài/ }).waitFor();
  assert.equal((await db.collection(`workspaces/${wid}/tasks`).get()).size, 1);
  await memberPage.getByRole("button", { name: "Tải lại", exact: true }).click();
  await memberPage.getByRole("heading", { name: /Công việc nhóm với tiêu đề dài/ }).waitFor();
  await memberPage.getByLabel("Đọc đề bài", { exact: true }).click();
  // The controlled input waits for server confirmation; assert the same checked
  // outcome after the async mutation, rather than assuming optimistic UI.
  await memberPage.waitForFunction(() => [...document.querySelectorAll('input[type="checkbox"]')].some(input => input.checked));
  assert.equal(await memberPage.getByLabel("Đọc đề bài", { exact: true }).isChecked(), true);
  await memberPage.getByLabel("Trạng thái", { exact: true }).selectOption("completed");
  await memberPage.waitForFunction(() => !document.querySelector('[aria-busy="true"]'));
  const saved = (await db.collection(`workspaces/${wid}/tasks`).get()).docs[0].data();
  assert.equal(saved.status, "completed"); assert.equal(saved.checklist[0].completed, true); assert.ok(saved.completedAt?.toMillis());
  assert.equal(await memberPage.getByRole("button", { name: "Tạo công việc", exact: true }).count(), 0);
  report.checks.push("Create/Assign task → assigned Member updates checklist/status; server completion timestamp; restricted member UI");
  for (const width of [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920]) {
    await memberPage.setViewportSize({ width, height: 850 }); await memberPage.waitForTimeout(80);
    const dimensions = await memberPage.evaluate(() => ({ viewport: innerWidth, scroll: document.documentElement.scrollWidth }));
    assert.ok(dimensions.scroll <= width + 1, `overflow at ${width}: ${dimensions.scroll}`);
    report.viewports.push(dimensions);
  }
  await memberPage.setViewportSize({ width: 390, height: 850 });
  await memberPage.screenshot({ path: path.join(root, "mobile.png"), fullPage: true });
  const extra = await originalFetch(`${apiUrl}/api/workspaces`, { method: "POST", headers: { Authorization: `Bearer ${token("A")}`, "Content-Type": "application/json" }, body: JSON.stringify({ operationId: randomUUID(), name: "Nhóm khác" }) });
  const extraId = (await extra.json()).result.id;
  let resumeRead, readStarted;
  const delayedRead = new Promise(resolve => { resumeRead = resolve; }), started = new Promise(resolve => { readStarted = resolve; });
  await owner.route(`${apiUrl}/api/workspaces/${wid}`, async route => { readStarted(); await delayedRead; try { await route.continue(); } catch { /* Old request was aborted on scope change. */ } });
  await owner.getByRole("button", { name: "Tải lại", exact: true }).click(); await started;
  await owner.getByLabel("Chuyển không gian nhóm").selectOption(extraId);
  await owner.getByRole("heading", { name: "Nhóm khác", exact: true }).waitFor(); resumeRead();
  await owner.waitForTimeout(100);
  assert.equal(await owner.getByRole("heading", { name: /Công việc nhóm với tiêu đề dài/ }).count(), 0);
  await owner.unroute(`${apiUrl}/api/workspaces/${wid}`);
  await owner.getByLabel("Chuyển không gian nhóm").selectOption(wid);
  await owner.getByRole("heading", { name: "Nhóm kiểm thử tổng hợp", exact: true }).waitFor();
  report.checks.push("Scope switch aborts pending old-group read; late result cannot replace new-group UI");
  owner.on("dialog", dialog => dialog.accept());
  await owner.getByRole("button", { name: "Thu hồi quyền", exact: true }).click();
  await owner.waitForFunction(() => !document.querySelector('[aria-busy="true"]'));
  await memberPage.getByRole("button", { name: "Tải lại", exact: true }).click();
  await memberPage.getByRole("alert").waitFor();
  assert.equal(await memberPage.getByRole("heading", { name: /Công việc nhóm với tiêu đề dài/ }).count(), 0);
  assert.equal((await db.collection(`workspaces/${wid}/tasks`).get()).size, 1);
  report.checks.push("Owner revoke → member API/read denied and UI clears on reload; group task retained; 9 responsive widths without page overflow");
  assert.deepEqual(errors, []); report.status = "Passed";
} catch (error) { report.status = "Failed"; report.error = error.message.replace(/[a-f0-9]{64}/g, "[redacted]");
  if (owner) report.ownerText = (await owner.locator("body").innerText()).slice(0, 2000).replace(/[a-f0-9]{64}/g, "[redacted]");
  throw new Error(report.error); }
finally {
  await fs.writeFile(path.join(root, "report.json"), JSON.stringify(report, null, 2));
  if (browser) await browser.close(); await vite.close(); await new Promise(resolve => http.close(resolve));
  // Clear only the dedicated demo project for this process, never a real project.
  await originalFetch(`http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${projectId}/databases/(default)/documents`, { method: "DELETE" });
  await db.terminate(); await deleteApp(admin); globalThis.fetch = originalFetch;
  console.log(`Browser report: ${root}/report.json`);
}
