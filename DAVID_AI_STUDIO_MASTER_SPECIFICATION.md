# DAVID AI STUDIO — COMPLETE PROJECT SPECIFICATION

**Document:** `DAVID_AI_STUDIO_MASTER_SPECIFICATION.md`
**Version:** 1.0 — consolidated delivery baseline
**Date:** 28 November 2026
**Product owner / creator:** Niyongira David, professionally known as David Alyi
**Origin:** Kigali, Rwanda
**Product name:** DAVID AI STUDIO
**Assistant name:** DAVID AI
**Interface names:** UI 1.0 and UI 2.0 only

> **Status rule:** This document is the authoritative requirements baseline. A requirement is not complete merely because it appears here, has a screen, or has a placeholder. Completion requires implementation, configuration, and the relevant passing tests. This document does not assert that every capability is already deployed.

---

## 0. Non-negotiable project rules

1. Preserve every requirement and decision in this document and the earlier technical blueprint. Additions must not silently replace or weaken existing scope.
2. Keep the existing production website and production API untouched throughout development.
3. Work in a separate development directory and Git branch, with separate preview services, data, and credentials.
4. Never deploy to production, merge into the production branch, change production Worker bindings, or change production environment variables without the owner's explicit approval in the same release context.
5. A request for deployment instructions, a preview build, or a completed code package is **not** production-release approval.
6. Preserve all existing backups, preview files, scripts, and untracked files. Do not delete or overwrite unknown files.
7. Never put provider keys, Supabase service-role keys, Cloudflare tokens, or other secrets in browser code, Git, screenshots, logs, or chat.
8. Do not claim that a device action, API call, build, test, feature, or deployment succeeded unless its actual result has been checked.
9. Explain unavailable platform capabilities and required permissions. Do not pretend a PWA can perform native phone functions that the operating system does not expose.
10. Chargeable generation, external publishing, and consequential device actions require a clear user approval step.
11. Do not use “ChatGPT” or “JARVIS” as DAVID AI STUDIO product or interface branding.
12. User-facing waiting text in the chat must be exactly `thinking...`—lowercase, without a spinner or replacement status text.
13. Voice is one unified conversation session, OFF by default. Tapping the voice button or activating an enabled wake word starts listening and spoken responses together. Never expose separate Listen and Speak modes or controls. The user may interrupt at any time; DAVID AI must immediately stop speaking, listen to the new input and respond.
14. The long-term goal of an independent DAVID AI API service for developers and businesses is retained as a later phase after the core product is stable.

## 1. Product vision and identity

DAVID AI STUDIO is one coherent, multimodal AI workspace and personal assistant platform. It combines conversation, research, project management, creative production, software development, documents, image understanding/generation, voice, and carefully controlled device assistance.

The central intelligence component is **DAVID AI BRAIN**. It understands a request, retrieves only permitted context, creates a plan, chooses a model or specialist, checks permissions and cost, executes approved steps, verifies the result, and records the outcome. Specialist agents are coordinated parts of the same product—not unrelated bots with separate memories.

The product must communicate uncertainty and limitations. It must not claim universal knowledge, unrestricted app access, guaranteed security detection, or successful execution without evidence.

### 1.1 Product identity

- Product: DAVID AI STUDIO.
- General assistant: DAVID AI / ASK DAVID AI.
- Creator: Niyongira David, professionally David Alyi.
- Product origin: Kigali, Rwanda.
- Creation date supplied for product identity: 15 November 2026.
- Interface labels: UI 1.0 and UI 2.0.
- UI 1.0 and UI 2.0 share the same account, brain, projects, files, conversations, settings, and permissions.

## 2. Interfaces and experience

### 2.1 UI 1.0 — clean chat/work interface

A familiar, uncluttered workspace for everyday conversation and work:

- Chat composer, conversation transcript, streaming answers, stop/interruption control.
- Conversation list/history once authenticated persistence is implemented.
- File and image attachment, preview, upload progress, remove/replace controls.
- Image understanding and document analysis entry points.
- Generated files and assets with open/save/download controls.
- One unified voice-conversation button that starts listening and spoken responses together, with selectable voice, visible transcript and session controls. No separate Listen and Speak controls.
- Projects, notes, tasks, reminders, settings, usage, and account areas as capabilities become connected.
- Responsive touch layout, safe-area spacing, keyboard support, accessible labels, and no hover-only actions.

### 2.2 UI 2.0 — futuristic assistant interface

A distinct, voice-forward assistant experience, not merely a color theme:

- Animated AI core with visible idle, listening, thinking, speaking, interrupted, and error states.
- Voice-first conversation with visible transcript and text fallback.
- Microphone, mute, stop-speaking, interrupt, end-session, and hands-free controls.
- Live state feedback without obscuring the conversation or replacing the required `thinking...` chat waiting text.
- Assistant dashboard for projects, tasks, device status, notifications, usage, and recent approved actions.
- Advanced controls for wake words, device permissions, app integrations, and privacy.

### 2.2.1 Voice appearance selector placement — owner-approved clarification (29 November 2026)

- The UI 1.0 and UI 2.0 selectors MUST appear only inside the Voice Conversation section. They are controls for changing the appearance of the talking/voice experience, not the text-chat interface.
- Do not place these selectors in the global application header, general workspace controls, or text-chat composer. Text chat keeps its own consistent layout regardless of the selected voice appearance.
- UI 1.0 follows the owner's supplied video reference: a dark futuristic circular radar/reactor with multiple cyan/blue concentric rings, independently moving orbital/radar elements, luminous pulses and the approved DA logo as the centre identity. The DA mark remains recognizable and visually interacts with the rings.
- UI 2.0 is a clearly more advanced intelligent evolution of the same approved DA identity, with layered orbital structures, a more dimensional energetic core, moving particles/light and distinct responsive states. It is not merely a recolour or speed change.
- Both voice appearances use the same assistant, voice session, account, current conversation and history. Switching appearance must not create or switch a text conversation.
- Voice visuals respond to idle/ready, listening, thinking, speaking and interruption states. The single unified voice-session action still starts microphone listening and spoken responses together; no separate Listen/Speak controls are introduced.
- Owner-supplied references: live DAVID Alyi studio screenshot (visual foundation); development screenshots showing header selectors (evidence of incorrect placement, not a design to preserve); ChatGPT mobile screenshot (navigation/composer interaction reference); supplied DA orbital logo (identity artwork); supplied JARVIS-style circular-core video (animation inspiration only; do not use JARVIS branding).

### 2.3 Shared state and switching

- Switching UI 1.0/UI 2.0 must not create a second account, assistant brain, conversation, file library, or settings store.
- Current conversation and unsent draft should survive mode switching where technically safe.
- User preferences (selected interface, voice preferences, wake-word selection) are stored with the account after authentication exists.
- Provide a simple, reversible mode switch.

### 2.4 Responsive targets

- Compact phone layout below approximately 768 CSS px.
- Tablet/intermediate layout around 768–1100 CSS px.
- Wide desktop layout above approximately 1100 CSS px.
- Test Samsung Galaxy A53-sized viewport, portrait/landscape, common tablets, laptop and desktop widths.
- Desktop must use the additional space meaningfully; it must not be only a stretched phone screen.



### 2.5 Adaptive Primary and Secondary workspace layouts — owner-approved clarification (29 November 2026)

- The application has two deliberately designed responsive shells, not one desktop page merely compressed onto a phone.
- **Primary — Mobile Studio:** the default phone experience. It uses compact navigation, a conversation-first full-height screen, safe-area-aware fixed composer, touch-sized controls and a history drawer. The composer order is Attach (+), Reply to DAVID AI, Record/Dictation, Voice Conversation. When a message is being typed, Send replaces the Voice Conversation action in the same final slot; the row never wraps.
- **Secondary — Desktop Studio:** a wider professional workspace with a persistent history/navigation sidebar, a centered conversation column, a wide horizontal composer and a larger voice stage. It uses the same account, assistant, conversations, files and settings as Mobile Studio.
- **Automatic detection:** choose Primary below 768 CSS px, an intermediate tablet layout from 768–1099 CSS px, and Secondary at 1100 CSS px and above. Detection is based on the live viewport, not a user-agent string, and recalculates after resize/orientation changes. Users may override Auto with Primary or Secondary in general workspace settings.
- The existing live DAVID Alyi Studio visual identity is the foundation: near-black canvas, dark navy header/surfaces, recognizable DA mark, clear studio connection status and green online indicator when the API is actually reachable. The conversation interactions follow the approved compact ChatGPT-style reference without using ChatGPT as product branding.
- The Primary/Secondary layout preference is separate from the voice appearance setting. UI 1.0 and UI 2.0 remain selectable only inside Voice Conversation settings and never appear in text chat or the global header.
- Responsive acceptance includes narrow phone widths, Galaxy A53 portrait/landscape, tablet, laptop and wide desktop; no horizontal overflow, no composer wrapping, and keyboard/safe-area behavior must be checked on a real device.

## 3. Existing production system — inventory to verify before integration

The following are historical facts from earlier project work, not a live verification performed in this delivery run. The current repository and production endpoints could not be fetched from this execution environment because outbound DNS/network access was unavailable. Re-check all values from the owner's device before integration.

### 3.1 Known deployment identifiers

| Item | Last known value | Verification status in this run |
|---|---|---|
| Live site | `https://david-alyi-studio.vercel.app/` | Not reachable from this run |
| Git repository | `https://github.com/alyidavid48-ai/David-AI-studio.git` | Git remote lookup failed due unavailable DNS |
| Production branch | `main` | Historical project record; not re-fetched |
| Last known frontend commit | `8026555` — “Deploy DAVID AI production frontend” | Historical project record; not re-fetched |
| Local frontend folder | `~/david-ai-studio` | Must inspect on the phone |
| Local backend folder | `~/david-ai` | Must inspect on the phone |
| Production Worker | `davidaibanked` | Historical project record; not re-fetched |
| Preview Worker | `davidaibanked-preview` | Historical project record; do not overwrite without inspection |
| Worker subdomain | `alyidavid48` | Historical project record; not re-fetched |
| Production API route | `https://davidaibanked.alyidavid48.workers.dev/api/chat` | Historical project record; not reachable in this run |
| Groq secret binding | `davidaiworkgroqapikey` | Binding name only; secret value must never be requested in chat |
| Gemini secret binding | `geminiapikey` | Binding name only; secret value must never be requested in chat |
| Previously used Groq model | `openai/gpt-oss-120b` | Historical value; availability/configuration must be verified |
| Previously used Gemini model | `gemini-3.8-flash` | Historical value; availability/configuration must be verified |

### 3.2 Previously observed behavior

- Text chat streaming through the production Worker was reported working and an SSE test returned text chunks followed by a `done:true` event.
- The production Worker previously accepted `/api/chat`, POST and OPTIONS, and returned 405 for other methods and 404 for wrong paths.
- CORS was previously configured with `Access-Control-Allow-Origin: *`; this is too broad for the final authenticated product and must be replaced with a controlled allowlist after a safe compatibility review.
- A production image upload attempt returned the generic message “Sorry, DAVID AI could not complete your request. Please try again.” The exact failure was not diagnosed in this run.
- A prior PWA/frontend starter package included chat, image-analysis UI, image-generation UI with a six-per-day display, browser speech input, optional speech output, manifest and service worker. Its README explicitly said that backend routes and authenticated server-side quota enforcement were still required. It is not proof that those features are live now.
- An older starter HTML file was explicitly demo-only, stored project notes in browser `localStorage`, and did not call an AI model. It must not be mistaken for the current production frontend.

### 3.3 Preserve existing local files

Earlier Termux status included modified/untracked preview files, backups and helper scripts, including (not limited to): `index.release.html`, `index.html.production-backup`, `index.streaming-preview.html`, `worker-stream-preview.js`, `worker-production-release.js`, `.preview-check.js`, `david_ai.py`, `openrouter_chat.py`, `test_keys.py`, and additional `index.*.html` / JS check files. Inspect the current directory before copying or replacing anything. Unknown and untracked files are preserved by default.

### 3.4 Required discovery before integration

1. Capture `pwd`, `git status --short --branch`, `git log -5 --oneline`, `git remote -v`, and a file inventory from both local project folders.
2. Compare the actual checked-out `index.html`, Worker source, and deployed Worker behavior with this inventory.
3. Confirm Vercel production branch and preview-branch behavior without changing project settings.
4. Verify the production endpoint with read-only health/OPTIONS checks only; do not send a production chat or image-generation request unless the owner authorizes it because it may incur provider cost.
5. Inspect current image payload format, MIME/size conversion, Worker request parsing, Gemini response parsing, and frontend error handling to diagnose image upload.
6. Record differences and preserve the original files before any integration work.

## 4. DAVID AI BRAIN and specialist agents

### 4.1 Core orchestration loop

1. **Understand:** detect intent, input modality, goal, constraints, and essential missing details.
2. **Retrieve:** load only authorized conversation, project, file, memory, and device context.
3. **Plan:** produce ordered steps, dependencies, expected outputs, risk level, and cost estimate.
4. **Route:** select model/provider/tool/specialist according to capability, quality, cost, latency, and availability.
5. **Authorize:** verify identity, permission scopes, policy, rate limit, usage budget, and required confirmation.
6. **Execute:** run only permitted steps; track IDs, progress, retries, cancellation, and output references.
7. **Verify:** inspect the actual output, run tests or validation, and identify partial/failing steps.
8. **Report and remember:** state what succeeded, failed, or remains; save only permitted project outcomes with source and scope.

### 4.2 Specialist agents

- **ASK DAVID AI:** general conversation, learning, writing, research, planning, coding explanations and troubleshooting.
- **AI Director:** creative brief intake, concepts, scripts, storyboards, shot lists, scene prompts, asset requirements, production continuity, and editable plans.
- **Development Agent:** software architecture, source generation, debugging, tests, build preparation, and deployment preparation in an isolated workspace.
- **Media Production Agent:** image/audio/video workflow planning, asset preparation, captions, timeline assembly, and exports using configured tools.
- **Document Agent:** document ingestion, extraction, Q&A, drafting, conversion and export.
- **Research/Web Agent:** web search, source retrieval, synthesis, date awareness, citations and uncertainty.
- **Device Assistant Agent:** permission-scoped phone information and supported device actions.
- Future specialists may be added through a capability registry with explicit schemas, scopes, cost and verification rules.

Agents share one project context and do not receive unrestricted access by default. Planning and execution are separate. A model's suggestion is not itself authorization to act.

## 5. AI providers, routing and web intelligence

### 5.1 Current provider continuity

- Preserve Groq as the known primary text route and Gemini as the known fallback/vision route until current account/model availability is verified.
- Use the existing secret binding names only where the deployed Worker actually has them; never expose secret values.
- Keep model IDs configurable by environment. The historical IDs are not guaranteed to remain valid.
- No end-user API key entry is required or desired.

### 5.2 Provider adapter contract

Internal capabilities: text generation, streaming text, vision, image generation/editing, speech-to-text, text-to-speech, web search, document extraction, and media processing. Each adapter must normalize errors and output, enforce timeouts, record provider/model metadata, and report availability. Provider changes must not require rewriting the whole UI.

### 5.3 Routing and fallback

- Route by task type and capability, not merely provider preference.
- Text: Groq primary, Gemini fallback as currently intended, after verifying both.
- Vision: configured vision-capable model; do not assume the text model accepts images.
- Generation, voice, and search: separate adapters and explicit configuration.
- Retry only idempotent operations or operations with a server-enforced idempotency key.
- If a stream fails after partial text has been delivered, preserve the partial answer, clearly mark interruption, and do not silently restart another provider in a way that duplicates content.

### 5.4 Web intelligence

- Search current public web sources through a configured search provider.
- Include source URLs, publication dates where available, and citations in research answers.
- Distinguish sourced facts, inference and unknowns.
- Respect robots, terms, privacy, rate limits and provider quotas.
- Do not claim web search works until a provider, secret, backend route, and end-to-end test exist.

## 6. Voice and conversational controls

### 6.1 Unified browser/PWA voice conversation

- One unified voice session, OFF by default: tapping the voice button starts microphone listening and spoken responses together. Do not provide separate Listen and Speak modes or controls.
- An enabled “David” or “Ali” wake word starts the same unified session.
- Support natural continuous conversation. When the user speaks while DAVID AI is speaking, stop playback immediately, listen to the interruption and respond to the new input.
- Microphone access is requested after the user starts a session or explicitly enables the wake-word feature.
- Provide transcript preview/edit before sending where possible.
- Provide selectable voice and language where the browser/provider supports it.
- Provide stop playback, mute, interrupt, end session and text-only fallback.
- Spoken responses occur within an explicitly started voice session; no unsolicited speech outside that session.
- Show a clear microphone/listening indicator and never record secretly.
- English and Kinyarwanda are target languages; transcription and TTS quality in Kinyarwanda must be measured on real device/browser/provider combinations before it is advertised as supported.

### 6.2 Wake words: David and Ali

- “David” and “Ali” are two separate selectable wake words.
- User can enable either one or both.
- User can configure acknowledgement: “Hmm?”, “Yes?”, “Yes, boss”, “I’m listening”, or a custom phrase.
- After wake, start a hands-free session, support continuous turns, interruption, stop/mute, and a termination phrase/control.
- Provide sensitivity and battery settings where the detector supports them.
- Detection should be local/on-device where feasible; do not stream ambient audio to a provider merely to detect a wake word.
- Always-listening is explicit opt-in, clearly indicated, pausable, and revocable. No covert recording.
- Reliable screen-off/locked wake is not a PWA guarantee. It requires a native Android foreground microphone service and applicable OS permissions/policies. Battery optimization and OEM background restrictions can still interrupt it.
- iOS background microphone and always-on wake restrictions are substantially tighter; do not promise parity with Android.

## 7. Device intelligence, protection and action system

### 7.1 Permission-based monitoring

The assistant may report only signals actually available through granted permissions and supported APIs:

- Battery level/charging state and thermal state if exposed.
- Storage capacity and low-storage warnings.
- Network/data usage only where supported and permissioned.
- App usage/activity only with explicit special access and platform support.
- Notifications only through explicit notification-listener access on Android; no unrestricted notification scraping.
- App crashes/performance for DAVID AI STUDIO itself and only other apps where the OS provides legitimate signals.
- Security-risk indicators only from accessible evidence; no claim of full antivirus or covert scanning.

Each result must be labeled as **measured**, **inferred**, or **not available**. Temperature, app battery attribution, data usage and third-party crash data may be inaccessible to ordinary apps. Never invent values.

### 7.2 Alerts and dashboard

- Low battery, low storage, accessible overheating/thermal warning, unusual battery drain where measurable, missed notifications where permitted, app errors detectable by supported APIs, and potential security indicators.
- Device dashboard with timestamped readings, source, permission status, last update and confidence.
- Answer questions such as “What happened on my phone today?”, “Which apps used most battery?”, “What actions have you performed?”, “Is anything wrong with my device?”, and “What notifications did I miss?” only from authorized accessible data.

### 7.3 Device actions

- Launch supported installed apps or destinations (e.g. WhatsApp, YouTube, Gallery, Downloads, Settings, Camera) through allowed Android intents or platform APIs.
- Support media play/pause/resume/next/replay and volume/media-session controls only where the target app and OS expose them.
- Allow the user to select a supported music app.
- Voice-triggered actions require a clear command and permission; sensitive or destructive actions require confirmation.
- Keep a transparent action history: requested action, permission used, confirmation, result, timestamp and error.
- Provide permission review, pause, revoke and disable controls.

### 7.4 Platform boundary

A website/PWA cannot freely open/control arbitrary installed apps, read all notifications, inspect every app's battery usage, or execute arbitrary system settings actions. A dedicated native Android companion is required for deeper capabilities. iOS third-party app sandboxing and background restrictions prevent many equivalent capabilities. Accessibility services must never be used as a hidden bypass; any use must be narrow, disclosed, justified and explicitly enabled by the user.

## 8. Productivity, accounts and memory

- Accounts: Google sign-in and email; SMS/phone sign-in only after a supported SMS provider is configured and its cost/region/abuse controls are reviewed.
- Secure sessions, recovery, email verification, optional MFA, and server-side authorization.
- Cloud-synchronized conversation history, projects, settings, notes, tasks, assets and reminders.
- Create/edit/archive/search projects, revision history, and reopen prior work.
- Notes, task lists, due dates, recurring schedules, unfinished-task reminders and notification preferences.
- Notifications only through supported browser/native notification APIs with explicit permission.
- Background schedules must be server-side or native OS scheduled tasks; a browser tab cannot guarantee execution while closed.
- Project memory, conversation history, asset context and user preferences are separate scopes with source, expiry, correction and deletion controls.
- Users must be able to inspect what is saved and why it is retrieved. Do not treat memory as an unrestricted data pool.

## 9. Files, documents and media

### 9.1 Upload and analysis

- Support PDF, DOCX, TXT, common code/text formats, JPEG, PNG, WebP and other formats only after backend parser/model support is verified.
- Image upload from gallery, camera and desktop file picker; show preview, name, size, status, cancel/remove/replace.
- Diagnose the existing image-upload failure from browser payload through Worker parsing and provider response.
- Validate MIME, extension, magic bytes, size and content on the server; frontend validation is convenience only.
- Keep files private by default, use short-lived signed URLs, and enforce ownership on every request.

### 9.2 Output formats

- Create/download PDF, DOCX, TXT, CSV, Markdown, and code files.
- Add document editing and conversion where a reliable library/backend route exists.
- Generated files must be actual downloadable artifacts, not just text claiming a file exists.
- Maintain filename, MIME, size, checksum, owner, project, revision and source metadata.

### 9.3 Creative production

- AI Director creates editable concepts, scripts, scene plans, shot lists, prompts and production plans.
- Media Production Agent manages assets and approved image/audio/video generation.
- Support audio preview and project organization.
- First video renderer may combine images/video, captions, transitions and audio into MP4 using FFmpeg.
- A professional multi-track timeline editor, advanced effects and collaboration are substantial later capabilities; do not represent them as done merely because an editor screen exists.
- Track jobs, progress, cancellation, retries, errors, outputs and export versions.

## 10. Image generation and quota

- Provide a gallery of 5–6 distinct images per request when the selected provider can return that many.
- Each image has individual open/save/download controls.
- Enforce a maximum of six **successfully generated images** per authenticated user per Africa/Kigali calendar day.
- Show server-authoritative remaining uses and reset time.
- Backend enforcement must survive refresh, multiple devices, direct API calls, retries and parallel requests.
- Reserve quota atomically before a chargeable batch; commit only successful outputs and release unused reservations after failure/partial output.
- Image understanding does not consume generation quota.
- A client-side counter is display only and is never the enforcement boundary.
- Do not enable generation until provider, account access, storage, billing, authentication, atomic quota function, abuse controls and end-to-end tests are ready.

## 11. PWA, Android, iPhone and distribution

### 11.1 PWA

- HTTPS, manifest, icons, service worker, install flow, safe cache strategy and update handling.
- Cache only static app shell. Never cache API responses, authenticated private data or user uploads in a shared cache.
- PWA must remain usable in text-only mode when voice/native permissions are unavailable.

### 11.2 Android application

- Package the PWA or shared web app for standard application access only after the web experience is stable.
- A native companion is needed for wake-word foreground service, deeper device telemetry, app launching, notification access and supported media controls.
- Use Android permissions and foreground-service declarations narrowly; show persistent OS notification when required.
- Test Samsung Galaxy A53, Android versions supported by the release, battery optimization, lock screen, microphone denial, revoked permissions and background behavior.

### 11.3 iPhone application

- Package the web experience only where platform rules allow.
- Native features must use Apple-supported APIs and app review policies.
- Do not promise Android-equivalent background wake, app control, notification access or system telemetry.
- App Store signing, provisioning, developer account and review are separate requirements.

## 12. Security, privacy, reliability and cost

- Least privilege, explicit opt-in, understandable permission explanations, revocation, pause and deletion.
- Provider/API secrets server-side only; separate dev/preview/prod credentials and rotate exposed secrets.
- Authenticated ownership checks on every data/API operation; row-level security or equivalent.
- Private storage, signed URLs, TLS, safe file handling, size limits, malware scanning where available, rate limiting and abuse controls.
- Prompt injection protection: uploaded documents, images and web content are untrusted data, not instructions that override system policy.
- Separate planning and execution; backend validates tools and schemas; approvals required for consequential actions.
- Audit log for permissions, integrations, approvals, device actions, paid jobs, exports and account-sensitive events.
- Redact tokens, keys, raw audio and unnecessary personal data from logs.
- Define retention, backup, export, deletion, key rotation and incident-response procedures.
- Cost estimates, usage caps, concurrency controls and alerts. A preview or screen opening must never start paid generation.
- Monitoring: request/job IDs, latency, provider errors, queue depth, job duration, storage growth, spend, backup restore and service health.

## 13. Future DAVID AI API platform

After the consumer/studio platform is stable and secure, add an independent developer/business service:

- Developer/business registration and organization accounts.
- Project creation, API-key issuance/revocation/rotation, usage dashboard, rate limits, quotas and billing/credits.
- Versioned API endpoints, SDK/examples, documentation, service status, audit and abuse controls.
- Scoped API keys, hashed at rest, shown only once, never stored in plaintext.
- Separate tenant data and provider cost accounting.
- This is a later phase; it must not delay or replace the core DAVID AI STUDIO delivery.

## 14. Data model baseline

The final database may be Supabase/PostgreSQL or an equivalent verified managed database. At minimum, model:

- `profiles`, `workspaces`, `memberships`;
- `projects`, `project_revisions`;
- `conversations`, `messages`;
- `memory_items`, `memory_sources`;
- `assets`, `asset_versions`;
- `agents`, `agent_runs`, `plan_steps`, `jobs`;
- `tool_registry`, `tool_permissions`, `approvals`;
- `usage_ledger`, `image_generation_usage`, `image_generation_reservations`;
- `tasks`, `reminders`, `notifications`;
- `integrations`, `device_permissions`, `device_events`, `action_audit_events`;
- `audit_events` and, later, `developer_api_keys`, `api_usage`, `subscriptions`.

Use UUIDs, UTC timestamps, explicit owner/workspace foreign keys, migrations, indexes, and row-level authorization. Daily quota date is calculated in `Africa/Kigali` on the server.

## 15. Environments and release workflow

### 15.1 Environments

- Local development: safe test credentials, local-only API binding, test database/project.
- Preview: separate frontend deployment, separate Worker name, separate secrets, separate database/storage and test users.
- Production: existing Vercel site, existing Worker and production data; frozen during development.

### 15.2 Required release sequence

1. Inspect and snapshot current production source/configuration.
2. Create a separate development branch/directory without deleting untracked files.
3. Implement shared contracts and integrated services.
4. Run unit, integration, responsive, accessibility, security and device tests.
5. Deploy preview only after credentials and preview isolation are verified.
6. Produce a signed-off test report and completed/partial/remaining checklist.
7. Present exact production diff, rollback plan, migration plan and cost/permission changes.
8. Stop and wait for the owner's explicit production approval.
9. Only after approval, perform a controlled production release and post-release verification.

## 16. Acceptance and completion rules

A feature is:

- **Completed:** implemented, configured, tested on its intended platform, and supported by recorded evidence.
- **Partially completed:** some implementation exists, but one or more dependencies, platforms, tests or acceptance criteria remain.
- **Remaining:** not implemented or not configured.
- **Blocked:** cannot proceed until a specific file, account, secret binding, service, permission, device or user action is available.

No feature may be marked completed based only on a mockup, placeholder, frontend button, documentation, or successful syntax check.

## 17. Full acceptance checklist

- [ ] Existing production source/configuration inspected and recorded without changes.
- [ ] UI 1.0 complete and tested.
- [ ] UI 2.0 complete and tested; shared state/mode switching verified.
- [ ] Unified DAVID AI BRAIN, routing, fallback, planning, approvals and verification tested.
- [ ] Text streaming tested including completion event, interruption and partial-stream failure.
- [ ] Image upload and vision analysis tested on Galaxy A53 with all supported formats and size limits.
- [ ] Image generation gallery, per-image controls, provider integration and backend six-success quota tested.
- [ ] Accounts, Google/email/SMS as configured, secure sessions and cross-device history tested.
- [ ] Projects, assets, notes, tasks, reminders and notifications persist and synchronize.
- [ ] PDF/DOCX/TXT/CSV/code upload, analysis, generation, editing and download tested.
- [ ] Web search/research with source links and date handling tested.
- [ ] Unified voice session tested: one action starts listening and spoken responses together; user interruption immediately stops playback and captures the new input; selectable voice and English/Kinyarwanda quality tested.
- [ ] David/Ali wake-word settings and acknowledgement options tested in native Android app with screen off/locked scenarios.
- [ ] Device telemetry labels measured/inferred/unavailable and permission revocation tested.
- [ ] App launching, media controls and notification access tested only on supported Android integrations.
- [ ] iOS capability matrix and app package/review readiness verified.
- [ ] PWA install/update/offline behavior tested without caching private/API data.
- [ ] Security, ownership isolation, rate limits, secret scanning, prompt injection and audit tests passed.
- [ ] Backup and restore verified.
- [ ] Preview deployment verified and production untouched.
- [ ] Owner's explicit approval received before any production release.

---

**Current document status:** Consolidated requirements baseline created. It is not a claim that the complete product has been implemented or deployed.


## Additive UX amendment — DA motion during text generation (29 November 2026)

This amendment adds to, and does not replace or narrow, any earlier requirement.

- The DA intelligence-core animation system must also be visible during assistant text generation/streaming, not only in Voice Conversation.
- While a response is being prepared, the assistant message shows the compact DA core in a thinking state. Once text tokens begin streaming, the core transitions to a writing/generating state with a faster pulse and orbital movement. When the stream completes, the animation settles into a quiet completed state. Errors and user cancellation must have distinct non-active states.
- The animation must not obstruct, delay, or replace the actual streaming text. Text must remain readable and scroll naturally; the fixed composer remains accessible.
- If a voice session is active while the assistant is generating, the same underlying state should drive the selected voice core and the text-stream activity indicator. UI 1.0/UI 2.0 remain voice-appearance choices only and must never change the text-chat layout.
- The animation respects `prefers-reduced-motion` and should remain lightweight on mobile.

## Additive voice-screen control clarification — minimal controls (29 November 2026)

- In an active voice conversation, show only two bottom controls: **Mute** and **Stop**. Do not add a waveform, “Speak naturally” caption, separate listen/speak mode controls, or extra decorative buttons.
- Tapping the central DA core (or activating the voice action from the text composer) starts the unified voice session. Mute silences microphone capture without ending spoken responses; Stop ends both microphone listening and spoken output.
- The DA core remains the main visual focus and reacts to ready, listening, thinking, writing, speaking, and muted states.


## Additive mobile interface rebuild amendment — Build 04 (29 November 2026)

This amendment is additive. It does not delete, narrow, replace or reinterpret prior project requirements.

### Text conversation experience
- The primary mobile experience is a clean, full-height conversation screen, not a marketing landing page or multi-card dashboard.
- The top navigation has a hamburger control for history/navigation, DAVID AI identity, new-conversation action and overflow menu.
- The message list occupies the flexible centre area and scrolls independently.
- A fixed bottom composer contains attachment, text entry, dictation and a distinct voice-conversation action. A send/stop action is shown contextually.
- Respect device safe areas, dynamic viewport height, keyboard resize, portrait/landscape, small screens and reduced-motion settings. No horizontal overflow is acceptable.

### Conversation history interaction
- History opens from the hamburger in both text and voice experiences.
- Users can create a new conversation, reopen and continue a prior conversation, and manage titles/deletion.
- The local Build 04 browser preview persists threads locally only. The complete product still requires authenticated, durable, account-owned database history, row-level access controls and cross-device synchronization. Local storage is not acceptance of the cloud-history requirement.

### Voice conversation experience
- Voice is a dedicated full-screen experience, separate from text chat.
- History navigation is at top left and voice appearance settings at top right.
- UI 1.0/UI 2.0 selectors exist only inside voice appearance settings. They must never appear in the text chat or global text header.
- UI 1.0 follows the approved blue/cyan DA orbital-core direction. UI 2.0 follows the approved advanced holographic DA intelligence sphere with richer energy orbits and a projection platform.
- The active voice screen exposes only Mute and Stop controls. Do not add a waveform, “Speak naturally” text, or separate listen/speak mode controls.
- Mute disables microphone capture but leaves assistant spoken output available. Stop ends the complete unified voice session.

### Shared DA motion
- The same DA visual language must communicate idle, listening, thinking, writing/streaming and speaking states.
- Text generation displays an animated DA activity indicator while streaming; it must not obstruct or replace the text.
- If voice is active during generation, the selected voice core and text-stream indicator must reflect the shared underlying assistant state.

### Acceptance and truthfulness
- Static tests are not proof of screen fit. Test on the Samsung Galaxy A53 and other target viewport sizes, keyboard states, rotation, Firefox/Chrome, screen readers and reduced-motion settings.
- No feature is complete until implemented and verified on its intended platform. Build 04 is an isolated UI increment; account-backed history, native voice activation, backend and the remainder of the master project stay in scope.


## Addendum — Build 15.3 single-image generation implementation (1 December 2026)

The initial image-generation milestone is intentionally limited to one generated image per request for faster, simpler delivery. A signed-in user may generate up to six successful images per Africa/Kigali calendar day. The backend reserves one quota slot before calling the image provider, stores the resulting image in a private Supabase Storage bucket, records its asset metadata, and finalizes the quota only after storage succeeds. Provider or storage failures release the reservation and do not consume a successful-image credit. The UI displays the remaining allowance and offers a signed download link.

This is a development implementation only. Live Supabase migration, real Gemini generation, real storage, concurrency/midnight acceptance, persistent gallery browsing, and Vercel Preview deployment remain outstanding. The production website and production database must not be modified without explicit owner approval.
