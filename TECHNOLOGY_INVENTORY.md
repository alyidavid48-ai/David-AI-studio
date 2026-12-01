# DAVID AI STUDIO — Technology and Dependency Inventory

**Status date:** 28 November 2026. Pricing and quotas are intentionally not quoted as fixed facts; verify current provider terms before purchase or production use.

## 1. Existing / historically observed

| Technology/service | Role | Status | Cost classification |
|---|---|---|---|
| HTML, CSS, browser JavaScript | Existing frontend | Present in archived starter files; current production source not fetched in this run | Free/open standards |
| Vercel | Known live frontend hosting | Historical deployment; current settings not inspected | Free/paid tiers; verify current plan |
| Cloudflare Workers | Known API gateway | Historical production and preview Workers recorded; not fetched in this run | Free/paid usage tiers; verify current quotas |
| Node.js | Termux/local scripting and Worker-style local adapter | Used in previous project workflow; verify installed version on phone | Free/open source |
| Git | Source/version control | Existing GitHub repo and `main` branch recorded historically | Free; GitHub plan may vary |
| Termux | Android development environment | User's working environment | Free/open source |
| Groq API | Primary text model route | Previously configured server-side binding name known; current key/model status not verified | Usage/pricing depends on account/model |
| Gemini API | Fallback/vision route | Previously configured server-side binding name known; current key/model status not verified | Usage/pricing depends on account/model |
| Web Speech API | Browser speech input/output in archived starter | Code present in archived package; browser support varies | Usually browser-provided; service/voice behavior varies |
| Service Worker + Web App Manifest | PWA shell | Present in archived package | Free web standards |

## 2. Proposed core stack (not yet provisioned)

| Technology | Intended role | Required? | Cost / account note |
|---|---|---|---|
| Cloudflare Worker | Secure API edge, provider routing, auth checks, webhooks | Keep/extend existing pattern | Free/paid tier; check request limits |
| PostgreSQL (Supabase candidate) | Accounts, projects, conversations, tasks, quotas, audit | Yes for synchronized multi-user product | Free/paid tiers; verify region/limits |
| Supabase Auth or equivalent | Google/email login and session validation | Yes | Provider plan and OAuth setup required |
| SMS OTP provider | Phone login | Optional; required only if SMS login is enabled | Usually paid per message; country support must be checked |
| Private object storage (Supabase Storage or R2) | Uploads, generated files and assets | Yes for durable file library | Storage/egress limits and cost apply |
| Cloudflare Queues or equivalent | Background generation, document/media jobs | Required for long-running jobs at scale | Plan/usage limits apply |
| FFmpeg | Audio/video probe, assembly and MP4 rendering | Required for video export workflow | Open source; compute/storage hosting costs remain |
| Web search API | Search and research agent | Required for live web intelligence | Provider-specific paid/free quotas; not selected |
| Speech-to-text / text-to-speech provider | Higher-quality voice, language coverage | Optional in addition to browser/native APIs | Provider-specific pricing; Kinyarwanda must be tested |
| Image-generation provider | Image generation and gallery | Required for image generation | Paid usage likely; not selected/verified |
| Android SDK + Kotlin | Native companion, wake word, app/media/device integration | Required for deeper Android controls | Toolchain free; device testing required |
| iOS SDK + Swift / Xcode | Native iPhone app | Required for App Store/native iOS build | Xcode/macOS environment and Apple account needed |
| Firebase Cloud Messaging / APNs or equivalent | Push notifications | Needed for reliable native push | Service/account configuration and limits apply |
| Play Console | Android app distribution | Needed for Google Play release | Developer registration fee; verify current amount |
| Apple Developer Program | iPhone distribution | Needed for App Store release | Annual fee; verify current amount |

## 3. Libraries and packages

The current starter package intentionally uses browser-native APIs and no frontend framework. Proposed dependencies should be added only when implementation needs them:

- `node:test` for zero-dependency unit tests in the local Worker adapter.
- Cloudflare Workers runtime APIs for the deployed Worker.
- A managed auth client SDK only after the selected auth provider is confirmed.
- PDF/DOCX parsers and generators only after selecting compatible, maintained libraries and validating Android/Worker/runtime constraints.
- FFmpeg for media processing in a background worker environment, not in the browser.
- Kotlin/AndroidX libraries for the native Android companion after Android project/toolchain access is available.

No production npm dependencies were installed by this run. No external service was provisioned.

## 4. Existing secret binding names (never values)

- `davidaiworkgroqapikey` — historical Groq secret binding name.
- `geminiapikey` — historical Gemini secret binding name.
- The local starter reads these names from process environment only for local testing. It does not contain values.
- Separate development secrets must be supplied locally; do not copy production secrets into preview without an explicit security review. Prefer dedicated development keys.

## 5. Missing configuration checklist

- [ ] Current GitHub repo clone and current production/preview source snapshot.
- [ ] Current Cloudflare account ID and permission-scoped API token for a new development Worker, if remote preview is chosen.
- [ ] Separate development Groq and Gemini keys/model IDs; verify current model availability.
- [ ] Auth provider project, Google OAuth client configuration and redirect URLs.
- [ ] SMS provider and Rwanda delivery/cost validation if SMS login is required.
- [ ] Database project, migrations, row-level security and backup policy.
- [ ] Private asset storage bucket and signed URL policy.
- [ ] Queue/background worker environment for document and media tasks.
- [ ] Image-generation provider, API access, multi-image support and billing approval.
- [ ] Web search provider and secret.
- [ ] Speech provider decision and English/Kinyarwanda quality results.
- [ ] Android SDK/build environment, signing key custody, permissions and companion app project.
- [ ] Mac/Xcode environment and Apple Developer account for iOS distribution.
- [ ] Push notification credentials and app identifiers.
- [ ] Budget/usage caps and retention/deletion decisions.

## 6. Free versus paid summary

The development starter, Markdown docs, Node local tests, HTML/CSS/JS, Git, Termux, and open-source FFmpeg/Kotlin tooling can be used without purchasing software. This does **not** mean production hosting, model calls, SMS, storage, background processing, search, push delivery, or app-store distribution are free. Confirm current account quotas and pricing before enabling paid capabilities.
