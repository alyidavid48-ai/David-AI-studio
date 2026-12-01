# DAVID AI STUDIO — Reference Files Inspected

The following Library items were available and inspected during the 28 November 2026 delivery run. They are reference artifacts, not proof of the current deployed source.

| File | Library date | What it establishes | What it does not establish |
|---|---|---|---|
| `DAVID_AI_STUDIO_Technical_Blueprint_v2(2).pdf` | 15 Nov 2026 | 15-page proposed architecture covering DAVID AI BRAIN, agents, voice, visual intelligence, memory, data model, creative/media pipeline, security, deployment and roadmap | It explicitly says the architecture is proposed and not proof of implementation/deployment |
| `DAVID_AI_Professional_Responsive_Package.zip` | 21 Nov 2026 | Contains `index.html`, `sw.js`, `manifest.json`, `icon.svg`, `README.txt`; responsive dark UI, chat/vision/image generation UI, browser speech input/output, PWA shell | README says it is a frontend package and requires backend routes; not the current 27–28 Nov production source |
| `README(1).txt` | 21 Nov 2026 | Documents archived package routes `/api/chat`, `/api/vision`, `/api/images/generate`; server-side secrets; authenticated six-successful-image daily quota requirement | Does not prove any of those backend routes or quotas are live |
| `index(5).html` | 21 Nov 2026 | Earlier development workspace UI with development/image/video/audio/editor/project areas | UI itself labels chat as demo mode, saves notes locally and states generation/cloud accounts/backend are not connected |
| `README(2).txt` | 21 Nov 2026 | Explicitly describes a starter prototype and warns not to put API keys in browser code | Does not describe the latest production frontend |
| `index(4).html` | 21 Nov 2026 | Older single-file DAVID AI frontend with chat, image analysis and generation UI | Its API calls and UI state are not the current production source without comparison |

## Not available in this run

- Current `~/david-ai-studio/index.html` and current local Git status.
- Current `~/david-ai/worker-production-release.js` and `worker-stream-preview.js` bytes.
- Current GitHub repository clone and commit history.
- Current Cloudflare Worker deployment source/configuration.
- Current Vercel project settings and preview environment variables.

Read-only network checks to GitHub and the live Vercel site failed because DNS resolution was unavailable in this execution environment. The current production system must therefore be inspected on the user's Termux device or from a later connected repository session before any integration work.


## Owner-supplied UI references — 29 November 2026

| Reference | Purpose / binding direction |
|---|---|
| `229250.jpg` / `229250(1).jpg` | Live DAVID Alyi studio screenshot: preserve this website's identity and overall foundation; do not substitute the isolated starter landing page as the final brand experience. |
| `229248.jpg` / `229248(1).jpg` and `229252.jpg` / `229252(1).jpg` | Development preview screenshots: show UI 1.0/UI 2.0 selectors in the global header. This is explicitly the placement to correct, not copy. |
| `229246.jpg` / `229246(1).jpg` | ChatGPT mobile interaction reference: menu/history, new chat, conversation access and bottom composer patterns. Do not copy ChatGPT branding. |
| `229268.mp4` | Voice-core motion inspiration: dark circular radar/reactor, concentric blue/cyan rings, moving orbital light and pulses. Replace JARVIS identity with DAVID AI's approved DA mark. |
| `Neon DA Orbital Logo.png` | Approved DA identity artwork. Included in `web/da-orbital-logo.png` for the voice-core visual. |

The voice UI selector placement requirement is explicit: UI 1.0/UI 2.0 exist only within Voice Conversation and control voice appearance only. They never change text chat.

The exact source screenshots and animation clip are bundled in `docs/references/` so the owner can retain and inspect the visual references offline during development. The two development screenshots are explicitly documented as incorrect selector-placement examples.

## Owner-approved generated design directions — 29 November 2026

| Reference | Approved design intent |
|---|---|
| `proposed-designs/chat-mobile-approved-direction.png` | Clean mobile text conversation inspired by ChatGPT interaction patterns, with compact navigation, clear message area and fixed attachment/text/microphone/voice composer. Preserve DAVID AI branding; do not copy ChatGPT marks. |
| `proposed-designs/voice-ui10-minimal-mute-stop.png` | UI 1.0 voice screen: animated concentric DA orbital core; no waveform or “Speak naturally...” caption; active session shows only Mute and Stop. |
| `proposed-designs/voice-ui20-holographic-core.png` | UI 2.0 voice screen: advanced floating holographic DA intelligence sphere, layered blue/gold orbital energy and projection platform; same minimal Mute and Stop controls. |

These are approved visual targets/mockups, not proof that all pixels or animations have been implemented or verified on the owner's phone.
