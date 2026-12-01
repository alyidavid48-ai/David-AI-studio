import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const docs = require('../../web/docs.js');
const app = readFileSync(new URL('../../web/app.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../../web/index.html', import.meta.url), 'utf8');

test('classifies file kinds', () => {
  assert.equal(docs.kind({ name: 'a.py', type: '' }), 'text');
  assert.equal(docs.kind({ name: 'a.DOCX', type: '' }), 'docx');
  assert.equal(docs.kind({ name: 'a.pdf', type: 'application/pdf' }), 'pdf');
  assert.equal(docs.kind({ name: 'a.png', type: 'image/png' }), 'image');
  assert.equal(docs.kind({ name: 'a.exe', type: '' }), 'unsupported');
  assert.match(docs.unsupportedReason({ name: 'a.pdf', type: 'application/pdf' }), /PDF/);
});
test('reads text and truncates long files', async () => {
  const small = await docs.extractText(new File(['name,age\nAda,36'], 'p.csv'));
  assert.match(small.text, /Ada/); assert.equal(small.truncated, false);
  const big = await docs.extractText(new File(['x'.repeat(docs.MAX_CHARS + 500)], 'b.txt'));
  assert.equal(big.truncated, true); assert.equal(big.text.length, docs.MAX_CHARS);
  assert.ok(docs.buildPrompt('b.txt', big, 'Summarize').length < 20000);
});
test('rejects empty, oversized and unsupported files', async () => {
  await assert.rejects(docs.extractText(new File(['   '], 'e.txt')), /No readable text/);
  await assert.rejects(docs.extractText(new File(['x'], 'a.pdf', { type: 'application/pdf' })), /PDF/);
  const huge = { name: 'h.txt', type: 'text/plain', size: docs.MAX_FILE_BYTES + 1 };
  await assert.rejects(docs.extractText(huge), /5 MB/);
});
test('extracts text from a real DOCX', async () => {
  const bytes = readFileSync(new URL('./fixtures/sample.docx', import.meta.url));
  const r = await docs.extractText(new File([bytes], 'sample.docx'));
  assert.match(r.text, /Hello DAVID & team/); assert.match(r.text, /Second line/);
});
test('app wires documents into the existing chat path and keeps the UI unchanged', () => {
  assert.doesNotMatch(app, /Document processing is not connected yet/);
  assert.match(app, /DavidDocs/);
  assert.match(html, /docs\.js\?v=15.3/);
  assert.match(html, /id="attachButton"/); assert.match(html, /id="openVoicePanel"/);
});
