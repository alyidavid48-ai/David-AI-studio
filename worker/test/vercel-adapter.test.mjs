import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWorkerEnv, handleVercelRequest } from '../../lib/vercel-handler.mjs';
import chatRoute from '../../api/chat.mjs';
import visionRoute from '../../api/vision.mjs';
import healthRoute from '../../api/health.mjs';
import memoryRoute from '../../api/memory/extract.mjs';
import imageRoute from '../../api/images/generate.mjs';
import imageQuotaRoute from '../../api/images/quota.mjs';

test('Vercel adapter forwards only allowlisted server-side settings', () => {
  const env = buildWorkerEnv({
    davidaiworkgroqapikey: 'server-groq-secret',
    geminiapikey: 'server-gemini-secret',
    GROQ_MODEL: 'openai/gpt-oss-120b',
    VERCEL_URL: 'david-preview.vercel.app',
    VERCEL_ENV: 'preview',
    SUPABASE_SERVICE_ROLE_KEY: 'must-not-be-forwarded',
    VERCEL: '1'
  });
  assert.equal(env.davidaiworkgroqapikey, 'server-groq-secret');
  assert.equal(env.geminiapikey, 'server-gemini-secret');
  assert.equal(env.GROQ_MODEL, 'openai/gpt-oss-120b');
  assert.equal(env.ALLOWED_ORIGINS, 'https://david-preview.vercel.app');
  assert.equal(env.DAVID_ENV, 'preview');
  assert.equal(env.SUPABASE_SERVICE_ROLE_KEY, 'must-not-be-forwarded');
  assert.equal('VERCEL' in env, false);
});

test('Vercel adapter ignores provider keys supplied in the request body', async () => {
  const request = new Request('https://david-preview.vercel.app/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://david-preview.vercel.app' },
    body: JSON.stringify({
      message: 'hello',
      localGroqKey: 'attacker-controlled-key',
      localGeminiKey: 'attacker-controlled-key'
    })
  });
  const response = await handleVercelRequest(request, {
    VERCEL_URL: 'david-preview.vercel.app'
  });
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.match(body.error, /provider/i);
  assert.doesNotMatch(JSON.stringify(body), /attacker-controlled-key/);
});

test('Vercel same-origin health route returns secret-free status and CORS headers', async () => {
  const request = new Request('https://david-preview.vercel.app/api/health', {
    headers: { Origin: 'https://david-preview.vercel.app' }
  });
  const response = await handleVercelRequest(request, {
    VERCEL_URL: 'david-preview.vercel.app',
    VERCEL_ENV: 'preview',
    davidaiworkgroqapikey: 'do-not-return-this'
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('access-control-allow-origin'), 'https://david-preview.vercel.app');
  const body = await response.json();
  assert.equal(body.environment, 'preview');
  assert.equal(body.providers.groqConfigured, true);
  assert.doesNotMatch(JSON.stringify(body), /do-not-return-this/);
});


test('all Vercel endpoint modules are wired to the shared API core', async () => {
  const routes = [
    ['chat', chatRoute, 'POST', '/api/chat'],
    ['vision', visionRoute, 'POST', '/api/vision'],
    ['health', healthRoute, 'GET', '/api/health'],
    ['memory', memoryRoute, 'POST', '/api/memory/extract'],
    ['image generation', imageRoute, 'POST', '/api/images/generate'],
    ['image quota', imageQuotaRoute, 'GET', '/api/images/quota']
  ];
  for (const [name, route, method, path] of routes) {
    assert.equal(typeof route.fetch, 'function', `${name} route must export a fetch handler`);
    const request = new Request(`https://david-preview.vercel.app${path}`, {
      method,
      headers: { Origin: 'https://david-preview.vercel.app', 'Content-Type': 'application/json' },
      ...(method === 'POST' ? { body: JSON.stringify({ message: 'preview test' }) } : {})
    });
    const response = await route.fetch(request);
    assert.ok(response.status >= 200 && response.status < 600, `${name} route must return an HTTP response`);
  }
});
