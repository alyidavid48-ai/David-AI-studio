# Audit and release gates

## Confirmed in the supplied source archive
- Package baseline tests cover origin allowlisting, image validation, Kigali date handling, model validation, chat streaming/fallback and vision handling.
- API origin allowlist, image MIME/signature checks, Kigali date helper, model-name validation and basic route method handling have tests.
- Local API reports missing provider credentials rather than pretending to answer.
- Image generation route deliberately returns 501.
- Development API binds to loopback.
- `web/config.js` points to `http://127.0.0.1:8787`, which is correct only for local testing.
- `web/app.js` and `web/index.html` now contain one unified browser voice-session control; the native wake-word service and device validation are still outstanding.
- David/Ali wake-word controls are disabled placeholders.
- Root `index.html`/`api/chat.js` and `web/` development app use different request/response contracts and deployment roots.
- Development Worker has no production-grade authentication, persistent rate limiting or abuse protection.
- Database schema is a draft, not a migrated/tested live database.

## Corrected in this bundle
- Worker stream completion: connection close alone no longer means successful completion.
- Added regression test for provider stream truncation.
- Replaced separate browser voice controls with one unified tap-to-start session; added static contract tests for shared listening/speaking, barge-in cancellation and preservation of David/Ali native wake-word requirements.
- Updated Termux test instructions to verify the unified session.

## Mandatory before remote preview
- Reconcile root website and `web/` app with a reviewed integration diff.
- Select one canonical API contract and adapt both client/server.
- Configure a separate preview API Worker, database, storage and provider keys.
- Add authentication or Cloudflare Access for preview, rate limits, request-size limits, abuse controls and spend limits.
- Verify model IDs and provider behavior with real dedicated development credentials.
- Test SSE completion/truncation and provider fallback.
- Test image upload from Firefox on Galaxy A53.
- Test UI 1.0/2.0 state sharing, refresh, offline/static cache and responsive layout.
- Implement or clearly gate incomplete features so users are not misled.
- Complete secret scan, dependency review, logs redaction and rollback rehearsal.

## Mandatory before production
- Successful isolated preview and device acceptance tests.
- Authenticated user ownership and database row-level security verified.
- Image quota atomicity and Africa/Kigali midnight behavior verified with parallel requests.
- Voice session and interruption verified on target browsers/devices; native wake-word claims only after Android service tests.
- Security, privacy, cost, backup, migration and rollback reviews signed off.
- Exact release commit and environment changes reviewed.
- Explicit owner approval for that exact production release.
