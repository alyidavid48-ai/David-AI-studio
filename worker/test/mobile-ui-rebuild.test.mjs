import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd().endsWith('/worker') ? resolve(process.cwd(), '..') : process.cwd();
const html = readFileSync(resolve(root, 'web/index.html'), 'utf8');
const css = readFileSync(resolve(root, 'web/styles.css'), 'utf8');
const js = readFileSync(resolve(root, 'web/app.js'), 'utf8');
const rootEntry = readFileSync(resolve(root, 'index.html'), 'utf8');

test('package root opens the actual conversation application, not the legacy dashboard', () => {
  assert.match(rootEntry, /location\.replace\('\.\/web\/index\.html'\)/);
  assert.match(rootEntry, /url=\.\/web\/index\.html/);
});

test('text chat has compact navigation and fixed attachment, dictation, and voice composer actions', () => {
  for (const id of ['menuButton', 'newChatButton', 'moreButton', 'attachButton', 'promptInput', 'dictationButton', 'openVoicePanel']) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
  assert.match(css, /\.composer-dock\{flex:none/);
  assert.match(css, /\.app-shell\{width:100%;max-width:none;height:100dvh/);
});

test('voice mode selectors are only in the voice settings popover', () => {
  const voice = html.slice(html.indexOf('id="voicePanel"'), html.indexOf('id="filesPanel"'));
  const chat = html.slice(html.indexOf('id="chatPanel"'), html.indexOf('id="voicePanel"'));
  assert.match(voice, /id="voiceSettingsPopover"[\s\S]*id="ui10Button"[\s\S]*id="ui20Button"/);
  assert.doesNotMatch(chat, /UI 1\.0|UI 2\.0|ui10Button|ui20Button/);
  assert.doesNotMatch(html.slice(0, html.indexOf('<main')), /UI 1\.0|UI 2\.0/);
});

test('voice screen exposes only mute and stop as session controls and uses the DA reference artwork', () => {
  const voice = html.slice(html.indexOf('id="voicePanel"'), html.indexOf('id="filesPanel"'));
  assert.match(voice, /id="voiceMuteButton"/);
  assert.match(voice, /id="voiceSessionButton"/);
  assert.match(voice, /da-orbital-logo\.png/);
  assert.equal((voice.match(/class="voice-control-button/g) || []).length, 2);
  assert.match(css, /\.ui20-stage \.voice-da-core/);
  assert.match(css, /\.ui10-stage \.ring-a/);
});

test('writing animation is not globally disabled and text streaming creates the DA indicator', () => {
  assert.match(js, /generation-indicator/);
  assert.match(js, /setGenerationState\(answer, 'writing'\)/);
  assert.match(css, /\.message\[data-generation-state="writing"\] \.generation-indicator\{animation:/);
  assert.doesNotMatch(css, /(?:^|})\.generation-indicator,\.generation-orbit,\.voice-stage\[data-state="writing"\] \.voice-da-core\{animation:none!important\}/);
});

test('Build 07 provides separate primary mobile and secondary desktop workspace structures', () => {
  assert.match(html, /id="workspaceLayout"/);
  assert.match(html, /class="desktop-sidebar"/);
  assert.match(html, /id="desktopHistoryList"/);
  assert.match(html, /id="layoutPreference"/);
  assert.match(js, /function applyWorkspaceLayout\(\)/);
  assert.match(js, /width < 768 \? 'mobile' : width < 1100 \? 'tablet' : 'desktop'/);
  assert.match(js, /davidai\.workspaceLayout/);
  assert.match(css, /body\[data-layout="mobile"\]/);
  assert.match(css, /body\[data-layout="desktop"\]/);
  assert.match(css, /body\[data-layout="tablet"\]/);
});

test('composer keeps the four requested controls in one row and send replaces voice action while typing', () => {
  const chat = html.slice(html.indexOf('id="chatPanel"'), html.indexOf('id="voicePanel"'));
  assert.match(chat, /id="attachButton"[\s\S]*id="promptInput"[\s\S]*id="dictationButton"[\s\S]*id="openVoicePanel"[\s\S]*id="sendButton"/);
  assert.match(chat, /placeholder="Reply to DAVID AI"/);
  assert.match(css, /flex-direction:row!important;flex-wrap:nowrap!important/);
  assert.match(css, /\.composer\.has-text #openVoicePanel\{display:none\}/);
  assert.match(css, /\.composer\.has-text #sendButton\{display:grid;order:3\}/);
  assert.match(js, /\$\('composer'\)\.classList\.toggle\('has-text',hasText\)/);
});

test('desktop history is rendered from the same shared conversation collection', () => {
  assert.match(js, /renderInto\(\$\('historyList'\)\)/);
  assert.match(js, /renderInto\(\$\('desktopHistoryList'\)\)/);
  assert.match(js, /desktopNewChatButton/);
});

test('service worker cache is versioned for the responsive redesign', () => {
  const sw = readFileSync(resolve(root, 'web/sw.js'), 'utf8');
  assert.match(sw, /david-ai-studio-dev-shell-v15-3/);
  assert.match(html, /styles\.css\?v=15.3/);
  assert.match(html, /app\.js\?v=15.3/);
});


test('reader-controlled streaming pauses auto-scroll without interrupting SSE generation', () => {
  assert.match(js, /followLatest:\s*true/);
  assert.match(js, /function isNearLatest\(/);
  assert.match(js, /function followLatestIfEnabled\(/);
  assert.match(js, /answer\.textContent \+= chunk;\s*followLatestIfEnabled\(\);/);
  assert.match(js, /chatMessages'\)\.addEventListener\('scroll'/);
  assert.match(js, /state\.followLatest = isNearLatest\(\)/);
  assert.match(js, /state\.followLatest = true;\s*addMessage\(message, 'user'\)/);
  assert.match(js, /signal: controller\.signal/);
});
