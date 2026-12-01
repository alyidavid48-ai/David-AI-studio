# DAVID AI STUDIO — Build 15.3: Vercel preview with single-image generation

This is an isolated development package. Build 15.3 adds Vercel Node.js API route adapters, secure server-side provider configuration, Vercel static-output configuration, and a signed-in single-image generation flow with a six-successful-images-per-Kigali-day quota. It preserves the agreed DAVID AI STUDIO product scope, supplied visual references, adaptive mobile/desktop workspace, voice interfaces, Worker/API starter, documents, reminders, provider routing, account/cloud-sync starter and Android companion source. It is **not** a finished production product or a deployment.

## Current package contents

- **Web app:** conversation UI, responsive Primary Mobile / Secondary Desktop workspaces, local conversation preview, reader-controlled streaming, voice-session UI, speech adapter, wake-word settings, memory and document/reminder interfaces.
- **Shared API core:** streaming chat/vision endpoints, provider registry and fallback, document parsing helpers, reminder/task logic, memory endpoint and cloud-sync API starter. Vercel Node.js routes expose the supported chat, vision, health and memory endpoints.
- **Android companion source:** Java `MainActivity`, `WakeWordPlugin`, `WakeWordService`, `WakeMatcher`, and a plain-JVM matcher test. These sources are not yet a compiled Android application.
- **Cloud starter:** Supabase schema and client integration. Automated cloud-sync tests use a mock; a real Supabase project and two-device test are still required.
- **References:** the live DAVID Alyi Studio visual reference, approved ChatGPT-style mobile interaction reference, voice UI references and motion reference are retained under `docs/references/`.

## Verify in Termux

From the extracted package root:

```bash
bash scripts/check-package.sh
bash native/android/test/run.sh
```

The verified package check currently reports **70 automated Node tests passed, 0 failed**. The native wake matcher has 12 plain-JVM checks. These are source-level and mocked tests; they do not certify Android compilation, real provider calls, browser rendering, microphone behavior, background listening or production readiness.

For a local browser preview:

```bash
python -m http.server 4173 --bind 127.0.0.1
```

Open `http://127.0.0.1:4173/` in Firefox. The root entry opens the actual conversation app under `web/`. The local API is a separate process and requires development-only provider credentials if live AI responses are wanted.

## Vercel hosting

See `VERCEL_DEPLOYMENT.md`. Vercel is the intended host for the website and API. Provider keys are server-side environment variables; the old browser-supplied-key endpoint has been removed. Preview must be configured and tested before any production change.

## Android build boundary

The package includes Android Java source and a GitHub Actions workflow for a **debug APK**. The Capacitor Android project is generated during the workflow. It has not yet been compiled, installed or tested on the Galaxy A53. See `ANDROID_SETUP.md` for the isolated cloud-build procedure and required development API configuration. Do not use production API endpoints or secrets for this build.

## Remaining product scope

The completion checklist remains authoritative. Important open items include real Android build/device acceptance, reliable screen-off wake behavior, native reminders, authenticated cloud history on real devices, Google/SMS authentication, image generation and the six-successful-images-per-day quota, web research, end-to-end specialist agents, device integrations, complete document/media pipelines, iOS packaging, security review and the later developer API platform.

No production Vercel site, production Cloudflare Worker, production secrets or `main` branch are part of this package. No production deployment is authorized or performed.


## Build 15.3 — single-image generation preview

Build 15.3 adds Vercel static-output configuration and a signed-in, one-image-per-request generation flow with a server-enforced six-successful-images-per-user-per-Africa/Kigali-day allowance. Images are stored in a private Supabase Storage bucket and exposed through short-lived signed URLs. Apply `database/003_image_generation_v1.sql` to a separate development Supabase project and configure Preview-only variables as documented in `CLOUD_SETUP.md`. No production deployment or database migration is performed by this archive.
