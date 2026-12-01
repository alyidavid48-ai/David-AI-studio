/* Wake-word phrase detection (text level). Works on recognizer transcripts, so it only runs while the app is open. */
(() => {
  'use strict';
  const GREETING = '(?:hey|hi|hello|ok|okay|yo)';
  const ACK = { hmm: 'Hmm?', yes: 'Yes?', boss: 'Yes, boss', listening: "I'm listening" };

  // Returns { word, rest } when the utterance STARTS with an enabled wake word (optionally after hey/ok),
  // so a name merely mentioned mid-sentence ("tell Ali I'm late") or "Davidson" does not trigger.
  function detect(text, words) {
    const enabled = (Array.isArray(words) ? words : []).map(w => String(w).toLowerCase()).filter(w => /^[a-z]{2,20}$/.test(w));
    if (!enabled.length) return null;
    const clean = String(text || '').trim().replace(/^[\s,.!?'"-]+/, '');
    const re = new RegExp(`^(?:${GREETING}[\\s,]+)?(${enabled.join('|')})(?![a-z])[\\s,.:!?-]*(.*)$`, 'is');
    const m = clean.match(re);
    if (!m) return null;
    return { word: m[1].toLowerCase(), rest: m[2].trim() };
  }

  function acknowledgement(kind, custom) {
    if (kind === 'custom') return String(custom || '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 60) || ACK.yes;
    return ACK[kind] || ACK.yes;
  }

  window.DavidWake = Object.freeze({ detect, acknowledgement, ACK });
})();
