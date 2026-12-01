# DAVID AI STUDIO — Master Setup Guide
Date: 28 November 2026

## Purpose
This is the consolidated development setup bundle for DAVID AI STUDIO. It preserves the agreed scope and the existing working production website. It is a development foundation, not a finished production release.

## Non-negotiable safeguards
- Do not overwrite `~/david-ai-studio` or `~/david-ai`.
- Do not deploy this package to the original Vercel production website.
- Do not replace production Worker `davidaibanked` or its secrets.
- Keep development, preview and production endpoints, keys, databases and storage separate.
- Do not put provider keys in source code, Git, screenshots, chat messages or the ZIP.
- Do not claim a feature works until it has passed its acceptance tests.
- Preserve backups and untracked files.

## Agreed product scope to retain
1. DAVID AI STUDIO with UI 1.0 (clean workspace) and UI 2.0 (animated AI core), sharing the same assistant, history, files, settings and project context.
2. DAVID AI BRAIN coordinating ASK DAVID AI, AI Director, Development Agent, Media Production Agent, Document Agent, Research/Web Agent and Device Assistant.
3. Unified voice session: one tap or an enabled “David”/“Ali” wake word starts listening and spoken replies together. No separate Listen/Speak controls. Natural continuous turns; user speech immediately interrupts assistant audio and becomes the next input. OFF by default, explicit permission, visible microphone indicator, mute/end controls, selectable voice/language where supported. Kinyarwanda quality must be tested, not assumed.
4. David and Ali are independently selectable wake words, either or both. Reliable screen-off Android wake requires a native foreground microphone service and OS permission; a PWA cannot promise it. iOS capabilities differ.
5. Accounts (Google/email; SMS only after provider, region, cost and abuse review), secure sessions, recovery and optional MFA.
6. Persistent, synchronized conversations, projects, revisions, notes, tasks, reminders, assets and user-controlled memory.
7. File/image upload, preview, validation, analysis, editing and real downloadable PDF/DOCX/TXT/CSV/Markdown/code outputs.
8. Image understanding separate from image generation. Gallery target of 5–6 outputs when provider supports it; maximum six successful generated images per authenticated user per Africa/Kigali calendar day, enforced atomically on the server and across devices/retries.
9. Web research with attributable source URLs, publication dates, recency handling and honest uncertainty.
10. Permission-based device intelligence and actions, with measured/inferred/unavailable labels, confirmations and audit history. No covert monitoring or fabricated telemetry.
11. PWA first, then Android and iOS companions with platform-specific capability disclosure.
12. Security: least privilege, ownership checks, server-side secrets, rate/abuse controls, private storage, safe uploads, prompt-injection handling, audit logs, retention/deletion and cost controls.
13. Future independent DAVID AI API platform for developers/businesses is a later phase, not a replacement for core product completion.

## What this bundle actually contains
- Existing root website/API source as found in the audit archive.
- Development PWA starter and local Worker-compatible API.
- Database schema draft, project documents, tests and platform notes.
- A correction to the stream-completion bug: the Worker no longer marks a stream complete just because the upstream connection ended. It requires a provider completion signal (Groq finish_reason/[DONE], Gemini finishReason) and emits `completed:false` on truncation.
- A regression test for an interrupted/truncated stream.
- A unified browser voice-session implementation with one start/end control, continuous recognition, spoken replies, and an interruption/queued-request path. This is not native wake-word support and requires phone/browser testing.
- Updated Termux guidance that does not endorse separate voice controls.

## Still requiring implementation or external setup
This bundle does not yet provide working production-grade login, cloud sync, persistent memory, image generation/quota, document conversion, web search, specialist-agent execution, native wake-word service, device controls, Android APK or iOS app. These require code, provider accounts, database/storage setup, platform permissions, signing and real-device/end-to-end tests.

## Safe local setup
See `SETUP_ON_TERMUX.md`. Use a new directory. Run package checks before starting the local preview. The API is loopback-only; do not expose it publicly.

## Delivery rule
First finish implementation and local/device tests, then isolated preview tests, then a separate written production review. The original production site remains untouched until the owner explicitly approves a specific release.
