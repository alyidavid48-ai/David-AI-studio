import worker from '../worker/src/index.js';

const BUILT_IN_ENV = new Set([
  'davidaiworkgroqapikey', 'GROQ_API_KEY', 'GROQ_MODEL',
  'geminiapikey', 'GEMINI_API_KEY', 'GEMINI_MODEL', 'GEMINI_IMAGE_MODEL',
  'SUPABASE_URL', 'SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY', 'GENERATED_IMAGES_BUCKET',
  'ALLOWED_ORIGINS', 'AI_PROVIDER_ORDER', 'DAVID_ENV',
  'OPENROUTER_API_KEY', 'OPENROUTER_MODEL',
  'MISTRAL_API_KEY', 'MISTRAL_MODEL',
  'DEEPSEEK_API_KEY', 'DEEPSEEK_MODEL',
  'CEREBRAS_API_KEY', 'CEREBRAS_MODEL',
  'TOGETHER_API_KEY', 'TOGETHER_MODEL'
]);

/** Copy only explicitly supported server-side provider settings. Request-body keys are never read. */
export function buildWorkerEnv(source = process.env) {
  const env = {};
  for (const [key, value] of Object.entries(source || {})) {
    if (BUILT_IN_ENV.has(key) || /^AI_PROVIDER_[A-Z0-9]{2,20}_(KEY|URL|MODEL)$/.test(key)) {
      if (typeof value === 'string' && value.trim()) env[key] = value.trim();
    }
  }

  // Vercel supplies deployment hostnames. These exact hosts are safe defaults for same-origin use.
  const origins = new Set(String(env.ALLOWED_ORIGINS || '').split(',').map(v => v.trim()).filter(Boolean));
  for (const key of ['VERCEL_URL', 'VERCEL_BRANCH_URL', 'VERCEL_PROJECT_PRODUCTION_URL']) {
    const host = String(source?.[key] || '').trim();
    if (host && !host.includes('/') && !host.includes(':')) origins.add(`https://${host}`);
  }
  if (origins.size) env.ALLOWED_ORIGINS = [...origins].join(',');
  const vercelEnv = String(source?.VERCEL_ENV || '').trim();
  if (!env.DAVID_ENV && ['production', 'preview', 'development'].includes(vercelEnv)) env.DAVID_ENV = vercelEnv;
  return env;
}

/** Vercel's Node.js Web-standard function handler. Request/Response streams pass through unchanged. */
export async function handleVercelRequest(request, source = process.env) {
  return worker.fetch(request, buildWorkerEnv(source));
}
