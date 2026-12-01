# Build 15.3 — Image generation implementation

## Implemented in this development build
- One image generated per request using the Gemini 3.1 Flash Lite Image model by default.
- Signed-in user validation through Supabase Auth.
- One atomic quota reservation per request.
- Six successful images per user per `Africa/Kigali` calendar day.
- Quota reservation finalized only after private Storage upload and asset metadata insertion succeed.
- Provider/storage failures release the reservation.
- Private generated-image bucket and short-lived signed preview/download URL.
- UI prompt, remaining quota, generated image preview and download link.
- A dedicated Vercel `/api/images/quota` route.

## Required before live Preview testing
1. Create/use a separate development Supabase project.
2. Apply migrations `001_core_schema.sql`, `002_cloud_history.sql`, then `003_image_generation_v1.sql`.
3. Add Preview-only Vercel environment variables from `.env.example` and `CLOUD_SETUP.md`.
4. Enable email/password authentication in the development Supabase project.
5. Confirm the Gemini API key is allowed to call the selected image model.
6. Connect the Vercel workspace and configure the project root to this repository.

## Tests
The automated suite includes mocked tests for authentication rejection, quota exhaustion, successful generation/storage/finalization, provider failure and reservation release, and quota reads. Mocked tests do not prove external account configuration or a live generation.

## Known limitations
- Image gallery history/listing and refreshed signed download links are not implemented yet.
- Google OAuth callback configuration must be completed in the Supabase dashboard.
- The database migration must be applied manually to the development database.
- This build has not been deployed to Vercel or tested against live Gemini/Supabase credentials.
