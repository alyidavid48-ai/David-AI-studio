# DAVID AI STUDIO — Android app setup (Capacitor)

This wraps the existing `web/` app in a native Android shell. It is prepared but **not built or tested here** (no Android SDK or network in the build sandbox).

## Easiest: build the APK in the cloud (no SDK on your phone)
1. Put this project in a **private** GitHub repo (development branch, not production).
2. Repo → Settings → Secrets → Actions → add `DAVID_API_BASE_URL` = your development API address (https).
3. Actions → "Android debug APK" → Run workflow. Download `david-ai-studio-debug-apk` and install it on the Galaxy A53 (allow "install unknown apps").

## Or build on a computer with Android Studio + JDK 21
```bash
npm install
export DAVID_API_BASE_URL=https://your-dev-api.example
npm run android:add     # once
npm run android:debug   # APK: android/app/build/outputs/apk/debug/app-debug.apk
```

## Things you must do / decide
- **App ID**: `com.davidaistudio.app` in `capacitor.config.json` is a placeholder; change it before any Play release (it can't change later).
- **API address**: 127.0.0.1 on a phone is the phone itself, so the app needs a reachable https API. Add `https://localhost` (the Capacitor origin) to the Worker's `ALLOWED_ORIGINS`.
- **API keys** stay on the server. Never put them in the app.
- **Release signing**: debug APKs only. A Play Store build needs your own keystore, which you must keep safe.

## Known limitations
- **Voice recognition**: Android WebView lacks the browser speech API. The app includes a Capacitor speech-recognition adapter, but its plugin integration has not been compiled or run on a device. Verify voice, dictation and interruption on the Galaxy A53.
- **Wake words "David"/"Ali"**: Java source for `WakeWordService`, `WakeWordPlugin`, `WakeMatcher` and `MainActivity` is included and installed by `scripts/install-native.sh`. The sources have not been compiled into an APK or tested on a device. The plain-JVM matcher test is not proof that the Android foreground service works.
- **Device monitoring and app launching/media controls**: remain separate native workstreams; they are not completed by the wake-word service.
- iPhone packaging needs a Mac with Xcode.

## Background wake words ("David" / "Ali") — native service
`scripts/patch-android.sh` (run by `npm run android:add` and the GitHub workflow) now also installs:
- `WakeWordService` — a foreground **microphone** service with a persistent notification and a "Stop listening" button. It runs the **Vosk** offline recognizer restricted to the words *david*, *ali* and *[unk]*, so audio is processed on the phone and never uploaded.
- `WakeWordPlugin` — the bridge the web app calls (`start`, `stop`, `pause`, `resume`, `status`, `getPendingWake`).
- `WakeMatcher` — accepts a wake word only at the start of an utterance with confidence ≥ 0.75 (tested on a plain JVM: `bash native/android/test/run.sh`).

Extra step for local builds: `bash scripts/fetch-vosk-model.sh` downloads the ~40 MB English model (Apache-2.0) into the app assets. The GitHub workflow does this for you.

**How the conversation flows:** say the name **once**. The service speaks your chosen acknowledgement, releases the microphone and opens the app; the app starts a continuous voice session and tells the service to `pause`. You do not repeat the name for each message. The session ends when you tap **Stop** or after the silence timeout (Settings → Wake words, default 3 minutes; "Never" is available); the app then calls `resume` and the service listens for the name again.

### Honest limits (read before testing)
- **Never compiled or run here.** The Java files, Gradle edits and manifest edits were written without an Android SDK. Expect to fix compile errors or version mismatches on the first build. Only `WakeMatcher` was executed (12 plain-JVM checks pass).
- **Start it while the app is on screen.** Android 12+ refuses to start a microphone foreground service from the background, so the toggle must be switched on inside the app. The service is deliberately not restarted after the phone reboots or the system kills it; open the app and it resumes.
- **Opening the app from the background** is restricted by Android. The service tries `startActivity`; if blocked, a "Tap to talk" notification appears (a full-screen alert only if you allow it in system settings). The spoken acknowledgement always plays. It does not open over the lock screen.
- **Accuracy:** the small English model with a 2-word grammar can mishear. "Ali" is a common name, and other speech can occasionally be heard as a wake word. Tune `MIN_CONFIDENCE` in `WakeWordService.java` after real-world testing.
- **Battery / OEM kill:** Samsung and others may stop background services. Turn off battery optimisation for the app if it stops listening.
- **Play Store:** a always-on microphone service needs a clear in-app disclosure and a Play Console foreground-service declaration. Not prepared.
- Newer Android versions may need updated Vosk/JNA versions or `compileSdk`; the pinned versions (`vosk-android 0.3.47`, `jna 5.13.0`) are unverified against Capacitor 7.
