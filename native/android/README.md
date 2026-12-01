# Android companion — implementation boundary

No Android APK or native service is included as completed code in this starter. This document preserves the agreed native scope and the required engineering boundaries.

## Required native components

- Kotlin Android application shell and authenticated bridge to DAVID AI STUDIO.
- Foreground microphone service for opt-in local wake-word detection of independently selectable “David” and “Ali”. A persistent OS notification and microphone foreground-service declaration are required where Android policy requires them.
- Wake acknowledgement setting: “Hmm?”, “Yes?”, “Yes, boss”, “I'm listening”, or custom.
- Local wake-word engine selection and licensing review; no ambient audio upload for wake detection by default.
- `PackageManager` / Android intents for supported app launching and destinations.
- `MediaSessionManager` / supported media-session controls for play, pause, next, previous/replay and permitted volume control.
- `BatteryManager`, `StorageManager`, thermal APIs where available, and `UsageStatsManager` only after the user grants the relevant special access.
- `NotificationListenerService` only after the user explicitly enables notification access.
- Transparent device-action log, per-permission pause/revoke controls, and confirmation for sensitive actions.

## Limitations and safety

- A PWA cannot guarantee screen-off wake-word detection. The native foreground service may still be restricted by Android version, OEM battery optimization, user settings and Play policy.
- Detailed third-party app battery attribution, all network usage, arbitrary app internals and all third-party crash data are not generally available to an ordinary app.
- Do not use AccessibilityService as a hidden control bypass. Any accessibility integration needs a narrow, disclosed purpose and explicit user enablement.
- Never claim antivirus-grade protection or a confirmed security incident without authoritative evidence.

## Required build inputs

Android SDK/Gradle-compatible environment, signing-key custody, application ID, notification icon, service permissions, device test matrix and a Galaxy A53 test session. Building a full APK on the user's phone may be resource-intensive; this starter does not claim it has been built.


## Build 12 status
The wake-word service, Capacitor plugin and matcher now exist in `native/android/src/` (Java, installed by `scripts/install-native.sh`). See `ANDROID_SETUP.md`. Still not built: device monitoring, app launching, media controls, notification access, and anything needing a Play-ready release.
