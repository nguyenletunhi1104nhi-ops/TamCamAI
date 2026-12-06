import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { createServer } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { chromium } from "playwright-core";

const root = path.resolve("artifacts/phase5-source-preview.local");
await fs.mkdir(root, { recursive: true });
await fs.writeFile(path.join(root, "fixture.css"), '@import "../../src/styles/global.css";\n@source "../../src/pages/Chat/components/SourceReferences.jsx";\n@source "./main.jsx";');
await fs.writeFile(path.join(root, "index.html"), '<html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><div id="root"></div><script type="module" src="/main.jsx"></script></html>');
await fs.writeFile(path.join(root, "auth.js"), `import { useSyncExternalStore } from 'react';
window.fixtureUser = { uid: 'alice', getIdToken: async () => 'fixture-token' };
export const auth = { get currentUser() { return window.fixtureUser; } };
export function useAuthUser() { return useSyncExternalStore(callback => { window.addEventListener('fixture-auth', callback); return () => window.removeEventListener('fixture-auth', callback); }, () => window.fixtureUser); }`);
await fs.writeFile(path.join(root, "main.jsx"), `import React from 'react';
import { createRoot } from 'react-dom/client';
import { SourceReferences } from '../../src/pages/Chat/components/SourceReferences.jsx';
import './fixture.css';
const sources = [{ citationId:'S1', documentId:'doc-a', chunkId:'chunk-a', sourceHash:'v1', fileName:'Machine_Learning_Assignment_With_A_Long_File_Name.pdf', excerpt:'CACHED_PRIVATE', lineStart:12 },
{ citationId:'S2', documentId:'doc-a', chunkId:'chunk-b', sourceHash:'v1', fileName:'Machine_Learning_Assignment.pdf', page:3 }];
createRoot(document.getElementById('root')).render(<main className="mx-auto max-w-3xl p-4 sm:p-8"><h1 className="mb-5 text-xl font-semibold">Nguồn tài liệu</h1><SourceReferences sources={sources}><p>Hạn hoàn thành bài tập là 15/12. [S1] Nội dung bổ sung. [S2] Tham chiếu không được xác minh [S99].</p></SourceReferences><div className="mt-6"><SourceReferences sources={[{citationId:'S3',fileName:'legacy.pdf',excerpt:'LEGACY_PRIVATE'}]}>Nguồn hội thoại cũ [S3]</SourceReferences></div></main>);`);
const server = await createServer({ root, configFile: false, plugins: [tailwindcss()],
  resolve: { alias: [
    { find: /.*\/firebase\/firebase$/, replacement: path.join(root, "auth.js") },
    { find: /.*\/hooks\/useAuthUser$/, replacement: path.join(root, "auth.js") },
  ] },
  define: { "import.meta.env.VITE_API_BASE_URL": JSON.stringify("https://sources.invalid") },
  server: { host: "127.0.0.1", port: 0, fs: { allow: [path.resolve(".")] } },
  oxc: { jsx: { runtime: "automatic" } },
});
let browser;
try {
  await server.listen();
  const port = server.httpServer.address().port;
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  let mode = "success", count = 0, release;
  await page.route("https://sources.invalid/api/documents/source", async route => {
    count += 1;
    assert.equal(route.request().headers().authorization, "Bearer fixture-token");
    const body = route.request().postDataJSON();
    if (mode === "held") await new Promise(resolve => { release = resolve; });
    if (mode === "denied") return route.fulfill({ status: 404, json: { success: false } });
    if (mode === "changed") return route.fulfill({ status: 409, json: { success: false } });
    await route.fulfill({ json: { source: { documentId: body.documentId, chunkId: body.chunkId,
      fileName: "Machine_Learning_Assignment.pdf", documentType: "PDF", excerpt: "Nộp bài trước 15/12. <script>window.injected=true</script>", heading: "Yêu cầu nộp bài",
      ...(body.chunkId === "chunk-b" ? { page: 3 } : { lineStart: 12 }), originalAvailable: false } } });
  });
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`http://127.0.0.1:${port}`);
    await page.getByRole("button", { name: /^Xem nguồn S1/ }).waitFor();
    await page.waitForFunction(() => getComputedStyle(document.querySelector('[aria-expanded]')).display === 'flex');
    assert.equal(count, 0);
    assert.ok(!(await page.locator("body").innerText()).includes("CACHED_PRIVATE"));
    await page.getByRole("button", { name: /^Xem nguồn S1/ }).click();
    await page.getByRole("region").getByText("Yêu cầu nộp bài").waitFor();
    assert.ok((await page.getByRole("region").innerText()).includes("Chưa có thông tin số trang"));
    assert.equal(await page.evaluate(() => window.injected), undefined);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `Overflow at ${width}`);
    await page.screenshot({ path: path.join(root, `source-${width}.png`), fullPage: true });
    await page.getByRole("button", { name: /^Xem nguồn S2/ }).click();
    await page.getByRole("region").getByText("Trang 3", { exact: true }).waitFor();
    await page.getByRole("button", { name: /^Xem nguồn S3/ }).click();
    await page.getByRole("alert").getByText(/hội thoại cũ/).waitFor();
    assert.ok(!(await page.locator("body").innerText()).includes("LEGACY_PRIVATE"));
    assert.equal(count, 2); count = 0;
  }
  console.log("PASS source preview at 320/390/768/1440: inline citations, actual page/line, legacy guidance, escaped text and no horizontal overflow");
  await page.reload(); mode = "denied";
  await page.getByRole("button", { name: /^Xem nguồn S1/ }).click();
  await page.getByRole("alert").getByText(/không còn quyền/).waitFor();
  mode = "success"; await page.getByRole("button", { name: "Thử tải nguồn lại" }).click();
  await page.getByRole("region").getByText("Yêu cầu nộp bài").waitFor();
  await page.getByRole("button", { name: /^Xem nguồn S2/ }).click();
  await page.getByRole("region").getByText("Trang 3", { exact: true }).waitFor();
  mode = "changed"; await page.getByRole("button", { name: /^Xem nguồn S1/ }).click();
  await page.getByRole("alert").getByText(/đã thay đổi/).waitFor();
  await page.reload(); mode = "held";
  await page.getByRole("button", { name: /^Xem nguồn S1/ }).click();
  await page.getByRole("status").waitFor();
  while (!release) await new Promise(resolve => setTimeout(resolve, 10));
  await page.evaluate(() => { window.fixtureUser = null; window.dispatchEvent(new Event('fixture-auth')); });
  mode = "success"; release();
  await page.getByRole("alert").getByText(/đăng nhập/).waitFor();
  assert.equal(await page.getByText("Yêu cầu nộp bài", { exact: true }).count(), 0);
  assert.deepEqual(errors, []);
  console.log("PASS source preview: permission denial, manual retry, changed revision and logout while request is in flight");
} finally { if (browser) await browser.close(); await server.close(); }
