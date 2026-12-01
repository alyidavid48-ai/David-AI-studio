/* DAVID AI STUDIO — personal memory store (local first, synced to the account when signed in). */
(() => {
  'use strict';
  const cloud = window.DavidCloud;
  const KEY = 'davidai.memory', PREF = 'davidai.memoryPrefs';
  let items = []; let prefs = { enabled: true, name: '' };
  const listeners = new Set();
  const newId = () => (cloud && cloud.newId ? cloud.newId() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
  const emit = () => listeners.forEach(fn => { try { fn(); } catch (_) {} });
  const saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(items)); localStorage.setItem(PREF, JSON.stringify(prefs)); } catch (_) {} };
  try { items = JSON.parse(localStorage.getItem(KEY) || '[]'); if (!Array.isArray(items)) items = []; } catch (_) { items = []; }
  try { prefs = { ...prefs, ...JSON.parse(localStorage.getItem(PREF) || '{}') }; } catch (_) {}
  const norm = t => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 300);

  const api = {
    onChange(fn) { listeners.add(fn); },
    list: () => items.slice(),
    get enabled() { return prefs.enabled !== false; },
    set enabled(v) { prefs.enabled = Boolean(v); saveLocal(); emit(); },
    get name() { return prefs.name || ''; },
    set name(v) { prefs.name = String(v || '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 60); saveLocal(); emit(); },
    texts: () => items.map(m => m.text),
    add(text) {
      const t = norm(text); if (t.length < 4) return null;
      if (items.some(m => m.text.toLowerCase() === t.toLowerCase())) return null;
      const item = { id: newId(), text: t, createdAt: Date.now() };
      items.push(item); items = items.slice(-200); saveLocal(); emit();
      if (cloud && cloud.signedIn) cloud.pushMemory(item).catch(() => {});
      return item;
    },
    remove(id) {
      items = items.filter(m => m.id !== id); saveLocal(); emit();
      if (cloud && cloud.signedIn) cloud.removeMemory(id).catch(() => {});
    },
    clear() { const old = items; items = []; saveLocal(); emit(); if (cloud && cloud.signedIn) old.forEach(m => cloud.removeMemory(m.id).catch(() => {})); },
    clearLocalOnly() { items = []; saveLocal(); emit(); },
    async syncFromCloud() {
      if (!cloud || !cloud.signedIn) return;
      const remote = await cloud.pullMemories();
      const have = new Set(remote.map(m => m.text.toLowerCase()));
      for (const m of items) { if (!have.has(m.text.toLowerCase())) { if (!(cloud.isUuid(m.id))) m.id = cloud.newId(); try { await cloud.pushMemory(m); remote.push(m); have.add(m.text.toLowerCase()); } catch (_) {} } }
      items = remote.slice(-200); saveLocal(); emit();
    },
    // Name sent to the assistant: explicit setting, else the signed-in account.
    displayName() {
      if (prefs.name) return prefs.name;
      const u = cloud && cloud.user; if (!u) return '';
      return (u.user_metadata && (u.user_metadata.full_name || u.user_metadata.name)) || (u.email ? u.email.split('@')[0] : '');
    }
  };
  window.DavidMemory = api;
})();
