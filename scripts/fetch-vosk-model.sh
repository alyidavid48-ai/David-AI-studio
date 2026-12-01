#!/usr/bin/env bash
# Downloads the small English Vosk model (Apache-2.0, ~40 MB) into the Android assets. Needs internet.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT"
OUT="android/app/src/main/assets"
[ -d android/app/src/main ] || { echo "Run 'npx cap add android' first."; exit 1; }
mkdir -p "$OUT"
TMP="$(mktemp -d)"
curl -fL -o "$TMP/m.zip" "https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip"
unzip -q "$TMP/m.zip" -d "$TMP"
rm -rf "$OUT/model-en-us"
mv "$TMP/vosk-model-small-en-us-0.15" "$OUT/model-en-us"
# StorageService needs a uuid file to know when to re-copy the model.
cat /proc/sys/kernel/random/uuid > "$OUT/model-en-us/uuid" 2>/dev/null || date +%s%N > "$OUT/model-en-us/uuid"
echo "Model installed in $OUT/model-en-us"
