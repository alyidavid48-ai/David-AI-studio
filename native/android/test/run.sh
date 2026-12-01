#!/usr/bin/env bash
# Runs the plain-JVM WakeMatcher test (needs a JDK 11+ with the single-file launcher).
set -euo pipefail
cd "$(dirname "$0")/.."
T=$(mktemp -d)
{ echo 'import java.util.*; import java.util.regex.*;'
  grep -v '^package \|^import com.davidaistudio' test/WakeMatcherTest.java
  grep -v '^package \|^import java' src/main/java/com/davidaistudio/app/WakeMatcher.java | sed 's/^public final class/final class/'
} > "$T/Combined.java"
java "$T/Combined.java"
