# Build 05 — UI rebuild notes

## Visual references retained

- Mobile text chat screenshot: dark navy/black base, electric-blue accents, compact header, DA brand, right-aligned user bubble, left-aligned assistant bubble, bottom composer with +, dictation microphone, and blue voice action.
- UI 1.0 voice reference: centered DA identity with concentric orbital rings and restrained cyan/blue glow.
- UI 2.0 voice reference: larger holographic DA sphere, cyan and gold orbital energy, and projection platform.
- Minimal voice controls: only Mute and Stop. The top settings button opens the voice-only UI selector.

## Interaction placement

- Text chat: menu/history, new chat, overflow, message composer, attachment, dictation, and voice launch.
- Voice chat: history/menu, voice settings, UI 1.0/UI 2.0 selector in settings, DA core, Mute, Stop.
- No UI 1.0/UI 2.0 switch appears in text chat or global navigation.

## Streaming animation

The assistant message receives an animated DA generation emblem while thinking and writing. The existing rule that disabled the writing animation globally was removed. Voice state animations use the same state vocabulary: ready, listening, thinking, writing, speaking, and muted. Reduced-motion preferences remain respected.

## Packaging correction

The package-root `index.html` now redirects to `web/index.html`, the actual conversation application, so starting a server from the package root no longer opens the unrelated legacy landing page.
