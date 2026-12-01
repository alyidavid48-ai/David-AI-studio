# Build 04 — Actual mobile interface rebuild

## User-approved visual references

The implementation was rebuilt against the user's approved DAVID AI mobile conversation screenshot, the DA orbital logo, the UI 1.0 voice reference, and the UI 2.0 holographic voice reference. The screenshots are included in `docs/references/proposed-designs/`.

## Text conversation screen

- Compact header with hamburger/history, DAVID AI brand, new conversation and overflow actions.
- Central scrollable message area with user/assistant message hierarchy.
- Empty state uses a small DA identity mark and short prompt, not a large landing page or dashboard.
- Fixed bottom composer with attachment, message input, dictation and voice-conversation actions.
- Send action appears when text is entered; Enter sends and Shift+Enter inserts a newline.
- The viewport is locked to `100dvh`; the message region flexes and scrolls independently; the composer remains at the bottom and includes Android safe-area padding.

## Conversation history

- Hamburger opens a slide-in drawer.
- New conversation action clears the current screen and creates a new local thread.
- Recent threads can be reopened; overflow supports rename/delete.
- Preview data is stored in localStorage on this device only. No login, cloud database, RLS or cross-device synchronization is implemented by this UI change.

## Voice conversation screen

- Separate full-screen layout; text header is hidden while voice is open.
- Top left opens conversation history; top right opens voice appearance settings.
- UI 1.0 and UI 2.0 selectors are exclusively inside the voice settings popover.
- UI 1.0: DA identity inside a blue/cyan orbital ring system.
- UI 2.0: more advanced holographic DA core, layered energy orbits and projection platform.
- The centre DA core starts the unified voice session.
- Active bottom controls are only Mute and Stop. No waveform and no “Speak naturally” caption.
- Mute stops microphone capture but leaves assistant speech available. Stop ends the voice session and returns to text conversation.

## DA streaming motion

- Assistant message indicator transitions from thinking to writing while SSE chunks arrive.
- The response text remains visible and readable while streaming.
- The voice core uses the same `setCore` state hook when voice is active.
- Completion settles the indicator; cancellation and error are distinct non-active states.
- `prefers-reduced-motion` is respected.

## Known boundaries

- No visual browser screenshot could be captured in the automated environment because browser navigation was blocked by the environment. Static source checks and Node tests passed.
- Real-device layout, Android keyboard, Firefox, landscape, accessibility, microphone, TTS, barge-in and provider response tests remain required.
- History is local preview storage, not the requested authenticated ChatGPT-style cross-device history system.
- The current production repository was not available for a source diff; no production deployment was attempted.
