/* DAVID AI STUDIO — account + cloud history client (Supabase REST, no SDK).
   Uses only the public anon key; Row Level Security (database/001 + 002) protects data.
   If SUPABASE_URL / SUPABASE_ANON_KEY are empty the app stays in local-only mode. */
(() => {
  'use strict';
  const cfg = window.DAVID_AI_CONFIG || {};
  const URL_ = String(cfg.SUPABASE_URL || '').replace(/\/+$/, '');
  const KEY = String(cfg.SUPABASE_ANON_KEY || '');
  const enabled = /^https:\/\//.test(URL_) && KEY.length > 20;
  const STORE = 'davidai.session';
  const listeners = new Set();
  let session = null;

  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const isUuid = v => UUID.test(String(v));
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() :
    'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));

  function emit() { listeners.forEach(fn => { try { fn(session); } catch (_) {} }); }
  function save(s) {
    session = s;
    try { s ? localStorage.setItem(STORE, JSON.stringify(s)) : localStorage.removeItem(STORE); } catch (_) {}
    emit();
  }
  function normalise(data) {
    if (!data || !data.access_token) return null;
    return {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: data.expires_at || Math.floor(Date.now() / 1000) + (data.expires_in || 3600),
      user: data.user || (session && session.user) || null
    };
  }

  async function auth(path, body, method = 'POST', token) {
    const res = await fetch(`${URL_}/auth/v1/${path}`, {
      method, headers: { apikey: KEY, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.msg || data.error_description || data.message || `Sign-in service error (${res.status})`);
    return data;
  }

  async function freshToken() {
    if (!session) throw new Error('Not signed in.');
    if (session.expires_at - 60 > Date.now() / 1000) return session.access_token;
    try {
      const data = await auth('token?grant_type=refresh_token', { refresh_token: session.refresh_token });
      save(normalise(data));
      return session.access_token;
    } catch (e) { save(null); throw new Error('Session expired. Please sign in again.'); }
  }

  async function rest(path, { method = 'GET', body, prefer } = {}) {
    const token = await freshToken();
    const res = await fetch(`${URL_}/rest/v1/${path}`, {
      method,
      headers: { apikey: KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(prefer ? { Prefer: prefer } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.message || `Cloud error (${res.status})`); }
    return res.status === 204 ? null : res.json().catch(() => null);
  }

  const api = {
    enabled, isUuid, newId,
    get user() { return session ? session.user : null; },
    async getAccessToken() { return freshToken(); },
    get signedIn() { return Boolean(session); },
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },

    async signUp(email, password) {
      const data = await auth('signup', { email, password });
      const s = normalise(data);
      if (s) { save(s); return { signedIn: true }; }
      return { signedIn: false, confirm: true }; // email confirmation required
    },
    async signIn(email, password) {
      save(normalise(await auth('token?grant_type=password', { email, password })));
    },
    signInWithGoogle() {
      const redirect = encodeURIComponent(location.origin + location.pathname);
      location.href = `${URL_}/auth/v1/authorize?provider=google&redirect_to=${redirect}`;
    },
    async resetPassword(email) { await auth('recover', { email }); },
    async signOut() {
      try { if (session) await auth('logout', null, 'POST', session.access_token); } catch (_) {}
      save(null);
    },

    /* ---- history ---- */
    async pull() {
      const convs = await rest('conversations?select=id,title,updated_at&archived_at=is.null&order=updated_at.desc&limit=60');
      if (!convs.length) return [];
      const ids = convs.map(c => c.id).join(',');
      const msgs = await rest(`messages?select=conversation_id,role,content,created_at&conversation_id=in.(${ids})&order=created_at.asc&limit=5000`);
      const byConv = new Map();
      (msgs || []).forEach(m => { if (!byConv.has(m.conversation_id)) byConv.set(m.conversation_id, []); byConv.get(m.conversation_id).push({ role: m.role, text: m.content }); });
      return convs.map(c => ({ id: c.id, title: c.title, updatedAt: Date.parse(c.updated_at) || Date.now(), messages: byConv.get(c.id) || [] }));
    },
    async push(thread) {
      if (!session || !isUuid(thread.id)) return;
      const owner = session.user && session.user.id;
      await rest('conversations?on_conflict=id', { method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal',
        body: [{ id: thread.id, owner_id: owner, title: String(thread.title || 'New conversation').slice(0, 200), updated_at: new Date().toISOString() }] });
      await rest(`messages?conversation_id=eq.${thread.id}`, { method: 'DELETE', prefer: 'return=minimal' });
      const base = Date.now();
      const rows = (thread.messages || []).filter(m => m.text && m.text.trim()).map((m, i) => ({
        conversation_id: thread.id, owner_id: owner, role: m.role === 'user' ? 'user' : 'assistant',
        content: m.text.slice(0, 100000), created_at: new Date(base + i).toISOString()
      }));
      if (rows.length) await rest('messages', { method: 'POST', prefer: 'return=minimal', body: rows });
    },
    async pullMemories() {
      const rows = await rest('memory_items?select=id,content,created_at&scope=eq.preference&order=created_at.asc&limit=200');
      return (rows || []).map(r => ({ id: r.id, text: String((r.content && r.content.text) || ''), createdAt: Date.parse(r.created_at) || Date.now() })).filter(m => m.text);
    },
    async pushMemory(item) {
      if (!session || !isUuid(item.id)) return;
      await rest('memory_items?on_conflict=id', { method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal',
        body: [{ id: item.id, owner_id: session.user && session.user.id, scope: 'preference', content: { text: String(item.text).slice(0, 300) } }] });
    },
    async removeMemory(id) {
      if (!session || !isUuid(id)) return;
      await rest(`memory_items?id=eq.${id}`, { method: 'DELETE', prefer: 'return=minimal' });
    },
    async rename(id, title) {
      if (!session || !isUuid(id)) return;
      await rest(`conversations?id=eq.${id}`, { method: 'PATCH', prefer: 'return=minimal', body: { title: String(title).slice(0, 200), updated_at: new Date().toISOString() } });
    },
    async remove(id) {
      if (!session || !isUuid(id)) return;
      await rest(`conversations?id=eq.${id}`, { method: 'DELETE', prefer: 'return=minimal' });
    }
  };

  // Restore stored session, or pick up tokens returned by Google sign-in in the URL hash.
  try {
    const hash = new URLSearchParams(location.hash.replace(/^#/, ''));
    if (enabled && hash.get('access_token')) {
      session = normalise({ access_token: hash.get('access_token'), refresh_token: hash.get('refresh_token'), expires_in: Number(hash.get('expires_in')) || 3600 });
      history.replaceState(null, '', location.pathname + location.search);
      auth('user', null, 'GET', session.access_token).then(u => { session.user = u; save(session); }).catch(() => save(null));
    } else {
      const raw = localStorage.getItem(STORE);
      if (enabled && raw) session = JSON.parse(raw);
    }
  } catch (_) { session = null; }

  window.DavidCloud = Object.freeze(api);
})();
