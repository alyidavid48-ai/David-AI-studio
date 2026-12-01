#!/usr/bin/env bash
# Adds microphone/network permissions to the generated Android project.
set -euo pipefail
M="android/app/src/main/AndroidManifest.xml"
[ -f "$M" ] || { echo "Run 'npx cap add android' first."; exit 1; }
for p in INTERNET RECORD_AUDIO MODIFY_AUDIO_SETTINGS; do
  grep -q "android.permission.$p" "$M" || sed -i "s#</manifest>#    <uses-permission android:name=\"android.permission.$p\" />\n</manifest>#" "$M"
done
# Android 11+: allow the app to see the system speech recognizer.
grep -q "android.speech.RecognitionService" "$M" || sed -i 's#</manifest>#    <queries><intent><action android:name="android.speech.RecognitionService" /></intent></queries>\n</manifest>#' "$M"
echo "Permissions patched in $M"
bash "$(dirname "$0")/install-native.sh"
