# DAVID AI STUDIO — Build 15 Termux setup

Use a new folder. Do not extract over `~/david-ai-studio`, `~/david-ai`, `~/DAVID_AI_STUDIO_BUILD_07`, or any earlier build. This package does not deploy to production.

## 1. Extract the downloaded ZIP

The archive should be in Android's `Download` folder. If Termux has not been granted storage access yet, run `termux-setup-storage` once and approve it.

```bash
cd "$HOME"
if [ -e "$HOME/DAVID_AI_STUDIO_BUILD_15" ]; then
  echo "Build 15 folder already exists. Keep it; do not overwrite it."
else
  mkdir -p "$HOME/DAVID_AI_STUDIO_BUILD_15"
  unzip -q "$HOME/storage/downloads/DAVID_AI_STUDIO_BUILD_15_VERIFIED_2026-11-30.zip" -d "$HOME/DAVID_AI_STUDIO_BUILD_15"
fi
cd "$HOME/DAVID_AI_STUDIO_BUILD_15/DAVID_AI_STUDIO_BUILD_15_VERIFIED"
```

If the ZIP was saved with a different filename, check `ls "$HOME/storage/downloads"` and use the exact displayed filename.

## 2. Verify source and tests

```bash
bash scripts/check-package.sh
bash native/android/test/run.sh
```

Expected package result: 66 Node tests pass. Expected native matcher result: 12 checks pass. Neither result is an Android APK build or a physical-device acceptance test.

## 3. Local browser preview

```bash
python -m http.server 4173 --bind 127.0.0.1
```

Open Firefox at `http://127.0.0.1:4173/`. Stop the server with Ctrl+C when finished. For live AI responses, a separate development API must be configured; do not point this preview at the production Worker.

## 4. Android debug APK

The recommended route is the included GitHub Actions workflow because building Android locally on a Galaxy A53 is resource-intensive. The source must first be pushed to an isolated development branch/repository. The workflow needs a dedicated HTTPS development API URL as the `DAVID_API_BASE_URL` secret; optional Supabase development values are `SUPABASE_URL` and `SUPABASE_ANON_KEY`. Never add provider API keys to the mobile app or commit secrets.

Follow `ANDROID_SETUP.md`. The workflow produces a debug APK only. The APK must still be installed and tested on the Galaxy A53 before the native speech and wake-word features can be accepted.

## 5. Production safety

Do not modify the production Vercel frontend, production Cloudflare Worker, production secrets, or `main` branch. No deployment is included in these steps.
