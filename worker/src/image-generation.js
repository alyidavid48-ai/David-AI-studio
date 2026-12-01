const randomUUID = () => globalThis.crypto.randomUUID();

const MAX_PROMPT = 4000;
const DEFAULT_MODEL = 'gemini-3.1-flash-lite-image';
const DEFAULT_BUCKET = 'generated-images';

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}
function bearer(request) {
  const value = request.headers.get('Authorization') || '';
  const match = /^Bearer\s+(.+)$/i.exec(value);
  return match ? match[1].trim() : '';
}
function kigaliDateKey(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Kigali', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const values = Object.fromEntries(parts.map(p => [p.type, p.value]));
  return `${values.year}-${values.month}-${values.day}`;
}
function envConfig(env) {
  return {
    url: String(env.SUPABASE_URL || '').replace(/\/+$/, ''),
    anon: String(env.SUPABASE_ANON_KEY || ''),
    service: String(env.SUPABASE_SERVICE_ROLE_KEY || ''),
    gemini: String(env.geminiapikey || env.GEMINI_API_KEY || ''),
    model: String(env.GEMINI_IMAGE_MODEL || DEFAULT_MODEL),
    bucket: String(env.GENERATED_IMAGES_BUCKET || DEFAULT_BUCKET)
  };
}
async function readJson(response) {
  return response.json().catch(() => ({}));
}
async function requireUser(request, cfg) {
  const token = bearer(request);
  if (!token) return { error: json({ error: 'Sign in to generate and save images.', code: 'authentication_required' }, 401) };
  const response = await fetch(`${cfg.url}/auth/v1/user`, { headers: { apikey: cfg.anon, Authorization: `Bearer ${token}` } });
  const user = await readJson(response);
  if (!response.ok || !user?.id) return { error: json({ error: 'Your session is invalid or expired. Please sign in again.', code: 'invalid_session' }, 401) };
  return { user };
}
function adminHeaders(cfg, extra = {}) {
  return { apikey: cfg.service, Authorization: `Bearer ${cfg.service}`, ...extra };
}
async function rpc(cfg, name, body) {
  const response = await fetch(`${cfg.url}/rest/v1/rpc/${name}`, {
    method: 'POST', headers: adminHeaders(cfg, { 'Content-Type': 'application/json' }), body: JSON.stringify(body)
  });
  const data = await readJson(response);
  if (!response.ok) {
    const detail = String(data?.message || data?.details || '');
    if (detail.includes('duplicate_idempotency_key')) throw new Error('duplicate_idempotency_key');
    throw new Error(`database_${name}_${response.status}`);
  }
  return data;
}
async function getUsage(cfg, userId, usageDate) {
  const query = new URLSearchParams({ select: 'successful_images,reserved_images', user_id: `eq.${userId}`, usage_date: `eq.${usageDate}`, limit: '1' });
  const response = await fetch(`${cfg.url}/rest/v1/image_generation_usage?${query}`, { headers: adminHeaders(cfg) });
  const rows = await readJson(response);
  if (!response.ok) throw new Error('database_usage_read_failed');
  return rows?.[0] || { successful_images: 0, reserved_images: 0 };
}
async function generateWithGemini(cfg, prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent?key=${encodeURIComponent(cfg.gemini)}`;
  const response = await fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: `Create exactly one polished image from this description. Return one image only. Do not return multiple variations.\n\n${prompt}` }] }],
      generationConfig: { responseModalities: ['TEXT', 'IMAGE'], candidateCount: 1, imageConfig: { aspectRatio: '1:1' } }
    })
  });
  const data = await readJson(response);
  if (!response.ok) throw new Error(`image_provider_${response.status}`);
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const imagePart = parts.find(part => part?.inlineData?.data && String(part.inlineData.mimeType || '').startsWith('image/'));
  if (!imagePart) throw new Error('image_provider_returned_no_image');
  const binary = atob(imagePart.inlineData.data);
  const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
  return { bytes, mime: imagePart.inlineData.mimeType || 'image/png' };
}
async function storeImage(cfg, userId, bytes, mime) {
  const extension = mime === 'image/jpeg' ? 'jpg' : mime === 'image/webp' ? 'webp' : 'png';
  const path = `${userId}/${new Date().toISOString().slice(0, 10)}/${randomUUID()}.${extension}`;
  const upload = await fetch(`${cfg.url}/storage/v1/object/${encodeURIComponent(cfg.bucket)}/${path.split('/').map(encodeURIComponent).join('/')}`, {
    method: 'POST', headers: adminHeaders(cfg, { 'Content-Type': mime, 'x-upsert': 'false' }), body: bytes
  });
  if (!upload.ok) throw new Error(`image_storage_upload_${upload.status}`);
  const asset = await fetch(`${cfg.url}/rest/v1/assets`, {
    method: 'POST', headers: adminHeaders(cfg, { 'Content-Type': 'application/json', Prefer: 'return=representation' }),
    body: JSON.stringify([{ owner_id: userId, storage_key: path, file_name: `david-ai-${Date.now()}.${extension}`, mime_type: mime, byte_size: bytes.length, visibility: 'private', metadata: { source: 'image_generation', model: cfg.model } }])
  });
  const assetRows = await readJson(asset);
  if (!asset.ok || !assetRows?.[0]?.id) {
    await fetch(`${cfg.url}/storage/v1/object/${encodeURIComponent(cfg.bucket)}/${path.split('/').map(encodeURIComponent).join('/')}`, { method: 'DELETE', headers: adminHeaders(cfg) }).catch(() => {});
    throw new Error('image_asset_record_failed');
  }
  const signed = await fetch(`${cfg.url}/storage/v1/object/sign/${encodeURIComponent(cfg.bucket)}/${path.split('/').map(encodeURIComponent).join('/')}`, {
    method: 'POST', headers: adminHeaders(cfg, { 'Content-Type': 'application/json' }), body: JSON.stringify({ expiresIn: 3600 })
  });
  const signedData = await readJson(signed);
  if (!signed.ok || !signedData?.signedURL) {
    await fetch(`${cfg.url}/rest/v1/assets?id=eq.${assetRows[0].id}`, { method: 'DELETE', headers: adminHeaders(cfg) }).catch(() => {});
    await fetch(`${cfg.url}/storage/v1/object/${encodeURIComponent(cfg.bucket)}/${path.split('/').map(encodeURIComponent).join('/')}`, { method: 'DELETE', headers: adminHeaders(cfg) }).catch(() => {});
    throw new Error('image_signed_url_failed');
  }
  const signedUrl = signedData.signedURL.startsWith('http') ? signedData.signedURL : `${cfg.url}/storage/v1${signedData.signedURL}`;
  return { path, assetId: assetRows[0].id, imageUrl: signedUrl };
}
async function release(cfg, reservationId) {
  if (!reservationId) return;
  try { await rpc(cfg, 'release_image_generation', { p_reservation_id: reservationId }); } catch (_) {}
}
async function deleteStoredImage(cfg, saved) {
  if (!saved) return;
  await fetch(`${cfg.url}/rest/v1/assets?id=eq.${saved.assetId}`, { method: 'DELETE', headers: adminHeaders(cfg) }).catch(() => {});
  await fetch(`${cfg.url}/storage/v1/object/${encodeURIComponent(cfg.bucket)}/${saved.path.split('/').map(encodeURIComponent).join('/')}`, { method: 'DELETE', headers: adminHeaders(cfg) }).catch(() => {});
}

export async function handleImageGeneration(request, env = {}) {
  const cfg = envConfig(env);
  if (!cfg.url || !cfg.anon || !cfg.service || !cfg.gemini) return json({ error: 'Image generation is not configured. The development environment needs Supabase URL, anon key, service-role key and Gemini API key.', code: 'image_generation_not_configured' }, 503);
  const auth = await requireUser(request, cfg);
  if (auth.error) return auth.error;
  let body;
  try { body = await request.json(); } catch (_) { return json({ error: 'Request body must be valid JSON.', code: 'invalid_json' }, 400); }
  const prompt = String(body?.prompt || '').trim().slice(0, MAX_PROMPT);
  if (prompt.length < 3) return json({ error: 'Describe the image you want to create.', code: 'prompt_required' }, 400);
  const idempotencyKey = String(body?.idempotency_key || randomUUID());
  if (!/^[a-zA-Z0-9-]{8,80}$/.test(idempotencyKey)) return json({ error: 'Invalid generation request identifier.', code: 'invalid_idempotency_key' }, 400);
  const usageDate = kigaliDateKey();
  let reservationId = null;
  let saved = null;
  let finalized = false;
  try {
    reservationId = await rpc(cfg, 'reserve_image_generation', { p_user_id: auth.user.id, p_usage_date: usageDate, p_count: 1, p_idempotency_key: idempotencyKey });
    if (!reservationId) {
      const usage = await getUsage(cfg, auth.user.id, usageDate);
      return json({ error: 'You have used all six image generations for today. Your allowance resets at midnight Kigali time.', code: 'daily_image_limit_reached', successful: usage.successful_images, reserved: usage.reserved_images, limit: 6, usageDate }, 429);
    }
    const generated = await generateWithGemini(cfg, prompt);
    saved = await storeImage(cfg, auth.user.id, generated.bytes, generated.mime);
    const didFinalize = await rpc(cfg, 'finalize_image_generation', { p_reservation_id: reservationId, p_successful_count: 1 });
    if (didFinalize !== true) throw new Error('image_quota_finalize_failed');
    finalized = true;
    const usage = await getUsage(cfg, auth.user.id, usageDate).catch(() => ({ successful_images: 1 }));
    return json({ ok: true, imageUrl: saved.imageUrl, assetId: saved.assetId, mimeType: generated.mime, quota: { limit: 6, successful: usage.successful_images, remaining: Math.max(0, 6 - usage.successful_images), resetsAt: '00:00 Africa/Kigali', usageDate } }, 200);
  } catch (error) {
    if (finalized && saved) {
      return json({ ok: true, imageUrl: saved.imageUrl, assetId: saved.assetId, quota: { limit: 6, successful: 1, remaining: 5, resetsAt: '00:00 Africa/Kigali', usageDate } }, 200);
    }
    await deleteStoredImage(cfg, saved);
    await release(cfg, reservationId);
    const known = String(error?.message || 'image_generation_failed');
    const safeCode = /^[a-z0-9_]+$/i.test(known) ? known : 'image_generation_failed';
    return json({ error: safeCode === 'duplicate_idempotency_key' ? 'This generation request was already submitted. Start a new image request.' : 'Image generation did not complete. No daily image credit was used. Please try again.', code: safeCode }, safeCode === 'duplicate_idempotency_key' ? 409 : 502);
  }
}

export async function handleImageQuota(request, env = {}) {
  const cfg = envConfig(env);
  if (!cfg.url || !cfg.anon || !cfg.service) return json({ error: 'Image quota is not configured.', code: 'image_quota_not_configured' }, 503);
  const auth = await requireUser(request, cfg);
  if (auth.error) return auth.error;
  const usageDate = kigaliDateKey();
  try {
    const usage = await getUsage(cfg, auth.user.id, usageDate);
    return json({ limit: 6, successful: usage.successful_images, reserved: usage.reserved_images, remaining: Math.max(0, 6 - usage.successful_images - usage.reserved_images), usageDate, resetsAt: '00:00 Africa/Kigali' });
  } catch (_) { return json({ error: 'Could not read your image allowance.', code: 'image_quota_read_failed' }, 502); }
}
