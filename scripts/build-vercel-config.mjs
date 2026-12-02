// Vercel build hook: inject only public browser configuration into web/config.js.
// Private provider and Supabase service-role keys remain server-only in process.env.
import { writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(root, 'web/config.js');
const url = String(process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
const anon = String(process.env.SUPABASE_ANON_KEY || '').trim();
const configuredApiBase = String(process.env.DAVID_AI_API_BASE_URL || '').trim();
let apiBase = '';
if (configuredApiBase) {
  const parsed = new URL(configuredApiBase);
  if (parsed.protocol !== 'https:' || parsed.pathname !== '/' || parsed.search || parsed.hash) {
    throw new Error('DAVID_AI_API_BASE_URL must be an HTTPS origin without a path or query.');
  }
  apiBase = parsed.origin;
}
writeFileSync(output, `/* Generated at Vercel build time. Only public Supabase values are exposed. */\n(() => {\n  const host = window.location.hostname;\n  const localPreview = (host === '127.0.0.1' || host === 'localhost') && window.location.port === '4173';\n  window.DAVID_AI_CONFIG = Object.freeze({\n    API_BASE_URL: localPreview ? 'http://127.0.0.1:8787' : (apiBase || window.location.origin),\n    SUPABASE_URL: ${JSON.stringify(url)},\n    SUPABASE_ANON_KEY: ${JSON.stringify(anon)},\n    PRODUCT_NAME: 'DAVID AI STUDIO',\n    ASSISTANT_NAME: 'DAVID AI'\n  });\n})();\n`);
console.log(`Vercel public client config generated (Supabase ${url ? 'configured' : 'not configured'}).`);
