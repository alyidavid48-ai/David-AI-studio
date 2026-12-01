/* Speech-recognition adapter: browser SpeechRecognition, or the native Android plugin inside the Capacitor app
   (@capacitor-community/speech-recognition). Returns an object shaped like the browser API so app.js needs one code path.
   NOTE: the native path is written to the plugin's documented API but has NOT been run on a device. */
(() => {
  'use strict';
  const BrowserSR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const cap = window.Capacitor;
  const native = () => (cap && cap.isNativePlatform && cap.isNativePlatform() && cap.Plugins && cap.Plugins.SpeechRecognition) || null;

  function createNative(plugin) {
    const rec = { lang: 'en-US', continuous: true, interimResults: true, maxAlternatives: 1,
      onstart: null, onresult: null, onerror: null, onend: null };
    let last = ''; let handles = []; let active = false;
    const fire = (name, arg) => { try { if (typeof rec[name] === 'function') rec[name](arg); } catch (_) {} };
    const emit = (text, isFinal) => fire('onresult', { resultIndex: 0, results: [Object.assign([{ transcript: text }], { isFinal })] });
    const cleanup = async () => { for (const h of handles) { try { await h.remove(); } catch (_) {} } handles = []; };
    rec.start = async () => {
      try {
        const perm = await plugin.requestPermissions();
        if (perm && perm.speechRecognition && perm.speechRecognition !== 'granted') { fire('onerror', { error: 'not-allowed' }); fire('onend'); return; }
        const avail = await plugin.available();
        if (avail && avail.available === false) { fire('onerror', { error: 'service-not-allowed' }); fire('onend'); return; }
        active = true; last = '';
        handles.push(await plugin.addListener('partialResults', d => {
          const t = d && d.matches && d.matches[0]; if (t) { last = t; emit(t, false); }
        }));
        handles.push(await plugin.addListener('listeningState', async d => {
          if (d && d.status === 'stopped' && active) {
            active = false;
            if (last) emit(last, true);
            await cleanup(); fire('onend');
          }
        }));
        fire('onstart');
        await plugin.start({ language: rec.lang, partialResults: true, popup: false });
      } catch (e) { active = false; await cleanup(); fire('onerror', { error: 'audio-capture' }); fire('onend'); }
    };
    rec.stop = async () => { try { await plugin.stop(); } catch (_) {} };
    return rec;
  }

  window.DavidSpeech = Object.freeze({
    supported: () => Boolean(native() || BrowserSR),
    isNative: () => Boolean(native()),
    create() { const n = native(); if (n) return createNative(n); return BrowserSR ? new BrowserSR() : null; }
  });
})();
