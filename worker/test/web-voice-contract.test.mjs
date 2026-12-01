import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const webDir = resolve(here, '../../web');
const [html, app, css] = await Promise.all([
  readFile(resolve(webDir, 'index.html'), 'utf8'),
  readFile(resolve(webDir, 'app.js'), 'utf8'),
  readFile(resolve(webDir, 'styles.css'), 'utf8')
]);

test('web UI exposes one unified voice-session control', () => {
  assert.match(html, /id="voiceSessionButton"/);
  assert.doesNotMatch(html, /id="(?:speechInputToggle|speechOutputToggle|micButton|stopVoiceButton)"/);
  assert.doesNotMatch(app, /speechInputToggle|speechOutputToggle|micButton|stopVoiceButton|inputVoice|outputVoice/);
  assert.match(app, /voiceSessionButton.*toggleVoiceSession/s);
});

test('voice session starts continuous recognition and speaks only inside that session', () => {
  assert.match(app, /state\.voiceSession = true/);
  assert.match(app, /recognition\.continuous = true/);
  assert.match(app, /if \(!state\.voiceSession \|\| !\('speechSynthesis' in window\) \|\| !text\) return/);
});

test('voice barge-in cancels speech and queues a new user request after aborting the current response', () => {
  assert.match(app, /window\.speechSynthesis\.cancel\(\)/);
  assert.match(app, /state\.queuedVoiceMessage = message/);
  assert.match(app, /state\.controller\.abort\(\)/);
  assert.match(app, /if \(queuedVoiceMessage && state\.voiceSession\)/);
});

test('David and Ali wake words remain in settings as native companion requirements', () => {
  assert.match(html, /Wake words: David and Ali/);
  assert.match(html, /NATIVE ANDROID COMPANION REQUIRED/);
});

test('all statically referenced frontend element IDs exist in the development page', () => {
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
  const references = [...app.matchAll(/\$\('([^']+)'\)/g)].map(match => match[1]);
  const missing = [...new Set(references.filter(id => !ids.has(id) && id !== 'toast'))];
  assert.deepEqual(missing, []);
});

test('UI 1.0 and UI 2.0 selectors exist only inside Voice Conversation, never in global header or text chat', () => {
  const header = html.match(/<header[\s\S]*?<\/header>/i)?.[0] || '';
  const chat = html.match(/<section id="chatPanel"[\s\S]*?<\/section>/i)?.[0] || '';
  const voice = html.match(/<section id="voicePanel"[\s\S]*?<\/section>/i)?.[0] || '';
  assert.doesNotMatch(header, /UI 1\.0|UI 2\.0|ui10Button|ui20Button/);
  assert.doesNotMatch(chat, /UI 1\.0|UI 2\.0|ui10Button|ui20Button/);
  assert.match(voice, /id="ui10Button"/);
  assert.match(voice, /id="ui20Button"/);
  assert.match(voice, /id="voiceStage"/);
  assert.match(voice, /id="voiceSessionButton"/);
});

test('voice visual uses the approved DA orbital artwork and persists voice appearance separately', () => {
  assert.match(html, /src="\.\/da-orbital-logo\.png"/);
  assert.match(app, /davidai\.voiceInterface/);
  assert.doesNotMatch(app, /davidai\.uiMode/);
  assert.doesNotMatch(app, /document\.body\.classList\.toggle\('mode-ui20'/);
  assert.doesNotMatch(css, /\.mode-ui20 \.(?:side-panel|content-panel|welcome-row)/);
});


test('text streaming displays the DA generation animation through writing and completion states', () => {
  assert.match(app, /generation-indicator/);
  assert.match(app, /function setGenerationState\(answer, stateName\)/);
  assert.match(app, /setGenerationState\(answer, 'writing'\)/);
  assert.match(app, /setGenerationState\(answer, 'complete'\)/);
  assert.match(css, /\.message\[data-generation-state="writing"\]/);
  assert.match(css, /@keyframes daWritePulse/);
  assert.match(css, /voice-stage\[data-state="writing"\]/);
});

test('voice conversation keeps only Mute and Stop controls while DA core starts the unified session', () => {
  assert.match(html, /id="voiceMuteButton"/);
  assert.match(html, /id="voiceSessionButton"/);
  assert.match(html, /<span>Stop<\/span>/);
  assert.match(html, /id="voiceStage"[^>]*role="button"/);
  assert.match(app, /function toggleMicrophoneMute\(\)/);
  assert.match(app, /voiceStage.*toggleVoiceSession/s);
  assert.match(app, /voiceSessionButton.*stopVoiceSession/s);
});


test('mobile chat uses a fixed compact composer and full-height responsive viewport', () => {
  assert.match(html, /class="chat-topbar"/);
  assert.match(html, /id="menuButton"/);
  assert.match(html, /id="newChatButton"/);
  assert.match(html, /id="moreButton"/);
  assert.match(html, /id="attachButton"/);
  assert.match(html, /id="dictationButton"/);
  assert.match(html, /id="openVoicePanel"/);
  assert.match(css, /height:100dvh/);
  assert.match(css, /\.composer-dock\{flex:none/);
  assert.match(css, /env\(safe-area-inset-bottom\)/);
  assert.match(css, /overflow:hidden/);
});

test('conversation history drawer supports local preview persistence and thread navigation', () => {
  assert.match(html, /id="historyDrawer"/);
  assert.match(html, /id="historyList"/);
  assert.match(app, /davidai\.localThreads/);
  assert.match(app, /function persistCurrentThread\(\)/);
  assert.match(app, /function restoreThread\(thread\)/);
  assert.match(html, /Account-based cloud sync is a separate integration/);
});

test('voice appearance settings are a dedicated voice-screen popover and controls stay minimal', () => {
  assert.match(html, /id="voiceSettingsButton"/);
  assert.match(html, /id="voiceSettingsPopover"/);
  assert.match(html, /id="ui10Button"/);
  assert.match(html, /id="ui20Button"/);
  const voice = html.match(/<section id="voicePanel"[\s\S]*?<\/section>/i)?.[0] || '';
  assert.match(voice, /id="voiceMuteButton"/);
  assert.match(voice, /id="voiceSessionButton"/);
  assert.doesNotMatch(voice, /waveform|Speak naturally/);
});
