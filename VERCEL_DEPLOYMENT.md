# DAVID AI STUDIO — Vercel hosting and API deployment

**Target:** Vercel hosts the website and the Node.js API. This build does not require a Cloudflare Worker for chat, vision or memory endpoints. The existing `worker/src` code is reused as the shared API core through Vercel Node.js Functions.

## 1. Vercel project

- Import the DAVID AI STUDIO Git repository into Vercel.
- Keep the production branch unchanged until a reviewed preview passes.
- Framework preset: Other.
- Root directory: repository root.
- The site entry point is `index.html`, which opens `web/index.html`.
- API routes are in `api/` and use Vercel's Node.js Web-standard `Request` / `Response` handlers.
- Node.js runtime: 22.x (also recorded in `package.json`).
- The API streams the shared chat response through to the browser.

## 2. Environment variables

Add these in Vercel Project Settings → Environment Variables. Use separate values/scopes for Preview and Production.

| Variable | Purpose |
|---|---|
| `davidaiworkgroqapikey` | Groq server-side secret |
| `geminiapikey` | Gemini server-side secret |
| `GROQ_MODEL` | Optional Groq model override; default is in the provider registry |
| `GEMINI_MODEL` | Optional Gemini model override; default is in the provider registry |
| `ALLOWED_ORIGINS` | Comma-separated exact custom origins, e.g. `https://david-alyi-studio.vercel.app` |
| `AI_PROVIDER_ORDER` | Optional provider priority |

Vercel's `VERCEL_URL` / `VERCEL_BRANCH_URL` are added as exact HTTPS CORS origins automatically. Add any custom domain explicitly to `ALLOWED_ORIGINS`. Do not put provider keys in `web/config.js`, HTML, browser storage, request bodies, Git, or chat messages.

The API adapter deliberately forwards only the listed server-side environment variables and supported `AI_PROVIDER_*` provider settings. It does not forward arbitrary Vercel environment variables.

## 3. Routes

- `POST /api/chat` — streaming chat and provider fallback.
- `POST /api/vision` — image understanding.
- `POST /api/memory/extract` — memory fact extraction.
- `GET /api/health` — secret-free API/provider status.
- `POST /api/images/generate` — authenticated single-image generation, private storage and atomic six-successful-images-per-Kigali-day quota.
- `GET /api/images/quota` — authenticated daily allowance status.

## 4. Image upload payload limit

Vercel Functions normally have a 4.5 MB request-body limit. Vercel announced a 20 MiB public-beta option on 20 November 2026, requiring `VERCEL_SUPPORT_LARGE_REQUEST_BODY=1`, Fluid Compute and the Performance (4 GB) memory setting. Confirm that the account/plan supports these settings before enabling them. If unavailable, image uploads must be compressed below the default request limit or uploaded directly to private object storage; do not assume the 6 MB application-level limit overrides Vercel's platform limit.

## 5. What Vercel does not automatically provide

Vercel hosts the frontend and API functions, but a complete multi-user product still needs provisioned identity, database, private file storage and background-job services. The Supabase schema/client is still a development integration and has not been verified against a live project. Apply the new image-generation migration to a separate development project and configure its credentials before testing quotas and private image storage. Choose and configure services before enabling full cloud history, user accounts, private galleries or long-running media jobs.

## 6. Preview-first release

1. Create/use a non-production Git branch.
2. Configure Preview-only provider secrets and exact origins.
3. Deploy a Vercel Preview.
4. Check `/api/health`, streaming chat, provider fallback and image understanding with test data.
5. Test authentication, database/RLS and storage only after separate development services are provisioned.
6. Run phone/browser acceptance tests.
7. Keep Production untouched until the owner approves the exact commit and release.

No Vercel deployment or production change is performed by this package.


## Preview-only image generation

Do not configure image generation against production credentials. Configure the development Supabase project and Gemini key as Preview-only environment variables using the list in `CLOUD_SETUP.md`. Apply `database/003_image_generation_v1.sql` to the development database. Verify `/api/health` reports image generation enabled, then test one successful generation, a failed provider request (credit released), and a seventh successful-generation attempt (HTTP 429). The UI requires a signed-in account and displays the remaining daily allowance.


## Vercel project settings

The repository includes `vercel.json`: it runs `scripts/build-vercel-config.mjs` and serves the actual app from `web/`. Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` as Preview environment variables so the build script injects only these public client values into `web/config.js`. Set `SUPABASE_SERVICE_ROLE_KEY` and `GEMINI_API_KEY` as server-side Preview environment variables; they are never written to the browser bundle. The production environment must remain unconfigured until a separately approved release.
