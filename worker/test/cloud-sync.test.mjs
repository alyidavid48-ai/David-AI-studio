import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import vm from 'node:vm';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const cloudSrc = fs.readFileSync(root + 'web/cloud.js', 'utf8');
const html = fs.readFileSync(root + 'web/index.html', 'utf8');
const appSrc = fs.readFileSync(root + 'web/app.js', 'utf8');

// Minimal mock of Supabase auth + PostgREST (token -> user).
function mockSupabase() {
  const convs = [], msgs = [];
  const server = http.createServer((req, res) => {
    let body = ''; req.on('data', c => body += c); req.on('end', () => {
      const u = new URL(req.url, 'http://x'); const json = (c, d) => { res.writeHead(c, { 'content-type': 'application/json' }); res.end(d === undefined ? '' : JSON.stringify(d)); };
      const tok = (req.headers.authorization || '').replace('Bearer ', '');
      const user = tok === 'tok-alice' ? 'alice' : null;
      const data = body ? JSON.parse(body) : null;
      if (u.pathname === '/auth/v1/token') {
        if (data.password !== 'correct-horse') return json(400, { error_description: 'Invalid login credentials' });
        return json(200, { access_token: 'tok-alice', refresh_token: 'r1', expires_in: 3600, user: { id: 'alice', email: data.email } });
      }
      if (u.pathname.startsWith('/auth/v1/')) return json(200, {});
      if (!user) return json(401, { message: 'JWT missing' });
      if (u.pathname === '/rest/v1/conversations') {
        if (req.method === 'POST') { for (const r of data) { const i = convs.findIndex(c => c.id === r.id); if (i >= 0) convs[i] = { ...convs[i], ...r }; else convs.push(r); } return json(201); }
        if (req.method === 'GET') return json(200, convs.filter(c => c.owner_id === user).sort((a, b) => b.updated_at.localeCompare(a.updated_at)));
        const id = u.searchParams.get('id').replace('eq.', '');
        if (req.method === 'PATCH') { Object.assign(convs.find(c => c.id === id), data); return json(204); }
        if (req.method === 'DELETE') { convs.splice(convs.findIndex(c => c.id === id), 1); for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i].conversation_id === id) msgs.splice(i, 1); return json(204); }
      }
      if (u.pathname === '/rest/v1/messages') {
        if (req.method === 'POST') { msgs.push(...data); return json(201); }
        if (req.method === 'DELETE') { const id = u.searchParams.get('conversation_id').replace('eq.', ''); for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i].conversation_id === id) msgs.splice(i, 1); return json(204); }
        if (req.method === 'GET') { const ids = u.searchParams.get('conversation_id').replace('in.(', '').replace(')', '').split(','); return json(200, msgs.filter(m => ids.includes(m.conversation_id))); }
      }
      json(404, { message: 'nf' });
    });
  });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r({ server, convs, msgs, url: `http://127.0.0.1:${server.address().port}` })));
}

function loadCloud(url, key) {
  const store = new Map();
  const win = { DAVID_AI_CONFIG: { SUPABASE_URL: url, SUPABASE_ANON_KEY: key } };
  const ctx = vm.createContext({ window: win, location: { hash: '', origin: 'https://x', pathname: '/', search: '' }, history: { replaceState() {} },
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) },
    crypto: { randomUUID: () => crypto.randomUUID() }, fetch, URLSearchParams, Date, JSON, console });
  vm.runInContext(cloudSrc, ctx); return win.DavidCloud;
}

test('cloud client is disabled without https URL and key', () => {
  assert.equal(loadCloud('', '').enabled, false);
  assert.equal(loadCloud('http://insecure.example', 'k'.repeat(30)).enabled, false);
});

test('sign-in, push, pull, rename, delete round trip', async () => {
  const m = await mockSupabase();
  // enabled check requires https; point at the mock by relaxing only in this test harness.
  const patched = cloudSrc.replace('/^https:\\/\\//', '/^https?:\\/\\//');
  const store = new Map();
  const win = { DAVID_AI_CONFIG: { SUPABASE_URL: m.url, SUPABASE_ANON_KEY: 'k'.repeat(30) } };
  const ctx = vm.createContext({ window: win, location: { hash: '', origin: 'https://x', pathname: '/', search: '' }, history: { replaceState() {} },
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) },
    crypto: { randomUUID: () => crypto.randomUUID() }, fetch, URLSearchParams, Date, JSON, console });
  vm.runInContext(patched, ctx);
  const c = win.DavidCloud;
  assert.equal(c.enabled, true);
  await assert.rejects(c.signIn('a@b.co', 'wrong'), /Invalid login/);
  await c.signIn('a@b.co', 'correct-horse');
  assert.equal(c.signedIn, true);
  const id = c.newId(); assert.ok(c.isUuid(id));
  await c.push({ id, title: 'Hello', messages: [{ role: 'user', text: 'hi' }, { role: 'assistant', text: 'hey there' }] });
  assert.equal(m.convs.length, 1); assert.equal(m.msgs.length, 2);
  assert.equal(m.convs[0].owner_id, 'alice');
  await c.push({ id, title: 'Hello', messages: [{ role: 'user', text: 'hi' }, { role: 'assistant', text: 'hey there' }, { role: 'user', text: 'more' }] });
  assert.equal(m.msgs.length, 3, 'push replaces messages, no duplicates');
  const pulled = await c.pull();
  assert.equal(pulled.length, 1); assert.equal(JSON.stringify(pulled[0].messages.map(x => x.text)), JSON.stringify(['hi', 'hey there', 'more']));
  await c.rename(id, 'Renamed'); assert.equal(m.convs[0].title, 'Renamed');
  await c.push({ id: '12345', title: 'legacy', messages: [] }); assert.equal(m.convs.length, 1, 'non-uuid ids are never sent');
  await c.remove(id); assert.equal(m.convs.length, 0); assert.equal(m.msgs.length, 0);
  await c.signOut(); assert.equal(c.signedIn, false); assert.equal(store.has('davidai.session'), false);
  m.server.closeAllConnections?.(); m.server.close();
});

test('UI contains every account element app.js wires, and no service_role key', () => {
  for (const id of ['accountSignedOut','accountSignedIn','accountDisabled','accountEmailInput','accountPasswordInput','accountSignInButton','accountSignUpButton','accountGoogleButton','accountResetButton','accountSignOutButton','accountEmail','accountMessage','cloudStatus'])
    assert.match(html, new RegExp(`id="${id}"`), id);
  assert.match(html, /cloud\.js\?v=15.3/);
  assert.doesNotMatch(cloudSrc + appSrc + '', /service_role/i);
});
