# Build 15 verification addendum — 30 November 2026 (documentation revision)

This addendum records an independent review of the uploaded Build 13, Build 14 and Build 15 archives.
It does not modify application source code, secrets, production configuration, or deployment targets.

## Cumulative automated checks

The included `scripts/check-package.sh` was run from the extracted package root for each archive:

| Archive | Automated tests passed | Failed | Package check |
|---|---:|---:|---|
| Build 13 Documents | 53 | 0 | PASS |
| Build 14 Reminders | 59 | 0 | PASS |
| Build 15 Providers | 66 | 0 | PASS |

Build 15's 66 tests include document handling, local reminder/task logic, native wake-matcher checks, memory/personalisation, provider discovery/failover, mobile UI contracts, voice contracts and Worker API tests.

Verification runtime: v22.16.0.

## Native Android status — precise boundary

Build 13 and later archives contain Java source files for `MainActivity`, `WakeWordPlugin`, `WakeWordService` and `WakeMatcher`, plus a plain-JVM `WakeMatcherTest`.
The package test executes the matcher test. It also checks source/manifest-install-script contracts.

**Not verified:** the complete Capacitor Android project has not been generated, compiled, installed or run on a physical phone. The foreground microphone service, Vosk model integration, notification, background/lock-screen behaviour, Samsung battery behaviour and wake-word accuracy remain device/build acceptance tests. A passing matcher test is not an APK build.

## Build 14 reminders status

The reminder/task logic is included and covered by unit tests. Its own source comments specify that reminders are stored on this device and only fire while DAVID AI is open. It is not yet a cross-device, cloud-synchronised or guaranteed Android-alarm reminder service.

## Build 15 provider status

The Worker contains a provider registry with Groq/Gemini and optional OpenAI-compatible providers, configured by server environment variables. Provider routing/fallback is covered by mocked tests. No live provider credentials or real external provider requests were used in this verification.

## Documentation corrections in this verified revision

- Rewrote `README.md` to identify the package as Build 15, describe the included source and state the current 66-test result.
- Rewrote `README_TERMUX.md` for the Build 15 archive and removed obsolete Build 07 extraction/test instructions.
- Corrected `ANDROID_SETUP.md` to distinguish included Java wake-word source from an Android service that has actually been compiled and device-tested.
- The native Android README and setup guide continue to require a real Android SDK build and Galaxy A53 device test before claiming the service works.

These are documentation-only corrections. Application source code and production configuration remain unchanged.

## Remaining release-critical work

- Build the Capacitor Android project and produce a debug APK in isolated development.
- Test installation and all permissions on the Galaxy A53.
- Verify foreground/background wake behaviour and voice handoff; resolve Android/Capacitor/Vosk compile/runtime issues.
- Test reminders through app close/restart and decide on native scheduled notifications and cloud sync.
- Test provider calls using dedicated development credentials, not production secrets.
- Complete authenticated accounts/cloud history, image generation and atomic six-per-day quota, web research, specialist agents, device integrations, media workflows, iOS packaging, security review and later developer API platform.
- Keep production Vercel, production Worker, production secrets and `main` branch untouched until explicit release approval.

## Additional verification of this documentation revision

- `bash scripts/check-package.sh`: 66 passed, 0 failed.
- `bash native/android/test/run.sh`: 12 plain-JVM matcher checks passed.
- `DAVID_API_BASE_URL=https://dev.example.invalid npm run build:www`: passed as a packaging smoke test only; the placeholder endpoint was not contacted.

## Change record

This revision corrects documentation only. Application source files were copied unchanged from the uploaded Build 15 archive. No production system was accessed or modified.


## Build 15.2 — Vercel-first API adapter (1 December 2026)

This increment is based on Build 15.1. The Build 15 and provider archives were used only as comparison references.

- Replaced the legacy `api/chat.js` function, which accepted provider API keys from request JSON, with a Vercel Node.js Web-standard API route. Provider credentials are read only from server-side environment variables.
- Added Vercel routes for `/api/chat`, `/api/vision`, `/api/health`, `/api/memory/extract` and `/api/images/generate`.
- Reused the existing shared API core; Vercel hosts it through Node.js Functions. Cloudflare is not required for these new Vercel routes.
- Updated browser configuration to use the same-origin Vercel API while retaining the local Termux API and explicit remote API address for Capacitor builds.
- Added Vercel-host allowlisting, server-environment filtering and tests for secret non-disclosure and request-body key rejection.
- Automated verification in the isolated working copy: **70 Node tests passed, 0 failed**; 12 plain-JVM wake matcher checks passed; Vercel route modules imported and returned expected mock statuses.
- Not verified: a live Vercel Preview deployment, real AI provider calls, account/database/storage integration, actual image upload through Vercel, Galaxy A53 browser behavior or Android APK compilation.
- Production website, production API and GitHub `main` were not changed.
