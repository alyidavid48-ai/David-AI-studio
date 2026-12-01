#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
node --check web/app.js
node --check web/config.js
node --check web/cloud.js
node --check web/memory.js
node --check web/docs.js
node --check web/reminders.js
node --check web/wake.js
node --check web/speech.js
node --check web/sw.js
node --check worker/src/core.js
node --check worker/src/providers.js
node --check worker/src/index.js
node --check worker/src/image-generation.js
node --check worker/local-server.mjs
node --check lib/vercel-handler.mjs
node --check api/chat.mjs
node --check api/vision.mjs
node --check api/health.mjs
node --check api/memory/extract.mjs
node --check api/images/generate.mjs
node --check api/images/quota.mjs
node --check scripts/build-vercel-config.mjs
node --test worker/test/*.test.mjs
python -m json.tool web/manifest.webmanifest >/dev/null
printf '\nStatic package checks passed. This does not certify provider, browser, device, or production behavior.\n'
