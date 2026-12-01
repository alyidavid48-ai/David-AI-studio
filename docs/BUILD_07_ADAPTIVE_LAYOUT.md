# Build 07 — Adaptive Primary/Secondary Workspace

## Why this build exists
Build 06's stylesheet did force a flex row, but it still used one shared shell and could show the Send button in addition to the Voice Conversation button. The package also had an old service-worker cache name, making stale styles a possible reason an older layout remained visible.

## Changes
- Added a dedicated Primary Mobile Studio presentation and a Secondary Desktop Studio presentation.
- Added viewport detection (mobile <768 CSS px; tablet 768–1099; desktop >=1100) with live resize/orientation recalculation.
- Added optional Auto/Primary/Secondary preference under general workspace settings.
- Added persistent desktop history/navigation rail; mobile continues to use the history drawer. Both render the same thread collection.
- Composer is a strict single horizontal row. Attach, reply input, record/dictation and voice are visible in that order. When typing, Send replaces Voice Conversation in the last slot.
- Preserved the live website dark/navy brand foundation and green API-online status indicator.
- Enhanced both voice appearance styles; UI 1.0/2.0 remain in Voice Conversation settings only; only Mute and Stop are session controls.
- Bumped service-worker cache to v7 and versioned app CSS/JS URLs.

## Verification
33 automated tests pass; Worker syntax checks pass. Actual Galaxy A53 rendering and microphone tests remain open.

## Not claimed complete
Authenticated cloud history, production auth, native wake words, native Android/iOS packages, full agent execution, image generation/quota, device monitoring/actions, document/media pipelines and future developer API remain tracked as incomplete in the master checklist.
