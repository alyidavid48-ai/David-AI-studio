# DAVID AI STUDIO — Accounts & cloud history setup (Supabase)

Use a **separate development Supabase project**, never production.

## 1. Create the project and database
1. supabase.com → New project.
2. SQL Editor → run `database/001_core_schema.sql`, then `database/002_cloud_history.sql`.
3. Authentication → Providers: Email is on by default. For Google: enable it and add your OAuth client ID/secret.
4. Authentication → URL Configuration: add your site URL(s) to Redirect URLs (e.g. `http://127.0.0.1:4173/web/index.html`, and your deployed address). For the Android app, email/password works as is; Google sign-in inside the app needs extra native setup and is not included.

## 2. Connect the app
Project Settings → API. Copy **Project URL** and the **anon public** key into `web/config.js`:
```js
SUPABASE_URL: 'https://xxxx.supabase.co',
SUPABASE_ANON_KEY: 'eyJ...',
```
The anon key is meant to be public; Row Level Security protects data. **Never** put the `service_role` key anywhere in this project.
For the Android build, set `SUPABASE_URL` and `SUPABASE_ANON_KEY` as environment variables / GitHub secrets (see `ANDROID_SETUP.md`).

## 3. How it behaves
- Not configured → app stays local-only; Settings says cloud sync is off.
- Settings → Account: create account / sign in / Google / password reset / sign out.
- On sign-in: cloud conversations are pulled, local-only conversations are uploaded, newest wins per conversation.
- Each message exchange, rename and delete syncs to your account. If offline, the local copy is kept and the next change syncs.
- Sign out clears this device's local history (it stays in your account).

## Limits (honest)
- Verified only against a mock Supabase in automated tests, not a real project. Do a real sign-up/sign-in/sync test on two devices.
- Sync is last-writer-wins per conversation; editing the same conversation on two devices at once can overwrite messages.
- Passwords and email confirmation are handled by Supabase; configure email templates/SMTP for production.
- Phone/SMS sign-in, image history/storage, and projects are not included.


## Image generation preview setup

Image generation requires a separate DEVELOPMENT Supabase project. Apply `database/003_image_generation_v1.sql` after `database/001_core_schema.sql` and `database/002_cloud_history.sql`. The migration creates a private `generated-images` Storage bucket and grants the three quota RPCs to `service_role` only.

Set these as Vercel Preview environment variables only:

- `SUPABASE_URL` — development Supabase project URL
- `SUPABASE_ANON_KEY` — public anon key (server-side copy used for access-token validation)
- `SUPABASE_SERVICE_ROLE_KEY` — private service-role key; never add it to `web/config.js` or client code
- `GEMINI_API_KEY` — server-side Google Gemini API key with image generation access
- `GEMINI_IMAGE_MODEL` — defaults to `gemini-3.1-flash-lite-image`
- `GENERATED_IMAGES_BUCKET` — defaults to `generated-images`

The browser sends only the user's Supabase access token and prompt. The API validates the session, reserves exactly one image atomically, generates one image, stores it privately, and finalizes the reservation only after storage succeeds. Failed generation or storage releases the reservation. The quota is six successful images per user per `Africa/Kigali` calendar day.
