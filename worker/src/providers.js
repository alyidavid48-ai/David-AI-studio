/* DAVID AI provider registry (Build 15).
   Providers switch on automatically when their API key exists in the Worker environment.
   Nothing here contains a key. Add a provider by adding one preset below, or with three env vars
   (AI_PROVIDER_<NAME>_KEY, _URL, _MODEL) for any OpenAI-compatible service. No code change needed. */
import { safeModelName } from './core.js';

const GEMINI_DEFAULT_MODEL = 'gemini-3.8-flash';
const GROQ_DEFAULT_MODEL = 'openai/gpt-oss-120b';

/* Built-in providers. keyNames keeps the project's existing secret names working. */
const BUILT_IN = [
  { id: 'groq', label: 'Groq', kind: 'openai', keyNames: ['davidaiworkgroqapikey', 'GROQ_API_KEY'], modelEnv: 'GROQ_MODEL',
    defaultModel: GROQ_DEFAULT_MODEL, url: 'https://api.groq.com/openai/v1/chat/completions', capabilities: ['text'] },
  { id: 'gemini', label: 'Gemini', kind: 'gemini', keyNames: ['geminiapikey', 'GEMINI_API_KEY'], modelEnv: 'GEMINI_MODEL',
    defaultModel: GEMINI_DEFAULT_MODEL, capabilities: ['text', 'vision'] }
];

/* Known OpenAI-compatible services. They stay off until their key AND a model name are set,
   because model names change and are never guessed. Example: OPENROUTER_API_KEY + OPENROUTER_MODEL. */
const PRESETS = [
  { id: 'openrouter', label: 'OpenRouter', url: 'https://openrouter.ai/api/v1/chat/completions' },
  { id: 'mistral', label: 'Mistral', url: 'https://api.mistral.ai/v1/chat/completions' },
  { id: 'deepseek', label: 'DeepSeek', url: 'https://api.deepseek.com/chat/completions' },
  { id: 'cerebras', label: 'Cerebras', url: 'https://api.cerebras.ai/v1/chat/completions' },
  { id: 'together', label: 'Together', url: 'https://api.together.xyz/v1/chat/completions' }
];

const keyFrom = (env, names) => { for (const n of names) { const v = env?.[n]; if (typeof v === 'string' && v.trim()) return v.trim(); } return ''; };
const isHttps = u => { try { return new URL(u).protocol === 'https:'; } catch (_) { return false; } };

/* Returns every provider that is usable right now, plus those skipped and why (no secrets). */
export function discoverProviders(env = {}) {
  const available = [], skipped = [];
  for (const b of BUILT_IN) {
    const key = keyFrom(env, b.keyNames);
    if (!key) continue;
    available.push({ ...b, key, model: safeModelName(env[b.modelEnv], b.defaultModel) });
  }
  const addCompat = (id, label, url, key, modelValue) => {
    if (!key) return;
    const model = safeModelName(modelValue, '');
    if (!model) { skipped.push({ id, reason: 'model name not set' }); return; }
    if (!isHttps(url)) { skipped.push({ id, reason: 'URL must be https' }); return; }
    if (available.some(p => p.id === id)) return;
    available.push({ id, label, kind: 'openai', url, key, model, capabilities: ['text'] });
  };
  for (const p of PRESETS) {
    const up = p.id.toUpperCase();
    addCompat(p.id, p.label, env[`${up}_URL`] || p.url, keyFrom(env, [`${up}_API_KEY`]), env[`${up}_MODEL`]);
  }
  for (const name of Object.keys(env || {})) { // custom: AI_PROVIDER_<NAME>_KEY / _URL / _MODEL
    const m = /^AI_PROVIDER_([A-Z0-9]{2,20})_KEY$/.exec(name);
    if (!m) continue;
    const id = m[1].toLowerCase();
    addCompat(id, id, env[`AI_PROVIDER_${m[1]}_URL`], keyFrom(env, [name]), env[`AI_PROVIDER_${m[1]}_MODEL`]);
  }
  return { available, skipped };
}

/* Isolate-local health memory, kept per env object so tests and requests stay independent. */
const healthByEnv = new WeakMap();
const COOLDOWN_MS = 45000;
const healthOf = env => { const k = env && typeof env === 'object' ? env : {}; let h = healthByEnv.get(k); if (!h) { h = new Map(); healthByEnv.set(k, h); } return h; };
export function markFailure(env, id, status = 0, now = Date.now()) {
  if (status && status < 429 && status !== 408) return; // 4xx request errors are not provider outages
  const h = healthOf(env); const s = h.get(id) || { failures: 0, until: 0 };
  h.set(id, { failures: s.failures + 1, until: now + COOLDOWN_MS, lastStatus: status });
}
export function markSuccess(env, id) { healthOf(env).set(id, { failures: 0, until: 0 }); }
export function providerStatus(env, id, now = Date.now()) { const s = healthOf(env).get(id); return s && s.until > now ? 'cooling_down' : 'ready'; }

/* Ordered list to try for a task. Order: AI_PROVIDER_ORDER if set, otherwise groq, gemini, then others.
   Providers that recently failed are tried last, not removed, so a single configured provider is always attempted. */
export function chainFor(env = {}, task = 'text', now = Date.now()) {
  const { available } = discoverProviders(env);
  const wanted = String(env.AI_PROVIDER_ORDER || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  const rank = p => { const i = wanted.indexOf(p.id); if (i >= 0) return i; if (wanted.length) return 100; return p.id === 'groq' ? 0 : p.id === 'gemini' ? 1 : 2; };
  const capable = available.filter(p => p.capabilities.includes(task));
  const sorted = capable.map((p, i) => ({ p, i })).sort((a, b) => rank(a.p) - rank(b.p) || a.i - b.i).map(x => x.p);
  const ready = sorted.filter(p => providerStatus(env, p.id, now) === 'ready');
  const cooling = sorted.filter(p => providerStatus(env, p.id, now) !== 'ready');
  return [...ready, ...cooling];
}

export function buildRequest(provider, messages) {
  if (provider.kind === 'gemini') {
    const systemMessage = messages.find(m => m.role === 'system');
    const contents = messages.filter(m => m.role !== 'system').map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));
    return {
      url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(provider.model)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(provider.key)}`,
      init: { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...(systemMessage ? { systemInstruction: { parts: [{ text: systemMessage.content }] } } : {}), contents, generationConfig: { temperature: 0.7 } }) }
    };
  }
  return {
    url: provider.url,
    init: { method: 'POST', headers: { 'Authorization': `Bearer ${provider.key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: provider.model, messages, stream: true, temperature: 0.7 }) }
  };
}

/* Public, secret-free summary for /api/health. */
export function publicSummary(env = {}) {
  const { available, skipped } = discoverProviders(env);
  return { available: available.map(p => ({ id: p.id, capabilities: p.capabilities, status: providerStatus(env, p.id) })), skipped };
}
