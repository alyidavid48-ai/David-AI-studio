import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';

const originalFetch = globalThis.fetch;

test('chat endpoint streams text and an explicit completion event', async () => {
  globalThis.fetch = async () => new Response(
    'data: {"choices":[{"delta":{"content":"Hello "}}]}\n\ndata: {"choices":[{"delta":{"content":"David."}}]}\n\ndata: [DONE]\n\n',
    { status: 200, headers: { 'Content-Type': 'text/event-stream' } }
  );
  try {
    const request = new Request('http://127.0.0.1:8787/api/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Say hello.' })
    });
    const response = await worker.fetch(request, {
      davidaiworkgroqapikey: 'test-key', GROQ_MODEL: 'test-model',
      ALLOWED_ORIGINS: 'http://127.0.0.1:4173'
    });
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /text\/event-stream/);
    const body = await response.text();
    assert.match(body, /"text":"Hello "/);
    assert.match(body, /"text":"David\."/);
    assert.match(body, /"done":true/);
    assert.match(body, /"completed":true/);
  } finally { globalThis.fetch = originalFetch; }
});

test('chat endpoint falls back to Gemini when Groq rejects before streaming', async () => {
  let calls = 0;
  globalThis.fetch = async url => {
    calls += 1;
    if (String(url).includes('api.groq.com')) return new Response('rate limited', { status: 429 });
    return new Response('data: {"candidates":[{"content":{"parts":[{"text":"Gemini fallback"}]},"finishReason":"STOP"}]}\n\n', {
      status: 200, headers: { 'Content-Type': 'text/event-stream' }
    });
  };
  try {
    const request = new Request('http://127.0.0.1:8787/api/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Test fallback.' })
    });
    const response = await worker.fetch(request, {
      davidaiworkgroqapikey: 'test-groq', geminiapikey: 'test-gemini',
      GROQ_MODEL: 'test-groq-model', GEMINI_MODEL: 'test-gemini-model'
    });
    const body = await response.text();
    assert.equal(calls, 2);
    assert.match(body, /Gemini fallback/);
    assert.match(body, /"provider":"gemini"/);
    assert.match(body, /"done":true/);
  } finally { globalThis.fetch = originalFetch; }
});

test('vision endpoint validates image bytes and returns a provider explanation', async () => {
  globalThis.fetch = async () => new Response(JSON.stringify({
    candidates: [{ content: { parts: [{ text: 'A simple test image.' }] } }]
  }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  try {
    const form = new FormData();
    const pngHeader = new Uint8Array([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a,0,0,0,0]);
    form.append('image', new Blob([pngHeader], { type: 'image/png' }), 'test.png');
    form.append('question', 'Describe this.');
    const request = new Request('http://127.0.0.1:8787/api/vision', { method: 'POST', body: form });
    const response = await worker.fetch(request, { geminiapikey: 'test-gemini', GEMINI_MODEL: 'test-vision-model' });
    assert.equal(response.status, 200);
    const data = await response.json();
    assert.equal(data.reply, 'A simple test image.');
    assert.equal(data.provider, 'gemini');
  } finally { globalThis.fetch = originalFetch; }
});

test('vision endpoint rejects MIME spoofing', async () => {
  const form = new FormData();
  form.append('image', new Blob([new Uint8Array([0,1,2,3])], { type: 'image/png' }), 'fake.png');
  const request = new Request('http://127.0.0.1:8787/api/vision', { method: 'POST', body: form });
  const response = await worker.fetch(request, { geminiapikey: 'test-gemini' });
  assert.equal(response.status, 415);
  const data = await response.json();
  assert.equal(data.code, 'image_signature_mismatch');
});


test('known API route rejects unsupported HTTP methods with 405', async () => {
  const request = new Request('http://127.0.0.1:8787/api/chat', { method: 'GET' });
  const response = await worker.fetch(request, {});
  assert.equal(response.status, 405);
  const data = await response.json();
  assert.equal(data.code, 'method_not_allowed');
});


test('chat stream is marked incomplete when the provider ends without a completion marker', async () => {
  globalThis.fetch = async () => new Response(
    'data: {"choices":[{"delta":{"content":"Partial answer"}}]}\n\n',
    { status: 200, headers: { 'Content-Type': 'text/event-stream' } }
  );
  try {
    const request = new Request('http://127.0.0.1:8787/api/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Test interrupted stream.' })
    });
    const response = await worker.fetch(request, {
      davidaiworkgroqapikey: 'test-key', GROQ_MODEL: 'test-model'
    });
    const body = await response.text();
    assert.match(body, /"interrupted":true/);
    assert.match(body, /"completed":false/);
  } finally { globalThis.fetch = originalFetch; }
});
