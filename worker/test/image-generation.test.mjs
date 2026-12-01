import test from 'node:test';
import assert from 'node:assert/strict';
import { handleImageGeneration, handleImageQuota } from '../src/image-generation.js';

const env = {
  SUPABASE_URL: 'https://db.example.test', SUPABASE_ANON_KEY: 'anon-test',
  SUPABASE_SERVICE_ROLE_KEY: 'service-test', GEMINI_API_KEY: 'gemini-test'
};
const request = (path, body, token = 'user-token') => new Request(`https://studio.example.test${path}`, {
  method: path.endsWith('/quota') ? 'GET' : 'POST',
  headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
  body: body ? JSON.stringify(body) : undefined
});
const originalFetch = globalThis.fetch;

test('image generation requires a valid signed-in account', async () => {
  let providerCalled = false;
  globalThis.fetch = async url => {
    if (String(url).includes('/auth/v1/user')) return new Response('{}', { status: 401 });
    providerCalled = true; return new Response('{}');
  };
  try {
    const response = await handleImageGeneration(request('/api/images/generate', { prompt: 'A lake' }), env);
    assert.equal(response.status, 401);
    assert.equal((await response.json()).code, 'invalid_session');
    assert.equal(providerCalled, false);
  } finally { globalThis.fetch = originalFetch; }
});

test('quota denial does not call the image provider', async () => {
  let providerCalled = false;
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    if (u.includes('/auth/v1/user')) return Response.json({ id: '11111111-1111-4111-8111-111111111111' });
    if (u.includes('/rpc/reserve_image_generation')) return Response.json(null);
    if (u.includes('/image_generation_usage?')) return Response.json([{ successful_images: 6, reserved_images: 0 }]);
    providerCalled = true; return Response.json({});
  };
  try {
    const response = await handleImageGeneration(request('/api/images/generate', { prompt: 'A quiet mountain lake', idempotency_key: 'test-key-0001' }), env);
    const data = await response.json();
    assert.equal(response.status, 429);
    assert.equal(data.code, 'daily_image_limit_reached');
    assert.equal(data.successful, 6);
    assert.equal(providerCalled, false);
  } finally { globalThis.fetch = originalFetch; }
});

test('one image is saved and the reservation is finalized only after storage', async () => {
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url); calls.push(u);
    if (u.includes('/auth/v1/user')) return Response.json({ id: '11111111-1111-4111-8111-111111111111' });
    if (u.includes('/rpc/reserve_image_generation')) return Response.json('22222222-2222-4222-8222-222222222222');
    if (u.includes('generativelanguage.googleapis.com')) return Response.json({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: 'iVBORw0KGgo=' } }] } }] });
    if (u.includes('/storage/v1/object/generated-images/')) return new Response('', { status: 200 });
    if (u.includes('/rest/v1/assets')) return Response.json([{ id: '33333333-3333-4333-8333-333333333333' }]);
    if (u.includes('/storage/v1/object/sign/')) return Response.json({ signedURL: '/object/sign/generated-images/u/a.png?token=abc' });
    if (u.includes('/rpc/finalize_image_generation')) return Response.json(true);
    if (u.includes('/image_generation_usage?')) return Response.json([{ successful_images: 1, reserved_images: 0 }]);
    throw new Error(`Unexpected fetch ${u}`);
  };
  try {
    const response = await handleImageGeneration(request('/api/images/generate', { prompt: 'A cinematic sunrise above Kigali', idempotency_key: 'test-key-0002' }), env);
    const data = await response.json();
    assert.equal(response.status, 200);
    assert.equal(data.ok, true);
    assert.equal(data.quota.limit, 6);
    assert.equal(data.quota.remaining, 5);
    assert.match(data.imageUrl, /^https:\/\/db\.example\.test\/storage\/v1\/object\/sign\//);
    assert.ok(calls.findIndex(x => x.includes('/storage/v1/object/generated-images/')) < calls.findIndex(x => x.includes('/rpc/finalize_image_generation')));
  } finally { globalThis.fetch = originalFetch; }
});

test('provider failure releases reservation and does not finalize usage', async () => {
  const calls = [];
  globalThis.fetch = async url => {
    const u = String(url); calls.push(u);
    if (u.includes('/auth/v1/user')) return Response.json({ id: '11111111-1111-4111-8111-111111111111' });
    if (u.includes('/rpc/reserve_image_generation')) return Response.json('22222222-2222-4222-8222-222222222222');
    if (u.includes('generativelanguage.googleapis.com')) return Response.json({ error: { message: 'provider unavailable' } }, { status: 503 });
    if (u.includes('/rpc/release_image_generation')) return Response.json(true);
    throw new Error(`Unexpected fetch ${u}`);
  };
  try {
    const response = await handleImageGeneration(request('/api/images/generate', { prompt: 'A mountain', idempotency_key: 'test-key-0003' }), env);
    const data = await response.json();
    assert.equal(response.status, 502);
    assert.equal(data.code, 'image_provider_503');
    assert.ok(calls.some(x => x.includes('/rpc/release_image_generation')));
    assert.ok(!calls.some(x => x.includes('/rpc/finalize_image_generation')));
  } finally { globalThis.fetch = originalFetch; }
});

test('quota endpoint requires auth and returns six-image allowance', async () => {
  globalThis.fetch = async url => {
    const u = String(url);
    if (u.includes('/auth/v1/user')) return Response.json({ id: '11111111-1111-4111-8111-111111111111' });
    if (u.includes('/image_generation_usage?')) return Response.json([{ successful_images: 2, reserved_images: 1 }]);
    throw new Error(`Unexpected fetch ${u}`);
  };
  try {
    const response = await handleImageQuota(request('/api/images/quota'), env);
    const data = await response.json();
    assert.equal(response.status, 200);
    assert.equal(data.limit, 6);
    assert.equal(data.remaining, 3);
    assert.equal(data.reserved, 1);
  } finally { globalThis.fetch = originalFetch; }
});
