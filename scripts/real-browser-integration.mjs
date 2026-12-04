import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { chromium } from "playwright-core";
import { getAdminFirestore } from "../server/utils/serverFirebase.js";

const uid = process.env.FIREBASE_TEST_UID;
assert.ok(uid && process.env.FIREBASE_TEST_EMAIL?.startsWith("tamcam.integration."), "Use the temporary-account runner");
const baseUrl = process.env.INTEGRATION_WEB_URL;
assert.ok(baseUrl, "INTEGRATION_WEB_URL is required");
const db = getAdminFirestore();
const runId = `browser-${randomUUID()}`;
const marker = `TCUI${randomUUID().replaceAll("-", "").slice(0, 10)}`;
const artifactDir = path.resolve("artifacts/integration.local");
fs.mkdirSync(artifactDir, { recursive: true });
const executablePath = process.env.PLAYWRIGHT_EXECUTABLE_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({ executablePath, headless: true });
const context = await browser.newContext({ viewport: { width: 1600, height: 1100 }, timezoneId: "Asia/Ho_Chi_Minh" });
const page = await context.newPage();
page.setDefaultTimeout(90000);
page.setDefaultNavigationTimeout(30000);
const consoleErrors = [];
const browserDiagnostics = [];
page.on("pageerror", (error) => consoleErrors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") browserDiagnostics.push(message.text().slice(0, 400));
});
page.on("dialog", (dialog) => dialog.dismiss());

async function countSchedules() {
  const snapshots = await Promise.all(["tasks", "calendarEvents"].map((collection) => db.collection(collection).where("userId", "==", uid).get()));
  return snapshots.reduce((sum, snapshot) => sum + snapshot.size, 0);
}

try {
  await page.goto(`${baseUrl}/login`);
  await page.getByPlaceholder("Nhập email").fill(process.env.FIREBASE_TEST_EMAIL);
  await page.getByPlaceholder("Nhập mật khẩu").fill(process.env.FIREBASE_TEST_PASSWORD);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await page.waitForURL(/\/(welcome|dashboard)$/);
  if (new URL(page.url()).pathname === "/welcome") {
    await page.getByRole("slider", { name: "Kéo sang phải để bắt đầu", exact: true }).press("Enter");
  }
  await page.waitForURL("**/dashboard");
  await page.goto(`${baseUrl}/chat`);
  await page.getByText("Bạn chưa có công việc nào", { exact: true }).waitFor();
  console.log("PASS browser login and confirmed empty state");

  const reindexResponse = page.waitForResponse((response) => response.url().endsWith("/api/documents/reindex") && response.request().method() === "POST");
  const fileName = `${runId}.txt`;
  const text = `Báo cáo dự án. Mã xác minh riêng của báo cáo cuối cùng là ${marker}. Cần rà soát báo cáo trước khi nộp.`;
  await page.locator('input[type="file"]').setInputFiles({ name: fileName, mimeType: "text/plain", buffer: Buffer.from(text) });
  const reindex = await (await reindexResponse).json();
  assert.equal(reindex.retrievalMode, "semantic");
  console.log("PASS browser upload and real embedding index");

  const qaResponses = Promise.all([
    page.waitForResponse((response) => response.url().endsWith("/api/documents/search") && response.request().method() === "POST").then((response) => response.json()),
    page.waitForResponse((response) => response.url().endsWith("/chat") && response.request().method() === "POST").then((response) => response.json()),
  ]);
  await page.getByPlaceholder("Hỏi TamCam AI về công việc của bạn...").fill("Mã xác minh riêng của báo cáo cuối cùng trong tài liệu là gì?");
  await page.getByPlaceholder("Hỏi TamCam AI về công việc của bạn...").press("Enter");
  const [retrieval, answer] = await qaResponses;
  assert.equal(retrieval.retrieval?.retrievalMode, "semantic");
  assert.ok(["openai", "groq", "gemini"].includes(answer.metadata?.provider));
  assert.ok(String(answer.answer || answer.reply || "").includes(marker));
  console.log("PASS browser question uses native semantic retrieval and real AI answer");

  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  await page.getByPlaceholder("Hỏi TamCam AI về công việc của bạn...").fill(`Tạo lịch họp rà soát báo cáo ngày ${date} từ 09:00 đến 10:00.`);
  await page.getByPlaceholder("Hỏi TamCam AI về công việc của bạn...").press("Enter");
  const openReview = page.getByRole("button", { name: /Xem\/sửa rồi tạo|Xem & tạo lịch/ }).last();
  await openReview.click();
  const modal = page.locator(".fixed.inset-0").filter({ has: page.getByRole("heading", { name: /Duyệt.*trước khi tạo/ }) });
  await modal.waitFor();
  assert.equal(await countSchedules(), 0, "Opening review must not write a schedule");
  await modal.getByRole("button", { name: "Hủy", exact: true }).click();
  assert.equal(await countSchedules(), 0, "Cancelling review must not write a schedule");
  await openReview.click();
  await modal.getByLabel(/Tên task|Tên lịch/).fill(marker);
  assert.equal(await modal.locator('input[type="date"]').first().inputValue(), date, "Review must preserve the requested ISO date");
  for (const input of await modal.locator('input[type="date"]').all()) await input.fill(date);
  const times = modal.locator('input[type="time"]');
  await times.nth(0).fill("09:00");
  await times.nth(1).fill("10:00");
  await page.screenshot({ path: path.join(artifactDir, "review.png"), fullPage: true });
  const createdResponse = page.waitForResponse((response) => response.url().endsWith("/api/ai-actions/execute") && response.request().method() === "POST");
  await modal.getByRole("button", { name: /^(Tạo task|Tạo lịch)$/ }).dblclick({ delay: 30 });
  const created = await (await createdResponse).json();
  assert.ok(created.ok && created.verified, "Confirmed action must be verified server-side");
  assert.equal(await countSchedules(), 1, "Double-click must create exactly one schedule");
  console.log("PASS browser review, cancel without writes, confirmed creation and double-click guard");

  await page.goto(`${baseUrl}/calendar`);
  await page.getByText(marker, { exact: true }).first().waitFor();
  await page.screenshot({ path: path.join(artifactDir, "calendar.png"), fullPage: true });
  assert.equal(consoleErrors.length, 0, "No uncaught browser errors");
  console.log("PASS created schedule is visible in Calendar");
  fs.writeFileSync(path.join(artifactDir, "browser-result.json"), JSON.stringify({ runId, success: true, provider: answer.metadata.provider, model: answer.metadata.model, retrievalMode: retrieval.retrieval.retrievalMode, schedulesCreated: 1 }, null, 2));
} catch (error) {
  await page.screenshot({ path: path.join(artifactDir, "failure.png"), fullPage: true }).catch(() => {});
  console.error(`FAIL browser integration: ${String(error.message).slice(0, 400)}`);
  console.error(JSON.stringify({ browserDiagnostics: browserDiagnostics.slice(-5) }));
  fs.writeFileSync(path.join(artifactDir, "browser-result.json"), JSON.stringify({ runId, success: false, error: String(error.message).slice(0, 400), consoleErrors, browserDiagnostics }, null, 2));
  process.exitCode = 1;
} finally {
  await browser.close();
  for (const collection of ["documents", "documentVectors", "tasks", "calendarEvents", "chatConversations", "chatFeedback"]) {
    const snapshot = await db.collection(collection).where("userId", "==", uid).get();
    for (const document of snapshot.docs) await document.ref.delete();
  }
  const memories = await db.collection("users").doc(uid).collection("memories").get();
  for (const document of memories.docs) await document.ref.delete();
  await db.collection("users").doc(uid).delete();
  console.log("Deleted browser-test documents, vectors, schedules and conversations.");
}
