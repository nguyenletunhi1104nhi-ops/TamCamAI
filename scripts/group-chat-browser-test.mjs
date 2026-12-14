// Real browser Firebase SDK + Auth/Firestore Emulators + actual Node services.
// Synthetic demo project only; no provider, production data or mocked listeners.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { createServer } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { chromium } from "playwright-core";
import { createWorkspaceRouter } from "../server/routes/workspaces.js";
import { createWorkspaceService } from "../server/utils/workspaceService.js";
import { createGroupChatService } from "../server/utils/groupChatService.js";

for (const key of ["FIRESTORE_EMULATOR_HOST", "FIREBASE_AUTH_EMULATOR_HOST"]) {
  if (!/^(127\.0\.0\.1|localhost):\d+$/.test(process.env[key] || "")) throw new Error(`BLOCKED: explicit loopback ${key} required`);
}
const projectId = "demo-tamcam-phase13d", op = () => randomUUID();
const admin = initializeApp({ projectId }, op()), db = getFirestore(admin), auth = getAuth(admin);
const [host, port] = process.env.FIRESTORE_EMULATOR_HOST.split(":");
const rules = await initializeTestEnvironment({ projectId, firestore: { host, port: Number(port), rules: await fs.readFile("firestore.rules", "utf8") } });
const deps = { db, timestamp: () => FieldValue.serverTimestamp(), lookupUser: uid => auth.getUser(uid) };
const ws = createWorkspaceService(deps), chat = createGroupChatService(deps);
const express = createRequire(new URL("../server/package.json", import.meta.url))("express");
const api = express(); api.use(express.json({ limit: "24kb" }));
api.use((req, res, next) => { res.set("Access-Control-Allow-Origin", "*"); res.set("Access-Control-Allow-Headers", "Authorization,Content-Type"); if (req.method === "OPTIONS") return res.sendStatus(204); next(); });
// Auth Emulator verifier is test-only. Production verifier is unchanged.
api.use(async (req, res, next) => { try { const claims = await auth.verifyIdToken((req.headers.authorization || "").replace(/^Bearer /, "")); req.authUser = { uid: claims.uid, email: claims.email, claims }; next(); } catch { res.sendStatus(401); } });
api.use("/api/workspaces", createWorkspaceRouter({ enabled: () => true, chatEnabled: () => true, serviceFactory: () => ws, chatServiceFactory: () => chat }));
api.use("/api/disabled", createWorkspaceRouter({ enabled: () => true, chatEnabled: () => false, serviceFactory: () => ws, chatServiceFactory: () => chat }));
const http = api.listen(0, "127.0.0.1"); await new Promise(resolve => http.once("listening", resolve));
const apiUrl = `http://127.0.0.1:${http.address().port}`;
const root = path.resolve(`artifacts/phase13d.local/browser-${Date.now()}`); await fs.mkdir(root, { recursive: true });
const report = { projectId, status: "Running", scope: "Actual browser SDK listeners, Auth/Firestore Emulators and Node services; NOT staging", checks: [], viewports: [], pageErrors: [] };
let vite, browser, ga, gb, task;
const users = {};
async function check(name, fn) { await fn(); report.checks.push(name); console.log(`PASS ${name}`); }
const messageDocs = () => db.collection(`workspaces/${ga.id}/channels/general/messages`);
async function poll(fn) { const start = Date.now(); while (!await fn()) { if (Date.now() - start > 15000) throw new Error("Browser/database condition timed out"); await new Promise(r => setTimeout(r, 50)); } }
try {
  await rules.clearFirestore();
  for (const uid of ["A", "B", "C"]) {
    await auth.deleteUser(uid).catch(e => { if (e.code !== "auth/user-not-found") throw e; });
    await auth.createUser({ uid, email: `${uid}@example.test`, emailVerified: true, displayName: uid, password: "Demo-Only-13D-Password" });
    await auth.updateUser(uid, { emailVerified: true });
    const account = await auth.getUser(uid);
    assert.equal(account.emailVerified, true);
    users[uid] = { uid, email: account.email, email_verified: true, claims: { email_verified: true, name: uid } };
  }
  ga = await ws.create(users.A, { operationId: op(), name: "Synthetic team A" });
  gb = await ws.create(users.A, { operationId: op(), name: "Synthetic team B" });
  const invitation = await ws.invite(users.A, ga.id, { operationId: op(), email: users.B.email });
  await ws.accept(users.B, ga.id, invitation.id, { operationId: op(), token: invitation.token });
  task = await ws.createTask(users.A, ga.id, { operationId: op(), title: "Actual group task", assigneeId: "B" });
  await fs.writeFile(path.join(root, "index.html"), '<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.jsx"></script></html>');
  await fs.writeFile(path.join(root, "firebase.js"), `import{initializeApp}from'firebase/app';import{getAuth,connectAuthEmulator}from'firebase/auth';import{initializeFirestore,connectFirestoreEmulator}from'firebase/firestore';const app=initializeApp({apiKey:'fake-emulator-key',projectId:'${projectId}',authDomain:'${projectId}.firebaseapp.com',appId:'demo-app'});export const auth=getAuth(app);connectAuthEmulator(auth,'http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}',{disableWarnings:true});export const db=initializeFirestore(app,{experimentalForceLongPolling:true});connectFirestoreEmulator(db,'${host}',${port});`);
  await fs.writeFile(path.join(root, "fixture.css"), '@import "../../../src/styles/global.css";\n@source "../../../src";');
  await fs.writeFile(path.join(root, "main.jsx"), `import React from'react';import{createRoot}from'react-dom/client';import{MemoryRouter,Routes,Route}from'react-router-dom';import{signInWithEmailAndPassword,signOut}from'firebase/auth';import{auth}from'./firebase';import MainLayout from'../../../src/layouts/MainLayout.jsx';import GroupChat from'../../../src/pages/GroupChat/GroupChat.jsx';import Workspaces from'../../../src/pages/Workspaces/Workspaces.jsx';import'./fixture.css';const params=new URLSearchParams(location.search);await signInWithEmailAndPassword(auth,(params.get('actor')||'A')+'@example.test','Demo-Only-13D-Password');window.testSignOut=()=>signOut(auth);createRoot(document.getElementById('root')).render(<MemoryRouter initialEntries={[params.get('entry')||'/workspaces/${ga.id}/chat']}><Routes><Route element={<MainLayout/>}><Route path="/workspaces/:wid/chat" element={<GroupChat/>}/><Route path="/workspaces/:wid" element={<Workspaces/>}/><Route path="/workspaces" element={<Workspaces/>}/></Route></Routes></MemoryRouter>);`);
  vite = await createServer({ root, cacheDir: path.join(root, '.vite-cache'), configFile: false, plugins: [tailwindcss()], define: { "import.meta.env.VITE_API_BASE_URL": JSON.stringify(apiUrl), "import.meta.env.VITE_WORKSPACES_ENABLED": '"true"', "import.meta.env.VITE_GROUP_CHAT_ENABLED": '"true"' }, resolve: { alias: [{ find: /.*\/firebase\/firebase$/, replacement: path.join(root, "firebase.js") }] }, server: { host: "127.0.0.1", fs: { allow: [path.resolve("."), await fs.realpath("node_modules")] } }, oxc: { jsx: { runtime: "automatic" } } });
  await fs.appendFile(path.join(root, "firebase.js"), `\nwindow.testDisconnect=()=>import('firebase/firestore').then(m=>m.disableNetwork(db));window.testReconnect=()=>import('firebase/firestore').then(m=>m.enableNetwork(db));`);
  await vite.listen(); const origin = `http://127.0.0.1:${vite.httpServer.address().port}`;
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
  async function pageFor(actor, entry) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 850 } });
    await context.route("**/*", route => /^http:\/\/(127\.0\.0\.1|localhost):/.test(route.request().url()) ? route.continue() : route.abort());
    const page = await context.newPage(); page.on("pageerror", e => report.pageErrors.push(e.message));
    await page.goto(`${origin}/?actor=${actor}${entry ? `&entry=${encodeURIComponent(entry)}` : ""}`);
    await page.getByRole("button", { name: "Gửi tin nhắn", exact: true }).waitFor();
    await page.waitForFunction(() => !document.querySelector('textarea[disabled]')); return page;
  }
  const a = await pageFor("A"), b = await pageFor("B");
  await check("Retention notice states indefinite storage without granting workspace readers vault access", async () => {
    await a.getByText("Lưu giữ tin nhắn đã xóa", { exact: true }).click();
    await a.locator(".gc-privacy p").filter({ hasText: "vô thời hạn" }).waitFor();
    assert.match(await a.locator(".gc-privacy p").innerText(), /không thể xem bản lưu qua ứng dụng/);
    await a.getByText("Lưu giữ tin nhắn đã xóa", { exact: true }).click();
  });
  const send = async (page, text) => { await page.getByLabel("Tin nhắn", { exact: true }).fill(text); await page.getByRole("button", { name: "Gửi tin nhắn", exact: true }).click(); };
  const bubble = (page, text) => page.locator("article.gc-message").filter({ has: page.locator(".gc-text", { hasText: text }) });
  await check("Real two-account send/receive without reload, server acknowledgement and no duplicate", async () => {
    await send(a, "Hello actual SDK"); await bubble(b, "Hello actual SDK").waitFor();
    assert.equal((await messageDocs().get()).size, 1);
    assert.equal(await bubble(b, "Hello actual SDK").getByRole("button", { name: "Sửa", exact: true }).count(), 0);
    await send(b, "Member response"); await bubble(a, "Member response").waitFor();
  });
  await check("Own edit and reply update remote listeners; delete clears reply previews and preserves backend vault", async () => {
    await bubble(a, "Hello actual SDK").getByRole("button", { name: "Sửa", exact: true }).click();
    await a.getByLabel("Nội dung chỉnh sửa", { exact: true }).fill("Edited source");
    await a.getByRole("button", { name: "Lưu chỉnh sửa", exact: true }).click(); await bubble(b, "Edited source").waitFor();
    await bubble(b, "Edited source").getByRole("button", { name: "Trả lời", exact: true }).click();
    await send(b, "Reply body"); await bubble(a, "Reply body").locator("blockquote", { hasText: "Edited source" }).waitFor();
    const dialogPromise = a.waitForEvent("dialog");
    const deleteClick = bubble(a, "Edited source").getByRole("button", { name: "Xóa", exact: true }).click();
    const dialog = await dialogPromise;
    assert.match(dialog.message(), /vô thời hạn/);
    assert.match(dialog.message(), /không thể xem bản lưu qua ứng dụng/);
    await dialog.accept(); await deleteClick;
    await bubble(b, "Reply body").locator("blockquote", { hasText: "Tin nhắn đã xóa" }).waitFor();
    const deleted = (await messageDocs().get()).docs.find(d => d.data().deletedAt);
    assert.equal(deleted.data().content, ""); assert.equal((await db.doc(`workspaces/${ga.id}/chatRetention/${deleted.id}`).get()).data().content, "Edited source");
  });
  await check("Read cursor acknowledges visible latest messages via backend", async () => {
    await a.bringToFront(); await a.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await poll(async () => (await db.doc(`workspaces/${ga.id}/channels/general/readStates/A`).get()).data()?.lastReadSequence === (await db.doc(`workspaces/${ga.id}/channels/general`).get()).data().lastSequence);
    await a.getByLabel("0 tin chưa đọc", { exact: true }).waitFor();
  });
  await check("Network failure after commit retries same operation without duplicate or lost draft", async () => {
    let intercepted = false;
    await a.route("**/chat/messages", async route => { if (route.request().method() === "POST" && !intercepted) { intercepted = true; await route.fetch(); await route.abort("failed"); } else await route.continue(); });
    await send(a, "Retry exactly once");
    await poll(async () => (await messageDocs().where("content", "==", "Retry exactly once").get()).size === 1);
    // A server listener can deliver the committed message before HTTP failure:
    // retry by sending the retained draft, which reuses its failed operation.
    await a.waitForTimeout(150); assert.equal(await a.getByLabel("Tin nhắn", { exact: true }).inputValue(), "Retry exactly once");
    await a.getByRole("button", { name: "Gửi tin nhắn", exact: true }).click();
    await a.waitForFunction(() => document.querySelector('.gc-input-label textarea')?.value === "");
    assert.equal((await messageDocs().where("content", "==", "Retry exactly once").get()).size, 1);
    await a.unroute("**/chat/messages");
  });
  await check("Plain-text XSS safety, safe links, multiline and IME input", async () => {
    await send(a, '<img src=x onerror="window.chatXSS=1"> javascript:alert(1) https://example.test/safe\nSecond line');
    await b.locator(".gc-text", { hasText: "Second line" }).waitFor();
    assert.equal(await b.locator(".gc-text img,.gc-text script").count(), 0); assert.equal(await b.evaluate(() => window.chatXSS), undefined);
    assert.equal(await b.locator('a[href="javascript:alert(1)"]').count(), 0);
    const input = a.getByLabel("Tin nhắn", { exact: true }); await input.fill("Tiếng Việt chưa gửi");
    const count = (await messageDocs().get()).size;
    await input.dispatchEvent("keydown", { key: "Enter", code: "Enter", isComposing: true, bubbles: true });
    await a.waitForTimeout(80); assert.equal((await messageDocs().get()).size, count); await input.fill("");
  });
  await check("Latest window bounded at 30, paginated history preserves older reading, new messages do not jump", async () => {
    for (let i = 0; i < 34; i++) await chat.send(users.B, ga.id, { operationId: op(), content: `History ${i}` });
    await bubble(a, "History 33").waitFor();
    // Move the actual scroll container as a reader does before using its
    // history control. Playwright's implicit locator scroll races snapshots
    // while the listener is finishing the bulk fixture's latest window.
    await a.waitForFunction(() => document.querySelectorAll('.gc-feed article.gc-message').length === 30);
    await a.locator(".gc-feed").evaluate(el => { el.scrollTop = 0; el.dispatchEvent(new Event("scroll")); });
    await a.getByRole("button", { name: "Tải tin nhắn cũ hơn", exact: true }).click();
    await bubble(a, "Member response").waitFor();
    await a.locator(".gc-feed").evaluate(el => { el.scrollTop = 0; el.dispatchEvent(new Event("scroll")); });
    const before = await a.locator(".gc-feed").evaluate(el => el.scrollTop);
    await chat.send(users.B, ga.id, { operationId: op(), content: "New while reading history" });
    await a.getByRole("button", { name: /Về tin nhắn mới nhất/ }).waitFor();
    assert.equal(await bubble(a, "New while reading history").count(), 0);
    assert.ok(Math.abs(await a.locator(".gc-feed").evaluate(el => el.scrollTop) - before) < 4);
    await a.getByRole("button", { name: /Về tin nhắn mới nhất/ }).click(); await bubble(a, "New while reading history").waitFor();
    assert.ok(await a.locator("article.gc-message").count() <= 30);
  });
  await check("Real SDK offline metadata hides stale content; reconnect restores server snapshots once", async () => {
    await a.evaluate(() => window.testDisconnect());
    await poll(async () => await a.locator("article.gc-message").count() === 0);
    assert.equal(await a.getByLabel("Tin nhắn", { exact: true }).isDisabled(), true);
    await chat.send(users.B, ga.id, { operationId: op(), content: "While disconnected" });
    await a.evaluate(() => window.testReconnect()); await bubble(a, "While disconnected").waitFor();
    assert.equal(await bubble(a, "While disconnected").count(), 1);
  });
  await check("Task reference uses same canonical task; opening detail revalidates current rights", async () => {
    const shared = await pageFor("A", `/workspaces/${ga.id}/chat?shareTask=${task.id}`);
    await shared.getByText("Actual group task", { exact: true }).waitFor(); await shared.getByRole("button", { name: "Gửi tin nhắn", exact: true }).click();
    await b.locator(".gc-task").getByText("Actual group task", { exact: true }).waitFor();
    assert.equal((await db.collection(`workspaces/${ga.id}/tasks`).get()).size, 1);
    await shared.getByRole("link", { name: "Mở chi tiết công việc", exact: true }).click();
    await shared.getByRole("heading", { name: "Actual group task", exact: true }).waitFor();
    await shared.context().close();
  });
  await check("Responsive 320–1920 and 614×678; long content contained; useful feed height", async () => {
    await send(a, "LONG_" + "x".repeat(1200)); await bubble(a, "LONG_").waitFor();
    for (const width of [320, 375, 390, 430, 614, 768, 1024, 1280, 1440, 1920]) {
      const height = width === 614 ? 678 : 850; await a.setViewportSize({ width, height });
      await a.waitForTimeout(70);
      const size = await a.evaluate(() => ({ viewport: innerWidth, scroll: document.documentElement.scrollWidth, pageHeight: document.documentElement.scrollHeight, feed: document.querySelector('.gc-feed').clientHeight, composerBottom: document.querySelector('.gc-composer').getBoundingClientRect().bottom }));
      report.viewports.push({ width, height, ...size }); assert.ok(size.scroll <= width + 1, `Horizontal overflow at ${width}`); assert.ok(size.composerBottom <= height + 1, `Composer outside viewport at ${width}`); assert.ok(size.feed >= 300, `Feed too short ${width}: ${size.feed}`);
    }
    await a.setViewportSize({ width: 390, height: 850 }); await a.screenshot({ path: path.join(root, "mobile-390.png"), fullPage: true });
    await a.setViewportSize({ width: 1280, height: 850 });
  });
  await check("Workspace navigation and unmount do not leak messages across scope", async () => {
    await a.getByRole("link", { name: "Chọn nhóm", exact: true }).click();
    await a.getByLabel("Chuyển không gian nhóm").selectOption(gb.id);
    await a.getByRole("link", { name: "Trò chuyện nhóm", exact: true }).click();
    await a.getByText("Chưa có tin nhắn trong khoảng đang xem.").waitFor(); assert.equal(await a.getByText("LONG_", { exact: false }).count(), 0);
    await send(a, "Only team B"); await bubble(a, "Only team B").waitFor(); assert.equal(await bubble(b, "Only team B").count(), 0);
  });
  await check("Live membership listener clears revoked browser immediately; old URL cannot reopen", async () => {
    const member = (await db.doc(`workspaces/${ga.id}/members/B`).get()).data();
    await ws.revoke(users.A, ga.id, "B", { operationId: op(), expectedRevision: member.revision });
    await b.getByRole("alert").waitFor(); assert.equal(await b.locator("article.gc-message").count(), 0); assert.equal(await b.getByRole("button", { name: "Gửi tin nhắn", exact: true }).count(), 0);
    await b.reload(); await b.getByRole("alert").waitFor(); assert.equal(await b.locator("article.gc-message").count(), 0);
  });
  await check("Archived workspace remains readable with disabled composer; signing out clears data", async () => {
    await db.doc(`workspaces/${gb.id}`).update({ state: "archived" });
    await a.getByText("Nhóm đã lưu trữ. Chỉ xem lịch sử.").waitFor(); assert.equal(await a.getByLabel("Tin nhắn", { exact: true }).isDisabled(), true);
    await bubble(a, "Only team B").waitFor(); await a.evaluate(() => window.testSignOut()); await poll(async () => await a.locator("article.gc-message").count() === 0);
  });
  await check("Actual HTTP authentication, disabled flag, cross-scope writes and UID spam limits", async () => {
    const url = `${apiUrl}/api/workspaces/${ga.id}/chat/messages`;
    assert.equal((await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })).status, 401);
    const login = await fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake-emulator-key`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: users.C.email, password: "Demo-Only-13D-Password", returnSecureToken: true }) });
    const { idToken } = await login.json(); assert.ok(idToken);
    const headers = { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` };
    assert.equal((await fetch(`${apiUrl}/api/disabled/${ga.id}/chat`, { headers })).status, 501);
    const count = (await messageDocs().get()).size;
    for (let i = 0; i < 30; i++) assert.equal((await fetch(url, { method: "POST", headers, body: JSON.stringify({ operationId: op(), content: "Outsider spam denied" }) })).status, 404);
    const limited = await fetch(url, { method: "POST", headers, body: JSON.stringify({ operationId: op(), content: "Denied" }) });
    assert.equal(limited.status, 429); assert.ok(Number(limited.headers.get("Retry-After")) > 0); assert.equal((await messageDocs().get()).size, count);
  });
  assert.deepEqual(report.pageErrors, []); report.status = "Passed";
  console.log(`PASS ${report.checks.length} real multi-account browser groups; ${path.join(root, "report.json")}`);
} catch (error) { report.status = "Failed"; report.failure = error.stack; if (browser) for (const [i, context] of browser.contexts().entries()) for (const [j, page] of context.pages().entries()) { await page.screenshot({ path: path.join(root, `failure-${i}-${j}.png`) }).catch(() => {}); await fs.writeFile(path.join(root, `failure-${i}-${j}.txt`), await page.locator("body").innerText().catch(() => "closed")); } throw error;
} finally {
  await fs.writeFile(path.join(root, "report.json"), JSON.stringify(report, null, 2));
  await browser?.close(); await vite?.close(); await new Promise(resolve => http.close(resolve));
  for (const uid of Object.keys(users)) await auth.deleteUser(uid).catch(() => {});
  await rules.clearFirestore(); await rules.cleanup(); await db.terminate(); await deleteApp(admin);
}
