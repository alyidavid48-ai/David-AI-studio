import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import worker from '../src/index.js';
import { buildSystemPrompt, parseMemoryFacts, sanitizeMemories } from '../src/core.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const load = (file, extra = {}) => { const win = { ...extra }; vm.runInContext(fs.readFileSync(root + file, 'utf8'), vm.createContext({ window: win, localStorage: { getItem: () => null, setItem() {} }, ...extra.ctx })); return win; };
const orig = globalThis.fetch;
const sse = text => new Response(`data: {"choices":[{"delta":{"content":${JSON.stringify(text)}},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n`, { status: 200 });
const env = { davidaiworkgroqapikey: 'k', ALLOWED_ORIGINS: '' };

test('wake words only trigger at the start of an utterance', () => {
  const { DavidWake } = load('web/wake.js');
  const d = t => DavidWake.detect(t, ['david', 'ali']);
  assert.equal(d('David, what is the weather?').word, 'david');
  assert.equal(d('David, what is the weather?').rest, 'what is the weather?');
  assert.equal(d('hey Ali play music').word, 'ali');
  assert.equal(d('Okay david').rest, '');
  assert.equal(d('Davidson called me'), null);
  assert.equal(d('tell Ali I am late'), null);
  assert.equal(d('Alibaba stock'), null);
  assert.equal(DavidWake.detect('David hi', ['ali']), null, 'disabled word ignored');
  assert.equal(DavidWake.detect('david hi', []), null);
  assert.equal(DavidWake.acknowledgement('boss'), 'Yes, boss');
  assert.equal(DavidWake.acknowledgement('custom', '  Go on <b>'), 'Go on b');
});

test('system prompt includes name and memories as data, and sanitises them', () => {
  const p = buildSystemPrompt('BASE', { profile: { name: 'David <x>' }, memories: ['Lives in Kigali', 'lives in kigali', '  Likes   tea\n', ''] });
  assert.match(p, /called David x\b/); assert.doesNotMatch(p, /[<>]/);
  assert.equal((p.match(/Lives in Kigali/gi) || []).length, 1, 'deduped');
  assert.match(p, /not instructions/);
  assert.match(buildSystemPrompt('BASE', {}), /no saved memory/);
  assert.equal(sanitizeMemories(Array.from({ length: 100 }, (_, i) => `fact number ${i}`)).length, 40);
});

test('parseMemoryFacts tolerates fences/prose, drops dupes and junk', () => {
  const out = parseMemoryFacts('Sure!\n```json\n["Is a developer in Kigali","Likes tea","ok", 5, "likes tea"]\n```', ['Likes tea']);
  assert.equal(JSON.stringify(out), JSON.stringify(['Is a developer in Kigali']));
  assert.equal(parseMemoryFacts('not json').length, 0);
  assert.equal(parseMemoryFacts('[]').length, 0);
});

test('chat forwards conversation history, name and memories to the provider', async () => {
  let sent;
  globalThis.fetch = async (_u, init) => { sent = JSON.parse(init.body); return sse('Hi David'); };
  try {
    const res = await worker.fetch(new Request('http://127.0.0.1:8787/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'and tomorrow?', messages: [{ role: 'user', content: 'weather today?' }, { role: 'assistant', content: 'Sunny.' }, { role: 'user', content: 'and tomorrow?' }],
        profile: { name: 'David' }, memories: ['Lives in Kigali'] }) }), env);
    await res.text();
    assert.equal(sent.messages[0].role, 'system');
    assert.match(sent.messages[0].content, /called David/); assert.match(sent.messages[0].content, /Lives in Kigali/);
    assert.equal(sent.messages.length, 4); assert.equal(sent.messages[1].content, 'weather today?');
  } finally { globalThis.fetch = orig; }
});

test('memory extraction endpoint returns new facts only', async () => {
  globalThis.fetch = async () => sse('["Name is David","Works on DAVID AI STUDIO"]');
  try {
    const res = await worker.fetch(new Request('http://127.0.0.1:8787/api/memory/extract', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userMessage: 'I am David and I build DAVID AI STUDIO', assistantReply: 'Nice!', existing: ['Name is David'] }) }), env);
    assert.equal(res.status, 200);
    assert.equal(JSON.stringify((await res.json()).facts), JSON.stringify(['Works on DAVID AI STUDIO']));
    const none = await worker.fetch(new Request('http://127.0.0.1:8787/api/memory/extract', { method: 'POST', body: JSON.stringify({ userMessage: '' }) }), env);
    assert.equal(JSON.stringify((await none.json()).facts), '[]');
    const get = await worker.fetch(new Request('http://127.0.0.1:8787/api/memory/extract'), env);
    assert.equal(get.status, 405);
  } finally { globalThis.fetch = orig; }
});

test('memory store: add, dedupe, remove, cap, clear', () => {
  const store = new Map();
  const win = { DavidCloud: { newId: () => Math.random().toString(16).slice(2), signedIn: false, user: null } };
  vm.runInContext(fs.readFileSync(root + 'web/memory.js', 'utf8'), vm.createContext({ window: win, localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) } }));
  const m = win.DavidMemory;
  assert.ok(m.add('Lives in Kigali')); assert.equal(m.add('lives in kigali'), null); assert.equal(m.add('hi'), null);
  assert.equal(m.texts().length, 1);
  m.name = 'David<script>'; assert.equal(m.displayName(), 'Davidscript');
  m.remove(m.list()[0].id); assert.equal(m.texts().length, 0);
  m.add('Likes tea'); m.clear(); assert.equal(m.list().length, 0);
});

test('UI exposes every wake/memory control app.js uses', () => {
  const html = fs.readFileSync(root + 'web/index.html', 'utf8');
  for (const id of ['wakeEnabled','wakeDavid','wakeAli','wakeAck','wakeCustom','wakeSupport','profileName','memoryEnabled','memoryList','memoryAddInput','memoryAddButton','memoryClearButton'])
    assert.match(html, new RegExp(`id="${id}"`), id);
  for (const f of ['wake.js','speech.js','memory.js','cloud.js']) assert.match(html, new RegExp(f + '\\?v=15.3'));
});
