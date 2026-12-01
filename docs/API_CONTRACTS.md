# DAVID AI STUDIO — Development API Contracts

These are the current starter endpoints. They are not the complete production API. The local adapter is bound to `127.0.0.1` only.

## `GET /api/health`

Returns capability/configuration booleans only; it never returns secret values.

```json
{
  "ok": true,
  "environment": "development-only",
  "providers": { "groqConfigured": false, "geminiConfigured": false },
  "features": {
    "chat": true,
    "vision": false,
    "imageGeneration": false,
    "authentication": false,
    "persistentHistory": false
  }
}
```

## `POST /api/chat`

Request:

```json
{ "message": "Hello DAVID AI" }
```

The route accepts a `message` string or a bounded `messages` array containing user/assistant turns. It adds the DAVID AI identity/safety system instruction on the server. The preferred response is Server-Sent Events:

```text
data: {"text":"Hello"}

data: {"text":" there"}

data: {"done":true,"provider":"groq","requestId":"...","completed":true}
```

An error event contains `error` and may contain `interrupted:true`. If a provider fails before the first stream is opened, the starter may try the configured fallback. If a stream fails after partial text, the partial text is preserved and the client is told it was interrupted; the starter does not silently restart and duplicate the answer. A non-stream JSON response with `{ "reply": "..." }` is also accepted by the frontend for compatibility testing.

## `POST /api/vision`

Multipart fields:

- `image`: JPEG, PNG, WebP or GIF file, max 6 MiB in this development starter.
- `question`: optional text, max 4,000 characters.

Response:

```json
{ "reply": "...", "provider": "gemini", "model": "..." }
```

The starter checks MIME, size and basic file signature. Provider-specific support for GIF and other formats still needs a real account/device test. This route is not yet authenticated and must remain local-only.

## `POST /api/images/generate`

Returns HTTP 501 intentionally. No image-generation provider, authenticated identity, private asset storage, paid-job approval or atomic six-image Kigali-day quota is wired into this starter. Do not replace the 501 response with a client-side fake counter.

## Planned authenticated API areas

- `/auth`, `/profile`, `/workspaces`
- `/projects`, `/projects/:id/revisions`
- `/conversations`, `/conversations/:id/messages`
- `/assets`, `/documents`
- `/brain/run`, `/agents`, `/jobs`, `/approvals`
- `/voice/transcribe`, `/voice/synthesize`, `/voice/sessions`
- `/tasks`, `/reminders`, `/notifications`
- `/device/permissions`, `/device/events`, `/device/actions`
- `/images/usage`, `/images/generate`
- `/search`
- Later developer API: `/v1/*`, developer keys, usage and billing endpoints.

All future routes require authenticated ownership checks, request schemas, rate limits, idempotency for chargeable operations, audit records and tests. Never expose provider or service-role keys to the browser.
