# DAVID AI STUDIO — Vercel preview deployment guardrails

**Build 15.2 direction:** Vercel hosts the static website and Node.js API Functions. The API uses the shared implementation in `worker/src/` through `lib/vercel-handler.mjs`. A new Cloudflare Worker is not required for the Vercel preview.

## 1. Isolation rules

- Keep the existing live Vercel website and production branch untouched.
- Work from a separate Git branch or separate Vercel project configured for Preview.
- Use Preview-only provider keys and any development database/auth/storage projects.
- Do not copy production secrets into Preview.
- Do not enable image generation, cloud accounts or paid media jobs until the relevant provider/service and usage limits are configured.
- Never deploy this package to Production without the owner's explicit approval.

## 2. Vercel preview requirements

1. Import the repository into Vercel, or create a separate preview project.
2. Confirm root directory, static output and API function discovery.
3. Confirm Node.js 22.x is selected.
4. Add Preview-only `davidaiworkgroqapikey` and `geminiapikey` secrets.
5. Add Preview `ALLOWED_ORIGINS` for any custom preview domain. The Vercel-generated deployment hostname is added automatically by the API adapter.
6. Deploy a Preview URL only.
7. Check `/api/health`, streamed `/api/chat`, `/api/vision` with a small supported image, and `/api/memory/extract`.
8. Verify the browser Network panel shows no provider key in request bodies, headers or downloaded frontend assets.
9. Run Galaxy A53 Firefox visual, chat, upload, voice-permission and interruption checks.

## 3. Services not included merely by Vercel hosting

Authenticated user accounts, PostgreSQL, row-level security, private file storage, durable background queues, atomic image quotas and long-running media rendering still require separately provisioned services. The Supabase schema/client is only a starter until a real development project is configured and tested.

## 4. Production release gate

Before any production change, review the exact commit, Vercel environment-variable scopes, security controls, database migrations, storage policy, spend caps, rollback plan and preview test report. Production release remains blocked until the owner approves the exact release.
