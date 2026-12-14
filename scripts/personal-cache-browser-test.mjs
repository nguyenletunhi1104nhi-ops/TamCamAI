// Actual Settings component and native Chromium storage; identity/database fixtures.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import { personalChatStorageKeys } from '../src/utils/personalChatStorage.js';

const root = path.resolve(`artifacts/stabilization/2026-12-14/cache-browser-${Date.now()}`);
await fs.mkdir(root, { recursive: true });
const own = Object.values(personalChatStorageKeys('alice'));
const foreign = Object.values(personalChatStorageKeys('alice:other'));
const untouched = [...foreign, 'tamcam-chat-conversations:guest', 'tamcam-chat-conversations', 'firebase:authUser:fixture'];
const report = { scope: 'Real Chromium localStorage and actual Settings; Auth and Firestore fixtures; no cloud', checks: [], errors: [] };
await fs.writeFile(path.join(root, 'index.html'), '<!doctype html><html><meta charset="utf-8"><div id="root"></div><script type="module" src="/main.jsx"></script></html>');
await fs.writeFile(path.join(root, 'firebase.js'), `export const auth={currentUser:{uid:new URLSearchParams(location.search).get('actor')||'alice'}};export const db={};window.fixtureAuth=auth;window.cloudWrites=0;`);
await fs.writeFile(path.join(root, 'auth.js'), "export const onAuthStateChanged=(auth,callback)=>{callback(auth.currentUser);return()=>{}};export const signOut=async()=>{};");
await fs.writeFile(path.join(root, 'firestore.js'), "export const doc=(...args)=>args;export const onSnapshot=(_ref,callback)=>{callback({data:()=>({settings:{}})});return()=>{}};export const serverTimestamp=()=>null;export const setDoc=async()=>{window.cloudWrites++};");
await fs.writeFile(path.join(root, 'main.jsx'), `import React from'react';import{createRoot}from'react-dom/client';import{MemoryRouter}from'react-router-dom';import Settings from'../../../../src/pages/Settings/Settings.jsx';createRoot(document.getElementById('root')).render(<MemoryRouter><Settings/></MemoryRouter>);`);
const vite = await createServer({ root, configFile: false, envDir: false,
  resolve: { alias: [{ find: /.*\/firebase\/firebase$/, replacement: path.join(root, 'firebase.js') }, { find: 'firebase/auth', replacement: path.join(root, 'auth.js') }, { find: 'firebase/firestore', replacement: path.join(root, 'firestore.js') }] },
  server: { host: '127.0.0.1', port: 0, fs: { allow: [process.cwd()] } }, oxc: { jsx: { runtime: 'automatic' } } });
let browser;
async function check(name, fn) { await fn(); report.checks.push(name); console.log(`PASS ${name}`); }
try {
  await vite.listen();
  const origin = `http://127.0.0.1:${vite.httpServer.address().port}`;
  browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const context = await browser.newContext();
  await context.route('**/*', route => /^http:\/\/127\.0\.0\.1:/.test(route.request().url()) ? route.continue() : route.abort());
  const page = await context.newPage(); page.on('pageerror', e => report.errors.push(e.message));
  await page.goto(origin);
  const button = page.getByRole('button', { name: 'Xóa dữ liệu cục bộ', exact: true });
  await button.waitFor();
  await page.evaluate(keys => { for (const key of keys) localStorage.setItem(key, 'synthetic'); }, [...own, ...untouched]);
  const stored = keys => page.evaluate(keys => keys.map(key => localStorage.getItem(key)), keys);
  await check('Cancel confirmation keeps every account cache intact', async () => {
    page.once('dialog', dialog => dialog.dismiss()); await button.click();
    assert.ok((await stored([...own, ...untouched])).every(v => v === 'synthetic'));
  });
  await check('Confirmed purge removes exact current UID keys; preserves prefix UID, guest, legacy and auth keys', async () => {
    const dialogs = [];
    const handler = async dialog => { dialogs.push(dialog.message()); await dialog.accept(); };
    page.on('dialog', handler); await button.click();
    await page.waitForFunction(keys => keys.every(k => localStorage.getItem(k) === null), own);
    page.off('dialog', handler);
    assert.equal(dialogs.length, 2); assert.match(dialogs[0], /tài khoản này trên trình duyệt/); assert.match(dialogs[1], /máy chủ vẫn được giữ nguyên/);
    assert.ok((await stored(untouched)).every(v => v === 'synthetic'));
  });
  await check('Native storage stays purged after reload without any cloud mutation', async () => {
    await page.reload(); await button.waitFor();
    assert.ok((await stored(own)).every(v => v === null)); assert.ok((await stored(untouched)).every(v => v === 'synthetic'));
    assert.equal(await page.evaluate(() => window.cloudWrites), 0);
  });
  await check('Changing account scopes purge to new UID and preserves the first account', async () => {
    await page.evaluate(keys => { for (const key of keys) localStorage.setItem(key, 'alice-restored'); }, own);
    await page.goto(`${origin}/?actor=alice%3Aother`); await button.waitFor();
    const handler = dialog => dialog.accept(); page.on('dialog', handler); await button.click();
    await page.waitForFunction(keys => keys.every(k => localStorage.getItem(k) === null), foreign); page.off('dialog', handler);
    assert.ok((await stored(own)).every(v => v === 'alice-restored'));
    assert.equal(await page.evaluate(() => window.cloudWrites), 0);
  });
  assert.deepEqual(report.errors, []); report.status = 'Passed';
} catch (error) { report.status = 'Failed'; report.failure = error.message; process.exitCode = 1; }
finally {
  await browser?.close(); await vite.close();
  await fs.writeFile(path.join(root, 'report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ status: report.status, report: path.join(root, 'report.json') }));
}
