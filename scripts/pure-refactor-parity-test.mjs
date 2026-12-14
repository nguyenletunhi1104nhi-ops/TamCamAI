import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import * as chat from '../src/utils/chatConversationText.js';
import * as text from '../server/utils/documentText.js';
const require = createRequire(new URL('../server/package.json', import.meta.url));
const zip = await require('jszip').loadAsync(await fs.readFile('artifacts/stabilization/2026-12-14/baseline/source-before.zip'));
const oldChatSource = await zip.file('src/pages/Chat/Chat.jsx').async('string');
const oldChat = vm.runInNewContext(oldChatSource.slice(oldChatSource.indexOf('  const fixMojibake ='), oldChatSource.indexOf('  const getChatUploadErrorMessage =')) + '\n({fixMojibake,getConversationTitle,buildConversationSummarySnapshot})', { Uint8Array, TextDecoder, Date });
for (const input of ['', undefined, 'Học bài ngày mai', 'Tiáº¿ng Viá»‡t', 'Đúng tiếng Việt', '<script>literal</script>']) assert.equal(chat.fixMojibake(input), oldChat.fixMojibake(input));
for (const input of [[], [{ role: 'assistant', content: 'Xin chào' }], [{ role: 'user', content: 'đ'.repeat(100) }], Array.from({ length: 14 }, (_, i) => ({ role: i % 2 ? 'user' : 'assistant', content: `Tin ${i} ` + 'x'.repeat(600), intent: 'fixture' }))]) {
  assert.equal(chat.getConversationTitle(input), oldChat.getConversationTitle(input));
  const actual = chat.buildConversationSummarySnapshot(input), before = oldChat.buildConversationSummarySnapshot(input);
  assert.ok(Number.isFinite(Date.parse(actual.updatedAt))); delete actual.updatedAt; delete before.updatedAt;
  assert.deepEqual(actual, JSON.parse(JSON.stringify(before)));
}
const oldDocument = await zip.file('server/utils/extractTasks.js').async('string');
const oldText = vm.runInNewContext(oldDocument.slice(oldDocument.indexOf('function normalizeText(text)'), oldDocument.indexOf('function splitDocumentBlocks(text)')) + '\n({normalizeText,toSearchText,splitSentences})');
for (const input of ['', null, '  Viết\t báo cáo\r\n\nNộp thứ sáu. Học bài; Chuẩn bị kiểm tra!  ', 'ĐỒ ÁN Machine Learning', 'A. B.\nNgắn;Dòng đủ dài']) {
  for (const key of Object.keys(text)) assert.deepEqual(JSON.parse(JSON.stringify(text[key](input))), JSON.parse(JSON.stringify(oldText[key](input))));
}
const env = { PYTHON_DOTENV_DISABLED: '1' }; for (const key of ['SystemRoot', 'WINDIR', 'PATH', 'TEMP', 'TMP']) if (process.env[key]) env[key] = process.env[key];
const python = spawnSync(path.resolve('ai-service/.venv/Scripts/python.exe'), ['-B', '-X', 'utf8', 'scripts/fixtures/prompt-context-parity.py'], { env, encoding: 'utf8', timeout: 20000 });
assert.equal(python.status, 0, python.stderr); console.log(python.stdout.trim());
console.log('PASS Chat text/title/summary and extraction text helpers match immutable baseline; no provider');
