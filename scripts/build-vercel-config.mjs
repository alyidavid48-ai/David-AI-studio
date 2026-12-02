// Generate public browser configuration. Private provider keys stay server-side.
import { writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(root, 'web/config.js');
const url = String(process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
const anon = String(process.env.SUPABASE_ANON_KEY || '').trim();

writeFileSync(output, `/* Generated at Vercel build time. */\n(() => {\n  const host = window.location.hostname;\n  const localPreview = (host === '127.0.0.1' || host === 'localhost') && window.location.port === '4173';\n  window.DAVID_AI_CONFIG = Object.freeze({\n    API_BASE_URL: localPreview ? 'http://127.0.0.1:8787' : window.location.origin,\n    SUPABASE_URL: ${JSON.stringify(url)},\n    SUPABASE_ANON_KEY: ${JSON.stringify(anon)},\n    PRODUCT_NAME: 'DAVID AI STUDIO',\n    ASSISTANT_NAME: 'DAVID AI'\n  });\n})();\n`);
console.log(`Vercel same-origin API config generated (Supabase ${url ? 'configured' : 'not configured'}).`);
