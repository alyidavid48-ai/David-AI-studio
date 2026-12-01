# DAVID AI STUDIO — Coordinated Implementation Plan

**Baseline date:** 28 November 2026
**Rule:** Production remains frozen. All work occurs in a new directory/branch and isolated preview services.

## 1. Architecture decision

Use a **modular monolith first**, with one shared contract and data model. Avoid microservices until measured scale requires them.

```text
UI 1.0 / UI 2.0 (same web app and state)
                 |
              HTTPS API
                 |
        DAVID AI BRAIN / API gateway
          |       |        |       |
        Auth   Policy   Router   Jobs
          |       |        |       |
   PostgreSQL  Approval  Provider adapters
   + RLS       + Audit   Groq / Gemini / Search / Voice / Image
          |                 |
   Private asset store   Background queue/workers
          |                 |
   Projects/files       FFmpeg/document processing
          |
  Android native companion (permission-scoped device bridge)
  iOS app (only Apple-supported capabilities)
```

### Proposed technology direction (subject to account/cost checks)

- Web: retain the existing static HTML/CSS/JavaScript experience during parity work; use modular ES modules and a shared design system. A React/TypeScript migration is optional only after current behavior is fully inventoried and regression-tested.
- API gateway: Cloudflare Worker, preserving current Groq/Gemini server-side secret model and existing API compatibility where verified.
- Identity/database: managed PostgreSQL with row-level security; Supabase is a candidate for Auth + Postgres + Storage, but no project is assumed configured.
- Assets: private Supabase Storage or Cloudflare R2; select one primary store and document signed URL/retention rules.
- Background work: Cloudflare Queues or a managed queue; FFmpeg/document jobs run in an environment capable of the required CPU/memory.
- Native Android: Kotlin/Android SDK companion for wake word, supported app intents, notification listener, media session and device telemetry.
- iOS: Swift/Apple frameworks for supported features only; separate capability matrix.

Do not provision paid services until current pricing, region, quotas and user budget are confirmed. Existing Vercel + Cloudflare Worker remain the production stack and are not changed by this plan.

## 2. Integration strategy

1. Inventory live source, preview source, Worker code, environment variables by **name only**, Vercel build settings, Worker routes, and all untracked backups.
2. Save read-only snapshots and checksums in the development workspace. Never clean or reset the user's existing folders.
3. Create a new directory such as `~/david-ai-studio-major-delivery-dev-20261128`; clone the repo into it or copy only verified source files. Create a feature branch; do not work on `main`.
4. Define versioned API contracts for chat/SSE, vision, image generation, files, auth, projects, jobs, voice, reminders, device actions and usage.
5. Preserve the current chat endpoint's response contract until compatibility tests prove a safe migration.
6. Diagnose image upload before rewriting it: compare frontend payload, file conversion, MIME, byte size, Worker parser, Gemini request, model response and browser error.
7. Implement shared data/auth foundation and project persistence before exposing cross-device history or per-user quotas.
8. Add AI brain orchestration, specialist registry, approvals, job status, audit and verification.
9. Integrate document, image, voice and web providers through isolated adapters.
10. Add native Android companion and iOS capability-limited app after the web/backend contracts stabilize.
11. Test full user journeys on phone/tablet/desktop, and on native devices for permissions/background behavior.
12. Deploy preview only; stop before production and request explicit approval.

## 3. Workstreams and exit criteria

| Workstream | Scope | Exit criteria |
|---|---|---|
| W0 — Discovery | Current production and repository inventory, backups, environment names, dependency map | Reproducible baseline report; no production changes |
| W1 — UI foundation | UI 1.0/UI 2.0, shared conversation state, responsive/accessibility | Mode switching and shared state pass E2E |
| W2 — AI gateway | Groq/Gemini adapters, streaming, fallback, vision, error mapping | Chat and image tests pass on phone; no secrets in client |
| W3 — Identity/data | Google/email/SMS options, PostgreSQL, RLS, projects, conversations, assets | Cross-user isolation and sync tests pass |
| W4 — Brain/jobs | Intent router, plan steps, specialist registry, approvals, audit, job queue | Complex plan has verifiable step states and safe cancellation |
| W5 — Files/media | PDF/DOCX/TXT/CSV/code ingestion/export, image gallery, image quota, FFmpeg | Actual files open/download; quota survives parallel calls and midnight reset |
| W6 — Unified voice conversation | One session starts listening and spoken responses together; tap or enabled David/Ali wake-word activation; immediate interruption; selectable voice; native voice path | Permission denial, barge-in interruption, session lifecycle, device compatibility and language tests pass |
| W7 — Android agent | David/Ali wake words, foreground service, device signals, app/media actions | Galaxy A53 locked/screen-off and permission tests pass; limitations documented |
| W8 — iOS | App packaging and Apple-supported capabilities | Signed build and platform capability tests pass |
| W9 — Web intelligence | Search provider, source links, recency and summaries | Test queries return attributable sources and honest failures |
| W10 — Release | Preview isolation, security, backups, rollback, report | Preview passes; production unchanged; explicit approval still required |
| W11 — Developer API | Developer accounts, API keys, quotas, billing and docs | Later phase after core platform stability |

## 4. Termux-first workflow

The package includes a local Node adapter so the user can test the Worker-style API on the Galaxy A53 without Wrangler. It binds only to `127.0.0.1`. This avoids the previously observed Wrangler Android arm64 failure. It does not replace a later Cloudflare preview deployment.

- Keep existing `~/david-ai-studio` and `~/david-ai` untouched.
- Extract this package to a new directory.
- Use Node for the local API and Python's standard HTTP server for the static web app.
- Enter provider keys locally in a hidden terminal prompt; never send them in chat or commit them.
- Run included Node tests and browser/device checks.
- Do not run a production deployment command from this package.

## 5. Key architecture risks

- A Worker proxy alone is not the complete SaaS backend: it does not provide durable identity, project history, asset storage, queue processing, atomic quotas or device permissions.
- CORS is not authentication. Public preview APIs must not be exposed with provider secrets until auth, rate limits and abuse controls are implemented.
- Browser speech APIs vary by browser; Firefox Android may not expose the same SpeechRecognition support as Chromium.
- Screen-off wake words and deep device monitoring require native Android code and OS permissions; PWA-only is insufficient.
- iOS is not feature-equivalent to Android for app launching, background wake and system telemetry.
- Image generation provider and multi-image output support remain unselected/unverified.
- SMS, paid AI usage, media rendering and app-store accounts may add costs.

## 6. Current run boundary

This delivery run created a development starter package and documentation, not a completed product. The actual GitHub repository and live website could not be fetched from this execution environment because DNS/network access was unavailable. The latest live `index.html` and production Worker source therefore remain uninspected here. The starter package is deliberately separate and is not a replacement for those files.


## Current build increment — 29 November 2026

**Build 01: unified browser voice session.** The development PWA now uses one start/end control for both microphone listening and spoken assistant replies. Browser recognition runs in continuous mode where supported; interim recognized speech cancels active speech synthesis, and a finalized interruption aborts an in-progress response and queues the new request. Static contract tests guard against reintroducing separate input/output controls.

**Not certified by this increment:** actual Firefox/Android compatibility, microphone permission behavior on the owner's phone, acoustic echo handling, Kinyarwanda recognition/synthesis quality, screen-off wake, David/Ali wake-word detection, or native voice service. These require real device/browser tests and native implementation. All other workstreams in the plan remain in scope and are not removed or waived.


## Build 15.2 architecture decision — Vercel-first hosting

The user's hosting direction is to use Vercel wherever the platform supports the requirement. This decision supersedes the earlier proposed Cloudflare Worker as the new API host: Vercel is the target for static frontend hosting, preview/production deployments, and Node.js API Functions. The shared API implementation under `worker/src/` is reused by the new Vercel route adapters; a Cloudflare Worker deployment is no longer required for these routes.

Vercel does not by itself replace a relational database, authentication provider, private object storage or durable background queue. Those services remain explicit dependencies to provision and verify; do not mark accounts, cross-device history, private galleries, atomic quotas or media jobs complete merely because the API is hosted on Vercel. Keep the historical Cloudflare deployment intact and unused by this Vercel-first preview until the owner explicitly approves a migration/release.
