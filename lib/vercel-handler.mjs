const API_PATHS = new Set(['/api/health', '/api/chat', '/api/vision', '/api/memory/extract']);

function upstreamBase(source = process.env) {
  const raw = String(source?.DAVID_AI_API_BASE_URL || 'https://davidaibanked-preview.alyidavid48.workers.dev').trim()
  if (!raw) throw new Error('DAVID_AI_API_BASE_URL is not configured for this Vercel deployment.');
  const parsed = new URL(raw);
  if (parsed.protocol !== 'https:' || parsed.pathname !== '/' || parsed.search || parsed.hash || parsed.username || parsed.password) {
    throw new Error('DAVID_AI_API_BASE_URL must be an HTTPS origin without credentials, path or query.');
  }
  return parsed.origin;
}

/* Same-origin Vercel bridge. The browser never calls Cloudflare directly. */
export async function handleVercelRequest(request, source = process.env) {
  const incoming = new URL(request.url);

  if (!API_PATHS.has(incoming.pathname)) {
    return Response.json({ error: 'API route not found.', code: 'route_not_found' }, { status: 404 });
  }
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
  }
  if (!['GET', 'POST'].includes(request.method)) {
    return Response.json({ error: 'Method not allowed.', code: 'method_not_allowed' }, { status: 405 });
  }

  let base;
  try {
    base = upstreamBase(source);
  } catch (error) {
    return Response.json({ error: error.message, code: 'upstream_not_configured' }, { status: 503 });
  }

  const target = new URL(incoming.pathname + incoming.search, base);
  const headers = new Headers(request.headers);

  // This is now a server-to-server request, not a browser CORS request.
  for (const name of ['origin', 'host', 'connection', 'content-length']) {
    headers.delete(name);
  }

  const init = { method: request.method, headers, redirect: 'manual' };
  if (request.method !== 'GET') init.body = await request.arrayBuffer();

  try {
    const upstream = await fetch(target, init);
    const responseHeaders = new Headers(upstream.headers);
    responseHeaders.set('Cache-Control', 'no-store');

    for (const name of [
      'Access-Control-Allow-Origin',
      'Access-Control-Allow-Credentials',
      'Access-Control-Allow-Headers',
      'Access-Control-Allow-Methods'
    ]) responseHeaders.delete(name);

    // Preserve the upstream SSE response body as a live stream.
    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders
    });
  } catch (_) {
    return Response.json({
      error: 'Could not reach the configured development AI service.',
      code: 'upstream_unreachable'
    }, { status: 502 });
  }
}
