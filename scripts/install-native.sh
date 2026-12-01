#!/usr/bin/env bash
# Installs the native wake-word service into the generated Capacitor Android project.
# Run from the project root AFTER `npx cap add android`. Safe to run more than once.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT"
APP="android/app"; M="$APP/src/main/AndroidManifest.xml"
[ -f "$M" ] || { echo "Run 'npx cap add android' first."; exit 1; }
PKG="$(node -p "require('./capacitor.config.json').appId")"
DEST="$APP/src/main/java/$(echo "$PKG" | tr . /)"
mkdir -p "$DEST"
for f in MainActivity WakeWordPlugin WakeWordService WakeMatcher; do
  sed "s/^package .*;/package $PKG;/" "native/android/src/main/java/com/davidaistudio/app/$f.java" > "$DEST/$f.java"
done
# Remove the template MainActivity if it lives in a different file (e.g. Kotlin).
rm -f "$DEST/MainActivity.kt"

addperm() { grep -q "android.permission.$1\"" "$M" || sed -i "s#</manifest>#    <uses-permission android:name=\"android.permission.$1\" />\n</manifest>#" "$M"; }
for p in INTERNET RECORD_AUDIO MODIFY_AUDIO_SETTINGS FOREGROUND_SERVICE FOREGROUND_SERVICE_MICROPHONE POST_NOTIFICATIONS USE_FULL_SCREEN_INTENT; do addperm "$p"; done
grep -q "WakeWordService" "$M" || sed -i 's#</application>#        <service android:name=".WakeWordService" android:exported="false" android:foregroundServiceType="microphone" />\n    </application>#' "$M"

G="$APP/build.gradle"
if ! grep -q "vosk-android" "$G"; then
  sed -i '0,/dependencies {/s//dependencies {\n    implementation "com.alphacephei:vosk-android:0.3.47"\n    implementation "net.java.dev.jna:jna:5.13.0@aar"/' "$G"
fi
R="android/build.gradle"
if ! grep -q "alphacephei.com/maven" "$R"; then
  sed -i "s#mavenCentral()#mavenCentral()\n        maven { url 'https://alphacephei.com/maven/' }#" "$R"
fi
[ -f "$APP/src/main/assets/model-en-us/uuid" ] || echo "WARNING: wake-word model missing. Run: bash scripts/fetch-vosk-model.sh"
echo "Native wake-word service installed for package $PKG."
