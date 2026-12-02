import test from 'node:test';
import assert from 'node:assert/strict';
import { handleVercelRequest } from '../../lib/vercel-handler.mjs';
import chatRoute from '../../api/chat.mjs';
import visionRoute from '../../api/vision.mjs';
import healthRoute from '../../api/health.mjs';
import memoryRoute from '../../api/memory/extract.mjs';

const BASE = 'https://davidaibanked-preview.alyidavid48.workers.dev';

test('Vercel bridge forwards same-origin chat to Cloudflare without browser Origin', async () => {
  const originalFetch = globalThis.fetch;
  let calledUrl;
  let calledInit;

  globalThis.fetch = async (url, init) => {
    calledUrl = String(url);
    calledInit = init;
    return new Response('data: {"text":"Hello"}\n\ndata: {"done":true}\n\n', {
      status: 200,
      headers: { 'Content-Type': 'text/event-stream' }
    });
  };

  try {
    const request = new Request('https://david-preview.vercel.app/api/chat', {
      method: 'POST',
      headers: {
        Origin: 'https://david-preview.vercel.app',
        'Content-Type': 'application/json',
        Accept: 'text/event-stream'
      },
      body: JSON.stringify({ message: 'Hello DAVID AI' })
    });

    const response = await handleVercelRequest(request, {
      DAVID_AI_API_BASE_URL: BASE
    });

    assert.equal(response.status, 200);
    assert.equal(calledUrl, BASE + '/api/chat');
    assert.equal(calledInit.method, 'POST');
    assert.equal(calledInit.headers.has('origin'), false);
    assert.match(await response.text(), /Hello/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Vercel bridge uses the development Preview Worker when no environment variable is supplied', async () => {
  const originalFetch = globalThis.fetch;
  let calledUrl;

  globalThis.fetch = async (url) => {
    calledUrl = String(url);
    return Response.json({ ok: true }, { status: 200 });
  };

  try {
    const request = new Request('https://david-preview.vercel.app/api/health');
    const response = await handleVercelRequest(request, {});
    assert.equal(response.status, 200);
    assert.equal(calledUrl, BASE + '/api/health');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Vercel bridge rejects unsafe upstream configuration', async () => {
  const request = new Request('https://david-preview.vercel.app/api/health');
  const unsafe = await handleVercelRequest(request, {
    DAVID_AI_API_BASE_URL: 'http://example.com'
  });
  assert.equal(unsafe.status, 503);
});

test('Vercel bridge does not allow arbitrary API paths or methods', async () => {
  const unknown = await handleVercelRequest(
    new Request('https://david-preview.vercel.app/api/admin'),
    { DAVID_AI_API_BASE_URL: BASE }
  );
  assert.equal(unknown.status, 404);

  const method = await handleVercelRequest(
    new Request('https://david-preview.vercel.app/api/chat', { method: 'DELETE' }),
    { DAVID_AI_API_BASE_URL: BASE }
  );
  assert.equal(method.status, 405);
});

test('Vercel endpoint modules are wired to the shared bridge', async () => {
  const originalFetch = globalThis.fetch;
  const calledUrls = [];

  globalThis.fetch = async (url) => {
    calledUrls.push(String(url));
    return Response.json({ ok: true }, { status: 200 });
  };

  try {
    const routes = [
      [chatRoute, 'POST', '/api/chat'],
      [visionRoute, 'POST', '/api/vision'],
      [healthRoute, 'GET', '/api/health'],
      [memoryRoute, 'POST', '/api/memory/extract']
    ];

    for (const [route, method, path] of routes) {
      assert.equal(typeof route.fetch, 'function');
      const request = new Request('https://david-preview.vercel.app' + path, {
        method,
        headers: { 'Content-Type': 'application/json' },
        ...(method === 'POST' ? { body: JSON.stringify({ message: 'test' }) } : {})
      });
      const response = await route.fetch(request);
      assert.equal(response.status, 200, path + ' should use the shared bridge');
    }

    assert.deepEqual(calledUrls, [
      BASE + '/api/chat',
      BASE + '/api/vision',
      BASE + '/api/health',
      BASE + '/api/memory/extract'
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
