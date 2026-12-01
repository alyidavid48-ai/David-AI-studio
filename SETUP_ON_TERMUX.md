# DAVID AI STUDIO Build 15.3 — Quick Termux Setup

This extracts into a new directory and does not overwrite `~/david-ai-studio` or `~/david-ai`.

```bash
termux-setup-storage
cd "$HOME" || exit 1
if [ -e "$HOME/DAVID_AI_STUDIO_BUILD_15_3" ]; then
  echo "Folder exists. Stop; do not overwrite."
  exit 1
fi
mkdir "$HOME/DAVID_AI_STUDIO_BUILD_15_3"
unzip -q "$HOME/storage/downloads/DAVID_AI_STUDIO_BUILD_15_3_VERCEL_PREVIEW.zip" -d "$HOME/DAVID_AI_STUDIO_BUILD_15_3"
cd "$HOME/DAVID_AI_STUDIO_BUILD_15_3/DAVID_AI_STUDIO_BUILD_15_VERIFIED" || exit 1
bash scripts/check-package.sh
bash native/android/test/run.sh
```

For a local browser preview, start the API in one Termux session using development-only provider environment variables (see `README_TERMUX.md`), then start the static web app in another:

```bash
node worker/local-server.mjs
python -m http.server 4173 --bind 127.0.0.1
```

Open Firefox at `http://127.0.0.1:4173/`. The browser uses the local API at `127.0.0.1:8787`. The Vercel deployment uses same-origin `/api/*` routes. Capacitor builds use an explicit HTTPS API base set during `npm run build:www`.

Do not run any production deployment command. The live Vercel site remains untouched.
