# DAVID AI STUDIO — Recorded Delivery Decisions

1. Product identity remains DAVID AI STUDIO / DAVID AI; the two interface labels are UI 1.0 and UI 2.0.
2. UI 1.0 and UI 2.0 are two experiences over one shared account, brain, conversation, file library, project store and settings.
3. Existing Vercel production and Cloudflare production Worker are frozen during this delivery.
4. The starter API is loopback-only in Node so it can be exercised from Termux without Wrangler on Android arm64.
5. The starter has no public auth or rate-limiting implementation and must not be exposed publicly.
6. Groq and Gemini secret binding names are preserved from historical project configuration; actual keys and model availability are not assumed.
7. The historical Groq/Gemini model IDs are configurable defaults only and must be checked against the current accounts.
8. Image understanding is separate from image generation. The generation route is deliberately disabled until provider, auth, storage, approval and atomic quota are ready.
9. The database SQL is a development schema draft; it has not been applied or tested against a real database.
10. Voice is one unified conversation session: starting it activates listening and spoken responses together, and user speech immediately interrupts assistant playback. The session is optional and OFF by default. No background wake word is claimed for the browser; David/Ali wake detection belongs in a native Android companion.
11. Android and iOS are not promised identical capabilities.
12. The future developer/business API service is retained as a later phase after core platform security and reliability.
13. A preview deployment is not production approval. Production requires a separate explicit approval after test report and rollback review.
