import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import { discoverProviders, chainFor, markFailure, buildRequest, publicSummary } from '../src/providers.js';

const originalFetch = globalThis.fetch;
const sse = text => new Response(`data: {"choices":[{"delta":{"content":"${text}"},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n`, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
const chat = (env) => worker.fetch(new Request('http://127.0.0.1:8787/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: 'hi' }) }), { ALLOWED_ORIGINS: 'http://127.0.0.1:4173', ...env });

test('providers switch on only when their key exists (existing secret names still work)', () => {
  assert.deepEqual(discoverProviders({}).available, []);
  const ids = e => discoverProviders(e).available.map(p => p.id);
  assert.deepEqual(ids({ davidaiworkgroqapikey: 'k' }), ['groq']);
  assert.deepEqual(ids({ GEMINI_API_KEY: 'k' }), ['gemini']);
  assert.deepEqual(ids({ geminiapikey: 'k', davidaiworkgroqapikey: 'k' }), ['groq', 'gemini']);
});
test('new providers need a key and a model; never guessed', () => {
  const env = { OPENROUTER_API_KEY: 'k', MISTRAL_API_KEY: 'k', MISTRAL_MODEL: 'some-model' };
  const r = discoverProviders(env);
  assert.deepEqual(r.available.map(p => p.id), ['mistral']);
  assert.deepEqual(r.skipped, [{ id: 'openrouter', reason: 'model name not set' }]);
});
test('any OpenAI-compatible service can be added with env vars only; http is rejected', () => {
  const ok = discoverProviders({ AI_PROVIDER_ACME_KEY: 'k', AI_PROVIDER_ACME_URL: 'https://api.acme.test/v1/chat/completions', AI_PROVIDER_ACME_MODEL: 'm1' });
  assert.equal(ok.available[0].id, 'acme');
  const bad = discoverProviders({ AI_PROVIDER_ACME_KEY: 'k', AI_PROVIDER_ACME_URL: 'http://insecure.test', AI_PROVIDER_ACME_MODEL: 'm1' });
  assert.equal(bad.available.length, 0);
  assert.match(bad.skipped[0].reason, /https/);
});
test('order: groq, gemini, others; AI_PROVIDER_ORDER overrides; vision uses capable providers only', () => {
  const env = { davidaiworkgroqapikey: 'k', geminiapikey: 'k', MISTRAL_API_KEY: 'k', MISTRAL_MODEL: 'm' };
  assert.deepEqual(chainFor(env).map(p => p.id), ['groq', 'gemini', 'mistral']);
  assert.deepEqual(chainFor({ ...env, AI_PROVIDER_ORDER: 'mistral,gemini' }).map(p => p.id), ['mistral', 'gemini', 'groq']);
  assert.deepEqual(chainFor(env, 'vision').map(p => p.id), ['gemini']);
});
test('a failing provider is tried last, never removed; request errors do not trigger cooldown', () => {
  const env = { davidaiworkgroqapikey: 'k', geminiapikey: 'k' };
  markFailure(env, 'groq', 429);
  assert.deepEqual(chainFor(env).map(p => p.id), ['gemini', 'groq']);
  const env2 = { davidaiworkgroqapikey: 'k', geminiapikey: 'k' };
  markFailure(env2, 'groq', 400);
  assert.deepEqual(chainFor(env2).map(p => p.id), ['groq', 'gemini']);
  assert.deepEqual(chainFor({ davidaiworkgroqapikey: 'k' }).map(p => p.id), ['groq']);
});
test('chat falls through three providers automatically and reports which answered', async () => {
  const calls = [];
  globalThis.fetch = async url => {
    calls.push(String(url));
    if (String(url).includes('groq.com')) return new Response('down', { status: 503 });
    if (String(url).includes('generativelanguage')) return new Response('quota', { status: 429 });
    return sse('Hello from the third provider');
  };
  try {
    const res = await chat({ davidaiworkgroqapikey: 'k', geminiapikey: 'k', MISTRAL_API_KEY: 'k', MISTRAL_MODEL: 'm' });
    const body = await res.text();
    assert.equal(calls.length, 3);
    assert.match(body, /third provider/); assert.match(body, /"provider":"mistral"/);
  } finally { globalThis.fetch = originalFetch; }
});
test('health lists provider ids and status but never keys', async () => {
  const res = await worker.fetch(new Request('http://127.0.0.1:8787/api/health'), { davidaiworkgroqapikey: 'SECRET-123', MISTRAL_API_KEY: 'SECRET-456', MISTRAL_MODEL: 'm' });
  const text = await res.text();
  assert.doesNotMatch(text, /SECRET/);
  assert.match(text, /"id":"groq"/); assert.match(text, /"id":"mistral"/);
  assert.equal(buildRequest(discoverProviders({ MISTRAL_API_KEY: 'k', MISTRAL_MODEL: 'm' }).available[0], [{ role: 'user', content: 'x' }]).init.headers.Authorization, 'Bearer k');
  assert.ok(publicSummary({}).available.length === 0);
});
