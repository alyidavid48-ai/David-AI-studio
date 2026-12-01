import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = f => fs.readFileSync(root + f, 'utf8');
const J = 'native/android/src/main/java/com/davidaistudio/app/';

test('native wake matcher passes its plain-JVM tests', () => {
  let out;
  try { out = execFileSync('bash', [root + 'native/android/test/run.sh'], { encoding: 'utf8', timeout: 60000 }); }
  catch (e) { if (/jdk\.compiler|not found|No such file/i.test(String(e.stderr || e.message))) return; throw e; }
  assert.match(out, /ALL PASSED/);
});

test('native sources exist and the plugin, service and activity agree on names', () => {
  for (const f of ['MainActivity', 'WakeWordPlugin', 'WakeWordService', 'WakeMatcher']) assert.ok(fs.existsSync(root + J + f + '.java'), f);
  const plugin = read(J + 'WakeWordPlugin.java'), service = read(J + 'WakeWordService.java'), main = read(J + 'MainActivity.java');
  assert.match(plugin, /name = "WakeWord"/);
  assert.match(main, /registerPlugin\(WakeWordPlugin\.class\);\s*\/\/[^\n]*\n\s*super\.onCreate/);
  assert.match(service, /FOREGROUND_SERVICE_TYPE_MICROPHONE/);
  assert.match(service, /START_NOT_STICKY/);
  assert.match(service, /\\"\[unk\]\\"/);
  for (const m of ['start', 'stop', 'pause', 'resume', 'status', 'getPendingWake']) assert.match(plugin, new RegExp(`public void ${m}\\(PluginCall`), m);
});

test('install script declares the service, permissions and Vosk dependency', () => {
  const s = read('scripts/install-native.sh');
  for (const p of ['RECORD_AUDIO', 'FOREGROUND_SERVICE_MICROPHONE', 'POST_NOTIFICATIONS']) assert.match(s, new RegExp(p));
  assert.match(s, /foregroundServiceType="microphone"/);
  assert.match(s, /vosk-android/);
  assert.match(read('scripts/patch-android.sh'), /install-native\.sh/);
  assert.match(read('scripts/fetch-vosk-model.sh'), /model-en-us/);
  assert.doesNotMatch(read('web/app.js') + read(J + 'WakeWordService.java'), /porcupine|accessKey/i);
});

test('web app uses the native plugin, pauses it during a conversation, and has an idle timeout', () => {
  const js = read('web/app.js');
  assert.match(js, /Plugins\.WakeWord/);
  assert.match(js, /nw\.pause\(\)/); assert.match(js, /nw\.resume\(\)/);
  assert.match(js, /addListener\('wake'/); assert.match(js, /getPendingWake\(\)/);
  assert.match(js, /function touchVoiceActivity/);
  assert.match(read('web/index.html'), /id="wakeIdle"/);
});
