(() => {
  'use strict';
  const config = window.DAVID_AI_CONFIG || {};
  const API_BASE = String(config.API_BASE_URL || 'http://127.0.0.1:8787').replace(/\/$/, '');
  const $ = id => document.getElementById(id);
  const speechApi = window.DavidSpeech||{supported:()=>false,create:()=>null};
  const wakeApi = window.DavidWake || { detect:()=>null, acknowledgement:()=>'Yes?' };
  const memory = window.DavidMemory || { enabled:false, texts:()=>[], list:()=>[], add:()=>null, remove(){}, clear(){}, displayName:()=>'', onChange(){}, syncFromCloud:async()=>{} };
  const cloud = window.DavidCloud || { enabled:false, signedIn:false, isUuid:()=>false, newId:()=>`${Date.now()}`, onChange:()=>{} };
  const state = {
    ui: '1.0',
    voiceSession: false,
    muted: false,
    recognition: null,
    recognitionRestartTimer: null,
    queuedVoiceMessage: '',
    controller: null,
    selectedFile: null,
    previewUrl: null,
    voices: [],
    threads: [],
    currentThreadId: null,
    followLatest: true,
    idleTimer: null
  };

  function toast(message) {
    let node = $('toast');
    if (!node) {
      node = document.createElement('div');
      node.id = 'toast';
      node.setAttribute('role', 'status');
      node.style.cssText = 'position:fixed;z-index:100;bottom:18px;left:50%;transform:translateX(-50%);max-width:90vw;padding:11px 15px;background:#18243a;border:1px solid #53688e;border-radius:12px;color:white;font-size:12px;box-shadow:0 8px 30px #0008';
      document.body.append(node);
    }
    node.textContent = message;
    node.hidden = false;
    clearTimeout(node._timer);
    node._timer = setTimeout(() => { node.hidden = true; }, 4000);
  }

  function setConnection(text, ok = true) {
    $('connectionStatus').textContent = text;
    $('connectionStatus').style.color = ok ? 'var(--cyan)' : 'var(--danger)';
    const onlineText = $('studioOnlineText');
    const online = $('studioOnline');
    if (onlineText) onlineText.textContent = ok ? 'Studio Online' : 'Studio ready · API offline';
    if (online) online.dataset.online = String(Boolean(ok));
  }

  function applyWorkspaceLayout() {
    const preference = (() => { try { return localStorage.getItem('davidai.workspaceLayout') || 'auto'; } catch (_) { return 'auto'; } })();
    const width = window.innerWidth || document.documentElement.clientWidth;
    const detected = width < 768 ? 'mobile' : width < 1100 ? 'tablet' : 'desktop';
    const layout = preference === 'primary' ? 'mobile' : preference === 'secondary' ? 'desktop' : detected;
    document.body.dataset.layout = layout;
    document.body.dataset.layoutPreference = preference;
    const select = $('layoutPreference');
    if (select && select.value !== preference) select.value = preference;
    const hint = $('studioOnlineText');
    if (hint && !hint.textContent) hint.textContent = 'Studio ready';
  }

  function setCore(stateName, hint) {
    const labels = { ready: 'READY', listening: 'LISTENING', thinking: 'THINKING', writing: 'WRITING', speaking: 'SPEAKING', muted: 'MICROPHONE MUTED', interrupted: 'LISTENING' };
    $('coreState').textContent = labels[stateName.toLowerCase()] || stateName.toUpperCase();
    $('coreHint').textContent = '';
    $('voiceState').textContent = hint;
    const badge = $('voiceStateBadge');
    if (badge) badge.textContent = state.voiceSession ? stateName.toUpperCase() : 'VOICE OFF';
    const stage = $('voiceStage');
    if (stage) stage.dataset.state = stateName.toLowerCase();
  }

  function setMode(mode) {
    state.ui = mode;
    $('voiceStage').classList.toggle('ui20-stage', mode === '2.0');
    $('voiceStage').classList.toggle('ui10-stage', mode === '1.0');
    $('ui10Button').classList.toggle('active', mode === '1.0');
    $('ui20Button').classList.toggle('active', mode === '2.0');
    $('ui10Button').setAttribute('aria-pressed', String(mode === '1.0'));
    $('ui20Button').setAttribute('aria-pressed', String(mode === '2.0'));
    try { localStorage.setItem('davidai.voiceInterface', mode); } catch (_) {}
  }

  function showPanel(id) {
    document.querySelectorAll('.panel-view').forEach(el => { el.hidden = el.id !== id; });
    const topbar = document.querySelector('.chat-topbar'); if (topbar) topbar.hidden = id === 'voicePanel';
    document.querySelectorAll('.side-link').forEach(el => el.classList.toggle('active', el.dataset.panel === id));
    const desktopChat = $('desktopChatButton');
    if (desktopChat) desktopChat.classList.toggle('active', id === 'chatPanel');
    const desktopFiles = $('desktopFilesButton');
    if (desktopFiles) desktopFiles.classList.toggle('active', id === 'filesPanel');
    const desktopSettings = $('desktopSettingsButton');
    if (desktopSettings) desktopSettings.classList.toggle('active', id === 'settingsPanel');
  }

  function isNearLatest(container = $('chatMessages')) {
    if (!container) return true;
    return container.scrollHeight - container.scrollTop - container.clientHeight <= 72;
  }

  function followLatestIfEnabled() {
    const container = $('chatMessages');
    if (container && state.followLatest) container.scrollTop = container.scrollHeight;
  }

  function addMessage(text, role = 'assistant', waiting = false) {
    const article = document.createElement('article');
    article.className = `message ${role === 'user' ? 'user-message' : 'assistant-message'}${waiting ? ' waiting' : ''}`;
    const label = document.createElement('span');
    label.className = 'message-label';
    label.textContent = role === 'user' ? 'YOU' : 'DAVID AI';
    const heading = document.createElement('div');
    heading.className = 'message-heading';
    if (role !== 'user') {
      const avatar = document.createElement('img');
      avatar.src = './icon-192.png';
      avatar.alt = '';
      avatar.className = 'message-avatar';
      heading.append(avatar);
    }
    heading.append(label);
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    if (waiting && role !== 'user') {
      const activity = document.createElement('span');
      activity.className = 'generation-indicator';
      activity.setAttribute('aria-hidden', 'true');
      activity.innerHTML = '<span class="generation-orbit generation-orbit-a"></span><span class="generation-orbit generation-orbit-b"></span><img src="./da-orbital-logo.png" alt="">';
      article.dataset.generationState = 'thinking';
      article.append(activity);
    }
    article.append(heading, paragraph);
    if (role !== 'user' && !waiting) addMessageActions(article, paragraph);
    const empty = $('chatEmpty'); if (empty) empty.remove();
    $('chatMessages').append(article);
    $('chatMessages').scrollTop = $('chatMessages').scrollHeight;
    if (!waiting) persistCurrentThread();
    return paragraph;
  }

  function addMessageActions(article, paragraph) {
    if (!article || article.querySelector('.message-actions')) return;
    const actions = document.createElement('div');
    actions.className = 'message-actions';
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'message-action';
    copy.setAttribute('aria-label', 'Copy response');
    copy.textContent = 'Copy';
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(paragraph.textContent || '');
        copy.textContent = 'Copied';
        setTimeout(() => { copy.textContent = 'Copy'; }, 1400);
      } catch (_) { toast('Copy is unavailable in this browser context.'); }
    });
    actions.append(copy);
    article.append(actions);
  }

  const pushTimers = new Map();
  function setSyncStatus(text) { const el = $('cloudStatus'); if (el) el.textContent = text; }
  function cloudPush(thread) {
    if (!cloud.signedIn) return;
    clearTimeout(pushTimers.get(thread.id));
    pushTimers.set(thread.id, setTimeout(() => {
      cloud.push(thread).then(() => setSyncStatus('Synced just now'))
        .catch(e => { setSyncStatus('Sync failed — will retry on next change'); console.warn('cloud push', e.message); });
    }, 600));
  }
  function saveLocalThreads() { try { localStorage.setItem('davidai.localThreads', JSON.stringify(state.threads)); } catch (_) {} }
  async function syncFromCloud() {
    if (!cloud.signedIn) return;
    setSyncStatus('Syncing…');
    try {
      const remote = await cloud.pull();
      const remoteIds = new Set(remote.map(t => t.id));
      // Local threads not in the cloud yet are uploaded (old numeric ids get a real id first).
      const localOnly = state.threads.filter(t => !remoteIds.has(t.id)).map(t => {
        if (!cloud.isUuid(t.id)) { const old = t.id; t.id = cloud.newId(); if (state.currentThreadId === old) state.currentThreadId = t.id; }
        return t;
      });
      for (const t of localOnly) { if (t.messages && t.messages.length) await cloud.push(t); }
      const merged = new Map();
      [...localOnly, ...remote].forEach(t => { const cur = merged.get(t.id); if (!cur || (t.updatedAt || 0) >= (cur.updatedAt || 0)) merged.set(t.id, t); });
      state.threads = [...merged.values()].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).slice(0, 60);
      saveLocalThreads();
      const cur = state.threads.find(t => t.id === state.currentThreadId);
      if (cur && !state.controller) restoreThread(cur); else renderHistory();
      setSyncStatus('Synced just now');
    } catch (e) { setSyncStatus('Sync failed: ' + e.message); }
  }
  function renderAccount() {
    const out = $('accountSignedOut'), inn = $('accountSignedIn');
    if (!out || !inn) return;
    if (!cloud.enabled) { out.hidden = true; inn.hidden = true; $('accountDisabled').hidden = false; return; }
    $('accountDisabled').hidden = true;
    out.hidden = cloud.signedIn; inn.hidden = !cloud.signedIn;
    if (cloud.signedIn) $('accountEmail').textContent = (cloud.user && cloud.user.email) || 'Signed in';
    const note = document.querySelector('.local-history-note');
    if (note) note.textContent = cloud.signedIn ? 'Signed in — conversations sync to your account.' : (cloud.enabled ? 'Sign in under Settings to sync conversations across devices.' : 'History is stored on this device only.');
  }
  function wireAccount() {
    renderAccount();
    cloud.onChange(() => { renderAccount(); if (cloud.signedIn) syncFromCloud(); });
    if (!cloud.enabled) return;
    const creds = () => ({ email: $('accountEmailInput').value.trim(), password: $('accountPasswordInput').value });
    const msg = t => { $('accountMessage').textContent = t; };
    $('accountSignInButton').addEventListener('click', async () => {
      const { email, password } = creds(); if (!email || !password) return msg('Enter email and password.');
      msg('Signing in…'); try { await cloud.signIn(email, password); $('accountPasswordInput').value = ''; msg(''); } catch (e) { msg(e.message); }
    });
    $('accountSignUpButton').addEventListener('click', async () => {
      const { email, password } = creds(); if (!email || password.length < 8) return msg('Use a valid email and a password of at least 8 characters.');
      msg('Creating account…'); try { const r = await cloud.signUp(email, password); $('accountPasswordInput').value = ''; msg(r.confirm ? 'Check your email to confirm your account, then sign in.' : ''); } catch (e) { msg(e.message); }
    });
    $('accountGoogleButton').addEventListener('click', () => cloud.signInWithGoogle());
    $('accountResetButton').addEventListener('click', async () => {
      const { email } = creds(); if (!email) return msg('Enter your email first.');
      try { await cloud.resetPassword(email); msg('If that account exists, a reset email was sent.'); } catch (e) { msg(e.message); }
    });
    $('accountSignOutButton').addEventListener('click', async () => {
      await cloud.signOut(); state.threads = []; saveLocalThreads(); if (window.DavidMemory) window.DavidMemory.clearLocalOnly(); setSyncStatus(''); createNewThread(false); renderHistory(); toast('Signed out. Local history on this device was cleared.');
    });
    if (cloud.signedIn) syncFromCloud();
  }

  function loadThreads() {
    try { state.threads = JSON.parse(localStorage.getItem('davidai.localThreads') || '[]'); } catch (_) { state.threads = []; }
    if (!Array.isArray(state.threads)) state.threads = [];
    renderHistory();
    if (state.threads.length) {
      const latest = state.threads[0]; state.currentThreadId = latest.id; restoreThread(latest);
    } else createNewThread(false);
  }

  function persistCurrentThread() {
    if (!state.currentThreadId) state.currentThreadId = cloud.newId();
    const messages = [...$('chatMessages').querySelectorAll('.message')].map(node => ({role:node.classList.contains('user-message')?'user':'assistant',text:node.querySelector('p')?.textContent || ''})).filter(m=>m.text.trim());
    if (!messages.length) return;
    const existing = state.threads.find(t=>t.id===state.currentThreadId);
    const title = (messages.find(m=>m.role==='user')?.text || 'New conversation').slice(0,52);
    const thread = {id:state.currentThreadId,title,messages,updatedAt:Date.now()};
    state.threads = [thread,...state.threads.filter(t=>t.id!==thread.id)].slice(0,60);
    try { localStorage.setItem('davidai.localThreads',JSON.stringify(state.threads)); } catch (_) { toast('Device history storage is full.'); }
    renderHistory();
    cloudPush(thread);
  }

  function renderHistory() {
    const renderInto = list => {
      if (!list) return;
      list.replaceChildren();
      if (!state.threads.length) {
        const p = document.createElement('p'); p.className = 'history-empty'; p.textContent = 'Your conversations will appear here.'; list.append(p); return;
      }
      state.threads.forEach(thread => {
        const b = document.createElement('button'); b.type = 'button';
        b.className = 'history-item' + (thread.id === state.currentThreadId ? ' active' : '');
        b.textContent = thread.title || 'New conversation';
        b.addEventListener('click', () => { state.currentThreadId = thread.id; showPanel('chatPanel'); restoreThread(thread); closeDrawer(); });
        list.append(b);
      });
    };
    renderInto($('historyList'));
    renderInto($('desktopHistoryList'));
  }

  function restoreThread(thread) {
    $('chatMessages').replaceChildren();
    (thread.messages||[]).forEach(m=>addMessage(m.text,m.role,false));
    if(!(thread.messages||[]).length){const empty=document.createElement('div');empty.className='chat-empty';empty.id='chatEmpty';empty.innerHTML='<img src="./icon-192.png" alt=""><h1>What can I help with?</h1><p>Ask, create, plan or explore with DAVID AI.</p>';$('chatMessages').append(empty);}
    renderHistory();
  }

  function createNewThread(open=true) {
    state.currentThreadId=cloud.newId();
    $('chatMessages').replaceChildren();
    const empty=document.createElement('div');empty.className='chat-empty';empty.id='chatEmpty';empty.innerHTML='<img src="./icon-192.png" alt=""><h1>What can I help with?</h1><p>Ask, create, plan or explore with DAVID AI.</p>';$('chatMessages').append(empty);
    $('promptInput').value='';$('promptInput').style.height='42px';$('sendButton').classList.remove('visible');$('composer').classList.remove('has-text');clearSelectedFile();showPanel('chatPanel');renderHistory();if(open)closeDrawer();
  }

  function openDrawer(){ $('drawerBackdrop').hidden=false; $('historyDrawer').classList.add('open'); $('historyDrawer').setAttribute('aria-hidden','false'); }
  function closeDrawer(){ $('historyDrawer').classList.remove('open'); $('historyDrawer').setAttribute('aria-hidden','true'); $('drawerBackdrop').hidden=true; }

  async function readSse(response, onText) {
    if (!response.body) throw new Error('The server did not return a readable stream.');
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let completed = false;
    let received = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || '';
      for (const line of lines) {
        if (!line.startsWith('data:')) continue;
        const raw = line.slice(5).trim();
        if (!raw) continue;
        let payload;
        try { payload = JSON.parse(raw); } catch (_) { continue; }
        if (typeof payload.text === 'string') {
          received += payload.text;
          onText(payload.text);
        }
        if (payload.error) throw new Error(payload.error + (payload.interrupted ? ' (response interrupted)' : ''));
        if (payload.done === true) completed = true;
      }
    }
    if (buffer.startsWith('data:')) {
      const raw = buffer.slice(5).trim();
      try {
        const payload = JSON.parse(raw);
        if (typeof payload.text === 'string') { received += payload.text; onText(payload.text); }
        if (payload.error) throw new Error(payload.error);
        if (payload.done === true) completed = true;
      } catch (error) { if (error instanceof Error && error.message !== 'Unexpected end of JSON input') throw error; }
    }
    if (!completed) throw new Error(received ? 'The stream ended before its completion event.' : 'The server returned an empty stream.');
    return received;
  }

  async function postJson(path, payload, signal) {
    const response = await fetch(`${API_BASE}${path}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload), signal
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || data.message || `Service error (${response.status})`);
    return data;
  }

  function setGenerationState(answer, stateName) {
    const article = answer && answer.parentElement;
    if (!article) return;
    article.dataset.generationState = stateName;
    article.classList.toggle('is-generating', stateName === 'writing' || stateName === 'thinking');
  }

  function collectHistory() {
    return [...$('chatMessages').querySelectorAll('.message')].map(node => ({
      role: node.classList.contains('user-message') ? 'user' : 'assistant',
      content: node.querySelector('p')?.textContent || ''
    })).filter(m => m.content.trim() && m.content !== 'thinking...' && !/^(Request failed:|Response stopped\.)/.test(m.content)).slice(-40);
  }
  function memoryContext() {
    return { profile: { name: memory.displayName() }, memories: memory.enabled ? memory.texts() : [] };
  }
  async function learnFromExchange(userMessage, assistantReply) {
    if (!memory.enabled || !userMessage) return;
    try {
      const response = await fetch(`${API_BASE}/api/memory/extract`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userMessage, assistantReply: (assistantReply || '').slice(0, 2000), existing: memory.texts() }) });
      if (!response.ok) return;
      const data = await response.json();
      const added = (data.facts || []).map(f => memory.add(f)).filter(Boolean);
      if (added.length) toast(`Saved to memory: ${added[0].text.slice(0, 60)}${added.length > 1 ? ` (+${added.length - 1})` : ''}`);
    } catch (_) { /* memory is best-effort and never blocks chat */ }
  }
  function renderMemory() {
    const list = $('memoryList'); if (!list) return;
    list.replaceChildren();
    const items = memory.list();
    if (!items.length) { const p = document.createElement('p'); p.className = 'history-empty'; p.textContent = 'Nothing saved yet.'; list.append(p); return; }
    items.forEach(item => {
      const row = document.createElement('div'); row.className = 'memory-item';
      const span = document.createElement('span'); span.textContent = item.text;
      const del = document.createElement('button'); del.type = 'button'; del.className = 'small-button'; del.textContent = '×'; del.setAttribute('aria-label', 'Delete this memory');
      del.addEventListener('click', () => memory.remove(item.id));
      row.append(span, del); list.append(row);
    });
  }
  function wireMemory() {
    memory.onChange(renderMemory); renderMemory();
    if (!$('memoryCard')) return;
    $('profileName').value = (window.DavidMemory && window.DavidMemory.name) || '';
    $('memoryEnabled').checked = memory.enabled;
    $('profileName').addEventListener('change', () => { window.DavidMemory.name = $('profileName').value; });
    $('memoryEnabled').addEventListener('change', () => { window.DavidMemory.enabled = $('memoryEnabled').checked; });
    $('memoryAddButton').addEventListener('click', () => { const v = $('memoryAddInput').value; if (memory.add(v)) $('memoryAddInput').value = ''; else toast('Enter something new to remember (at least 4 characters).'); });
    $('memoryClearButton').addEventListener('click', () => { if (memory.list().length && confirm('Delete all saved memory?')) memory.clear(); });
    cloud.onChange(() => { if (cloud.signedIn) memory.syncFromCloud().catch(() => {}); });
    if (cloud.signedIn) memory.syncFromCloud().catch(() => {});
  }

  async function sendChat() {
    let message = $('promptInput').value.trim();
    if ((!message && !state.selectedFile) || state.controller) return;
    let documentPrompt = '';
    if (state.selectedFile && !state.selectedFile.type.startsWith('image/')) {
      const docs = window.DavidDocs;
      if (!docs || !docs.isReadable(state.selectedFile)) {
        toast(docs ? docs.unsupportedReason(state.selectedFile) : 'Document reading is unavailable.');
        return;
      }
      try {
        const extracted = await docs.extractText(state.selectedFile);
        documentPrompt = docs.buildPrompt(state.selectedFile.name, extracted, message);
        message = `${message || 'Summarize this document.'}\n\n📎 ${state.selectedFile.name}`;
      } catch (error) {
        toast(error.message);
        return;
      }
      clearSelectedFile();
    } else if (state.selectedFile) {
      $('promptInput').value = '';
      await analyseSelectedImage(message || 'Please describe this image.');
      return;
    }
    if (!documentPrompt && window.DavidReminders) {
      const local = window.DavidReminders.handle(message, new Date());
      if (local) {
        touchVoiceActivity();
        state.followLatest = true;
        addMessage(message, 'user');
        $('promptInput').value = '';
        $('promptInput').dispatchEvent(new Event('input'));
        const localAnswer = addMessage(local.reply, 'assistant');
        addMessageActions(localAnswer.parentElement, localAnswer);
        persistCurrentThread();
        followLatestIfEnabled();
        if (/^Reminder set/.test(local.reply) && 'Notification' in window && Notification.permission === 'default') { try { Notification.requestPermission(); } catch (_) {} }
        speak(local.reply);
        return;
      }
    }
    touchVoiceActivity();
    state.followLatest = true;
    addMessage(message, 'user');
    $('promptInput').value = '';
    const history = collectHistory();
    if (documentPrompt && history.length) history[history.length - 1] = { role: 'user', content: documentPrompt };
    const answer = addMessage('thinking...', 'assistant', true);
    const controller = new AbortController();
    state.controller = controller;
    $('sendButton').textContent = '■';
    $('sendButton').classList.add('visible','stopping');
    $('sendButton').disabled = false;
    setCore('thinking', 'DAVID AI is processing your request.');
    try {
      const response = await fetch(`${API_BASE}/api/chat`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'text/event-stream, application/json' },
        body: JSON.stringify({ message, messages: history, ...memoryContext() }), signal: controller.signal
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || `AI service error (${response.status})`);
      }
      setGenerationState(answer, 'writing');
      setCore('writing', 'DAVID AI is writing your response.');
      if ((response.headers.get('content-type') || '').includes('text/event-stream')) {
        answer.textContent = '';
        await readSse(response, chunk => {
          answer.textContent += chunk;
          followLatestIfEnabled();
        });
      } else {
        const data = await response.json();
        const reply = data.reply || data.response;
        if (typeof reply !== 'string' || !reply.trim()) throw new Error('The AI service returned an empty answer.');
        answer.textContent = reply;
        followLatestIfEnabled();
      }
      answer.parentElement.classList.remove('waiting');
      setGenerationState(answer, 'complete');
      addMessageActions(answer.parentElement, answer);
      persistCurrentThread();
      setConnection('LOCAL API CONNECTED', true);
      setCore(state.voiceSession ? 'listening' : 'ready', state.voiceSession ? 'Voice conversation is active. You can speak at any time.' : 'Response complete.');
      speak(answer.textContent);
      learnFromExchange(message, answer.textContent);
    } catch (error) {
      answer.parentElement.classList.remove('waiting');
      setGenerationState(answer, 'stopped');
      if (answer.textContent === 'thinking...') answer.textContent = '';
      const wasAborted = error.name === 'AbortError';
      answer.textContent += wasAborted ? 'Response stopped.' : `Request failed: ${error.message}`;
      persistCurrentThread();
      setConnection('API UNAVAILABLE', false);
      setCore(state.voiceSession ? 'listening' : 'ready', state.voiceSession ? 'Voice conversation is active.' : (wasAborted ? 'Response stopped.' : 'The request could not be completed.'));
      if (!state.queuedVoiceMessage) toast(wasAborted ? 'Response stopped.' : error.message);
    } finally {
      state.controller = null;
      $('sendButton').innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 5l7 7-7 7"/></svg>';
      $('sendButton').classList.remove('stopping');
      $('sendButton').classList.toggle('visible',Boolean($('promptInput').value.trim()));
      $('composer').classList.toggle('has-text',Boolean($('promptInput').value.trim()));
      const queuedVoiceMessage = state.queuedVoiceMessage;
      state.queuedVoiceMessage = '';
      setCore(state.voiceSession ? 'listening' : 'ready', state.voiceSession ? 'Voice conversation is active. You can speak at any time.' : 'Your assistant is ready when you are.');
      if (queuedVoiceMessage && state.voiceSession) {
        $('promptInput').value = queuedVoiceMessage;
        queueMicrotask(() => sendChat());
      }
    }
  }

  async function refreshImageQuota() {
    if (!cloud.enabled || !cloud.signedIn) {
      $('imageQuotaStatus').textContent = 'Sign in to use image generation. Your allowance is six successful images per Kigali day.';
      return;
    }
    try {
      const token = await cloud.getAccessToken();
      const response = await fetch(`${API_BASE}/api/images/quota`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Could not load image allowance.');
      $('imageQuotaStatus').textContent = `${data.remaining} of 6 images remaining today · resets at midnight Kigali time.`;
    } catch (error) {
      $('imageQuotaStatus').textContent = error.message;
    }
  }

  async function generateOneImage() {
    const prompt = $('imageGenerationPrompt').value.trim();
    if (!prompt) { toast('Describe the image you want to create.'); return; }
    if (!cloud.enabled || !cloud.signedIn || typeof cloud.getAccessToken !== 'function') {
      toast('Please sign in first to generate and save images.');
      showPanel('settingsPanel');
      return;
    }
    const button = $('generateImageButton');
    button.disabled = true;
    button.textContent = 'Generating...';
    $('generatedImageResult').hidden = true;
    $('imageQuotaStatus').textContent = 'Creating one image...';
    try {
      const token = await cloud.getAccessToken();
      const response = await fetch(`${API_BASE}/api/images/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ prompt, idempotency_key: crypto.randomUUID() })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || `Image generation failed (${response.status}).`);
      if (!data.imageUrl) throw new Error('The image was saved but no preview link was returned.');
      $('generatedImagePreview').src = data.imageUrl;
      $('generatedImageDownload').href = data.imageUrl;
      $('generatedImageResult').hidden = false;
      $('imageQuotaStatus').textContent = `${data.quota.remaining} of 6 images remaining today · resets at midnight Kigali time.`;
      toast('Your image is ready.');
    } catch (error) {
      $('imageQuotaStatus').textContent = error.message;
      toast(error.message);
      await refreshImageQuota();
    } finally {
      button.disabled = false;
      button.textContent = 'Generate one image';
    }
  }

  async function analyseSelectedImage(question) {
    const file = state.selectedFile;
    if (!file) return;
    addMessage(question, 'user');
    const answer = addMessage('thinking...', 'assistant', true);
    const controller = new AbortController();
    state.controller = controller;
    $('analyzeButton').disabled = true;
    setCore('thinking', 'DAVID AI is looking at the image.');
    try {
      const form = new FormData();
      form.append('image', file, file.name);
      form.append('question', question);
      const response = await fetch(`${API_BASE}/api/vision`, { method: 'POST', body: form, signal: controller.signal });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || `Vision service error (${response.status})`);
      const reply = data.reply || data.description;
      if (typeof reply !== 'string' || !reply.trim()) throw new Error('The vision service returned no explanation.');
      answer.textContent = reply;
      answer.parentElement.classList.remove('waiting');
      setGenerationState(answer, 'complete');
      addMessageActions(answer.parentElement, answer);
      persistCurrentThread();
      $('visionResult').textContent = reply;
      $('visionResult').hidden = false;
      setConnection('VISION API CONNECTED', true);
      speak(reply);
    } catch (error) {
      answer.parentElement.classList.remove('waiting');
      setGenerationState(answer, 'error');
      answer.textContent = `Image analysis failed: ${error.message}`;
      persistCurrentThread();
      setConnection('VISION UNAVAILABLE', false);
      toast(error.message);
    } finally {
      state.controller = null;
      $('analyzeButton').disabled = false;
      clearSelectedFile();
      setCore('ready', 'Your assistant is ready when you are.');
    }
  }

  function selectFile(file) {
    clearSelectedFile();
    if (!file) return;
    state.selectedFile = file;
    $('attachmentPreview').hidden = false;
    $('attachmentName').textContent = file.name;
    $('attachmentMeta').textContent = `${(file.size / 1024 / 1024).toFixed(2)} MB · ${file.type || 'unknown type'}`;
    if (file.type.startsWith('image/')) {
      state.previewUrl = URL.createObjectURL(file);
      $('imagePreview').src = state.previewUrl;
      $('imagePreview').hidden = false;
      $('analyzeButton').disabled = false;
    } else {
      $('imagePreview').hidden = true;
      const readable = window.DavidDocs && window.DavidDocs.isReadable(file);
      $('analyzeButton').disabled = !readable;
      if (!readable && window.DavidDocs) toast(window.DavidDocs.unsupportedReason(file));
    }
  }

  function clearSelectedFile() {
    if (state.previewUrl) URL.revokeObjectURL(state.previewUrl);
    state.previewUrl = null;
    state.selectedFile = null;
    $('fileInput').value = '';
    $('attachmentPreview').hidden = true;
    $('imagePreview').hidden = true;
    $('imagePreview').removeAttribute('src');
    $('analyzeButton').disabled = true;
  }

  function loadVoices() {
    if (!('speechSynthesis' in window)) return;
    state.voices = window.speechSynthesis.getVoices();
    const select = $('voiceChoice');
    const previous = select.value;
    select.innerHTML = '<option value="">System default</option>';
    state.voices.forEach((voice, index) => {
      const option = document.createElement('option');
      option.value = String(index);
      option.textContent = `${voice.name} (${voice.lang})`;
      select.append(option);
    });
    if (previous && state.voices[Number(previous)]) select.value = previous;
  }

  function speak(text) {
    if (!state.voiceSession || !('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = $('voiceLanguage').value;
    const selected = state.voices[Number($('voiceChoice').value)];
    if (selected) utterance.voice = selected;
    utterance.onstart = () => setCore('speaking', 'DAVID AI is speaking. Speak at any time to interrupt.');
    utterance.onend = () => {
      touchVoiceActivity();
      if (state.voiceSession) setCore('listening', 'Voice conversation is active. You can speak at any time.');
    };
    utterance.onerror = () => {
      if (state.voiceSession) setCore('listening', 'Voice conversation is active.');
    };
    window.speechSynthesis.speak(utterance);
  }

  function stopVoiceSession(message = 'Voice conversation ended.') {
    state.voiceSession = false;
    if (state.recognitionRestartTimer) clearTimeout(state.recognitionRestartTimer);
    state.recognitionRestartTimer = null;
    const recognition = state.recognition;
    state.recognition = null;
    if (recognition) {
      recognition.onend = null;
      try { recognition.stop(); } catch (_) {}
    }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    state.muted = false;
    clearTimeout(state.idleTimer); state.idleTimer = null;
    setTimeout(releaseWake, 900);
    $('voiceSessionButton').setAttribute('aria-pressed', 'false');
    $('voiceSessionButton').disabled = true;
    $('voiceMuteButton').setAttribute('aria-pressed', 'false');
    $('voiceMuteButton').disabled = true;
    $('voiceMuteButton').innerHTML = '<svg viewBox="0 0 24 24"><rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v4m-4 0h8"/></svg><span>Mute</span>';
    $('voiceStage').setAttribute('aria-label', 'Tap the DA intelligence core to start voice conversation');
    setCore('ready', message);
  }

  function startRecognition() {
    if (!state.voiceSession || state.muted || !speechApi.supported()) return;
    if (state.recognition) return;
    const recognition = speechApi.create();
    if (!recognition) return;
    state.recognition = recognition;
    recognition.lang = $('voiceLanguage').value;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => setCore('listening', 'Listening. DAVID AI will speak replies in this same session.');
    recognition.onresult = event => {
      let interim = '';
      let finalText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalText += transcript;
        else interim += transcript;
      }
      if (interim && 'speechSynthesis' in window && window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
        setCore('listening', 'You interrupted DAVID AI. Listening to you.');
      }
      if (interim || finalText.trim()) touchVoiceActivity();
      if (interim) $('promptInput').value = interim.trim();
      if (finalText.trim()) {
        const message = finalText.trim();
        $('promptInput').value = message;
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
        if (state.controller) {
          state.queuedVoiceMessage = message;
          state.controller.abort();
        } else {
          sendChat();
        }
      }
    };
    recognition.onerror = event => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        toast('Microphone permission was denied. Voice conversation has been turned off.');
        stopVoiceSession('Microphone permission is required to use voice conversation.');
      } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
        toast(`Voice conversation error: ${event.error}`);
      }
    };
    recognition.onend = () => {
      if (state.recognition === recognition) state.recognition = null;
      if (state.voiceSession && !state.muted && !state.recognitionRestartTimer) {
        state.recognitionRestartTimer = setTimeout(() => {
          state.recognitionRestartTimer = null;
          if (state.voiceSession && !state.recognition) startRecognition();
        }, 350);
      }
    };
    try { recognition.start(); }
    catch (_) {
      state.recognition = null;
      if (state.voiceSession) {
        toast('The browser could not start microphone listening. Voice conversation has been turned off.');
        stopVoiceSession('The browser could not start microphone listening.');
      }
    }
  }

  const nativeWake = () => { const c = window.Capacitor; return (c && c.isNativePlatform && c.isNativePlatform() && c.Plugins && c.Plugins.WakeWord) || null; };
  /* ---- conversation idle timeout: the wake word is needed once; the session then stays open until Stop or silence ---- */
  function idleMs() { const m = Number((wake.prefs && wake.prefs.idleMinutes) ?? 3); return m > 0 ? m * 60000 : 0; }
  function touchVoiceActivity() {
    clearTimeout(state.idleTimer); state.idleTimer = null;
    const ms = idleMs();
    if (!state.voiceSession || !ms) return;
    state.idleTimer = setTimeout(() => {
      if (!state.voiceSession) return;
      if (state.controller || ('speechSynthesis' in window && window.speechSynthesis.speaking)) { touchVoiceActivity(); return; }
      stopVoiceSession('Conversation ended after silence.');
      showPanel('chatPanel');
      toast('Conversation ended after silence. Say David or Ali to start again.');
    }, ms);
  }
  /* ---- wake words (David / Ali): recognizer-based, active only while the app is open ---- */
  const wake = { rec: null, want: false, timer: null, prefs: { enabled: false, david: true, ali: true, ack: 'yes', custom: '', idleMinutes: 3 } };
  try { Object.assign(wake.prefs, JSON.parse(localStorage.getItem('davidai.wake') || '{}')); } catch (_) {}
  function saveWakePrefs() { try { localStorage.setItem('davidai.wake', JSON.stringify(wake.prefs)); } catch (_) {} }
  function wakeWords() { return [wake.prefs.david ? 'david' : '', wake.prefs.ali ? 'ali' : ''].filter(Boolean); }
  function stopWakeListening() {
    wake.want = false; clearTimeout(wake.timer); wake.timer = null;
    const rec = wake.rec; wake.rec = null;
    if (rec) { rec.onend = null; rec.onresult = null; try { rec.stop(); } catch (_) {} }
  }
  // Called when a conversation begins: free the microphone. Native service is paused, not stopped.
  function holdWake() { const nw = nativeWake(); if (nw && wake.prefs.enabled) nw.pause().catch(() => {}); else stopWakeListening(); }
  // Called when a conversation ends: listen for the wake word again.
  function releaseWake() { const nw = nativeWake(); if (nw && wake.prefs.enabled) nw.resume().catch(() => {}); else startWakeListening(); }
  async function nativeApply() {
    const nw = nativeWake(); if (!nw) return;
    if (!wake.prefs.enabled || !wakeWords().length) { try { await nw.stop(); } catch (_) {} return; }
    try { await nw.start({ words: wakeWords(), ack: wakeApi.acknowledgement(wake.prefs.ack, wake.prefs.custom) }); }
    catch (e) { wake.prefs.enabled = false; saveWakePrefs(); syncWakeUi(); toast(e.message || 'Could not start background wake words.'); }
  }
  function onNativeWake(word) {
    if (state.voiceSession) return;
    showPanel('voicePanel');
    setTimeout(() => { if (!state.voiceSession) toggleVoiceSession(); }, 300);
  }
  function startWakeListening() {
    if (nativeWake()) return; // native mode: the Android service owns the microphone
    if (!wake.prefs.enabled || state.voiceSession || wake.rec || document.hidden || !speechApi.supported()) return;
    const words = wakeWords(); if (!words.length) return;
    wake.want = true;
    const rec = speechApi.create(); if (!rec) return;
    wake.rec = rec; rec.lang = $('voiceLanguage').value; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
    rec.onresult = event => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const hit = wakeApi.detect(event.results[i][0].transcript, words);
        if (hit) { onWake(hit); return; }
      }
    };
    rec.onerror = event => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        wake.prefs.enabled = false; saveWakePrefs(); stopWakeListening(); syncWakeUi();
        toast('Microphone permission was denied. Wake words turned off.');
      }
    };
    rec.onend = () => {
      if (wake.rec === rec) wake.rec = null;
      if (wake.want && wake.prefs.enabled && !state.voiceSession && !wake.timer) {
        wake.timer = setTimeout(() => { wake.timer = null; startWakeListening(); }, 700);
      }
    };
    try { rec.start(); } catch (_) { wake.rec = null; }
  }
  function onWake(hit) {
    stopWakeListening();
    const ack = wakeApi.acknowledgement(wake.prefs.ack, wake.prefs.custom);
    try { if ('speechSynthesis' in window) { window.speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(ack); u.lang = $('voiceLanguage').value; const v = state.voices[Number($('voiceChoice').value)]; if (v) u.voice = v; window.speechSynthesis.speak(u); } } catch (_) {}
    showPanel('voicePanel');
    setTimeout(() => {
      if (!state.voiceSession) toggleVoiceSession();
      if (hit.rest) setTimeout(() => { $('promptInput').value = hit.rest; sendChat(); }, 500);
    }, 900);
  }
  function syncWakeUi() {
    if (!$('wakeEnabled')) return;
    $('wakeEnabled').checked = wake.prefs.enabled; $('wakeDavid').checked = wake.prefs.david; $('wakeAli').checked = wake.prefs.ali;
    $('wakeAck').value = wake.prefs.ack; $('wakeCustom').value = wake.prefs.custom; $('wakeCustom').hidden = wake.prefs.ack !== 'custom';
  }
  function wireWake() {
    if (!$('wakeEnabled')) return;
    syncWakeUi();
    if (!speechApi.supported() && !nativeWake()) { $('wakeEnabled').disabled = true; $('wakeSupport').textContent = 'Speech recognition is not available in this browser or app build.'; }
    const apply = () => { saveWakePrefs(); if (nativeWake()) { nativeApply(); return; } stopWakeListening(); startWakeListening(); };
    $('wakeEnabled').addEventListener('change', () => { wake.prefs.enabled = $('wakeEnabled').checked; if (wake.prefs.enabled && !wakeWords().length) { wake.prefs.david = true; syncWakeUi(); } apply(); });
    $('wakeDavid').addEventListener('change', () => { wake.prefs.david = $('wakeDavid').checked; apply(); });
    $('wakeAli').addEventListener('change', () => { wake.prefs.ali = $('wakeAli').checked; apply(); });
    $('wakeAck').addEventListener('change', () => { wake.prefs.ack = $('wakeAck').value; $('wakeCustom').hidden = wake.prefs.ack !== 'custom'; saveWakePrefs(); });
    $('wakeCustom').addEventListener('change', () => { wake.prefs.custom = $('wakeCustom').value.slice(0, 60); saveWakePrefs(); });
    document.addEventListener('visibilitychange', () => { if (nativeWake()) return; if (document.hidden) stopWakeListening(); else startWakeListening(); });
    if ($('wakeIdle')) { $('wakeIdle').value = String(wake.prefs.idleMinutes ?? 3); $('wakeIdle').addEventListener('change', () => { wake.prefs.idleMinutes = Number($('wakeIdle').value); saveWakePrefs(); touchVoiceActivity(); }); }
    const nw = nativeWake();
    if (nw) {
      $('wakeSupport').textContent = 'Background wake words are handled by the Android service: it listens on this device with the screen off, shows a notification while active, and opens DAVID AI when it hears the word. Say it once; the conversation then stays open until you tap Stop or stay silent.';
      nw.addListener('wake', ev => onNativeWake(ev && ev.word));
      nw.getPendingWake().then(r => { if (r && r.word) onNativeWake(r.word); }).catch(() => {});
      if (wake.prefs.enabled) nativeApply();
    } else startWakeListening();
  }

  function toggleVoiceSession() {
    if (state.voiceSession) {
      stopVoiceSession();
      return;
    }
    holdWake();
    if (!speechApi.supported() || !('speechSynthesis' in window)) {
      toast('This browser does not support the complete voice conversation. Text chat remains available.');
      return;
    }
    state.voiceSession = true;
    state.muted = false;
    $('voiceSessionButton').setAttribute('aria-pressed', 'true');
    $('voiceSessionButton').disabled = false;
    $('voiceMuteButton').setAttribute('aria-pressed', 'false');
    $('voiceMuteButton').disabled = false;
    $('voiceMuteButton').innerHTML = '<svg viewBox="0 0 24 24"><rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v4m-4 0h8"/></svg><span>Mute</span>';
    $('voiceStage').setAttribute('aria-label', 'DAVID AI voice conversation active');
    setCore('listening', 'Microphone active.');
    touchVoiceActivity();
    startRecognition();
  }

  function toggleMicrophoneMute() {
    if (!state.voiceSession) return;
    state.muted = !state.muted;
    $('voiceMuteButton').setAttribute('aria-pressed', String(state.muted));
    $('voiceMuteButton').innerHTML = state.muted ? '<svg viewBox="0 0 24 24"><path d="M3 3l18 18M9 9v3a3 3 0 0 0 5.1 2.1M15 9V5.5a3 3 0 0 0-5.8-1"/><path d="M5.5 11.5a6.5 6.5 0 0 0 11 4.6M12 18v4m-4 0h8"/></svg><span>Unmute</span>' : '<svg viewBox="0 0 24 24"><rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v4m-4 0h8"/></svg><span>Mute</span>';
    if (state.muted) {
      const recognition = state.recognition;
      state.recognition = null;
      if (recognition) { recognition.onend = null; try { recognition.stop(); } catch (_) {} }
      setCore('muted', 'Microphone muted. DAVID AI can still speak.');
    } else {
      setCore('listening', 'Microphone active.');
      startRecognition();
    }
  }

  $('chatMessages').addEventListener('scroll', () => {
    // Scrolling upward pauses only viewport auto-follow; the SSE reader and generation stay active.
    // Returning within 72px of the latest content automatically resumes following.
    state.followLatest = isNearLatest();
  }, { passive: true });
  $('menuButton').addEventListener('click',openDrawer);
  $('desktopNewChatButton').addEventListener('click', () => createNewThread(false));
  $('desktopChatButton').addEventListener('click', () => showPanel('chatPanel'));
  $('desktopFilesButton').addEventListener('click', () => showPanel('filesPanel'));
  $('desktopSettingsButton').addEventListener('click', () => showPanel('settingsPanel'));
  $('layoutPreference').addEventListener('change', event => {
    try { localStorage.setItem('davidai.workspaceLayout', event.target.value); } catch (_) {}
    applyWorkspaceLayout();
  });
  window.addEventListener('resize', applyWorkspaceLayout, { passive: true });
  window.addEventListener('orientationchange', applyWorkspaceLayout, { passive: true });
  $('voiceMenuButton').addEventListener('click',openDrawer);
  $('closeDrawerButton').addEventListener('click',closeDrawer);
  $('drawerBackdrop').addEventListener('click',closeDrawer);
  $('newChatButton').addEventListener('click',()=>createNewThread(false));
  $('drawerNewChatButton').addEventListener('click',()=>createNewThread(true));
  $('drawerFilesButton').addEventListener('click',()=>{showPanel('filesPanel');closeDrawer();});
  $('drawerSettingsButton').addEventListener('click',()=>{showPanel('settingsPanel');closeDrawer();});
  $('moreButton').addEventListener('click',()=>{$('moreMenu').hidden=!$('moreMenu').hidden;});
  $('menuSettingsButton').addEventListener('click',()=>{$('moreMenu').hidden=true;showPanel('settingsPanel');});
  $('menuRenameButton').addEventListener('click',()=>{const t=state.threads.find(x=>x.id===state.currentThreadId);if(t){const name=prompt('Conversation name',t.title);if(name&&name.trim()){t.title=name.trim().slice(0,70);saveLocalThreads();renderHistory();if(cloud.signedIn)cloud.rename(t.id,t.title).catch(e=>toast('Rename not synced: '+e.message));}}$('moreMenu').hidden=true;});
  $('menuDeleteButton').addEventListener('click',()=>{const delId=state.currentThreadId;state.threads=state.threads.filter(t=>t.id!==delId);saveLocalThreads();if(cloud.signedIn)cloud.remove(delId).catch(e=>toast('Delete not synced: '+e.message));$('moreMenu').hidden=true;createNewThread(false);});
  $('voiceSettingsButton').addEventListener('click',()=>{$('voiceSettingsPopover').hidden=!$('voiceSettingsPopover').hidden;});
  $('dictationButton').addEventListener('click',()=>{if(!speechApi.supported()){toast('Voice dictation is not supported here.');return;}const rec=speechApi.create();rec.lang=$('voiceLanguage').value;rec.interimResults=true;rec.onresult=e=>{let value='';for(let i=e.resultIndex;i<e.results.length;i++)value+=e.results[i][0].transcript;$('promptInput').value=value;};rec.onerror=()=>toast('Microphone dictation could not start.');try{rec.start();}catch(_){toast('Microphone is already in use.');}});
  $('promptInput').addEventListener('input',()=>{const el=$('promptInput');el.style.height='auto';el.style.height=Math.min(el.scrollHeight,120)+'px';const hasText=Boolean(el.value.trim())||Boolean(state.controller);$('sendButton').classList.toggle('visible',hasText);$('composer').classList.toggle('has-text',hasText);});
  $('appMain').addEventListener('click',e=>{if(!$('moreMenu').hidden&&!e.target.closest('#moreMenu')&&!e.target.closest('#moreButton'))$('moreMenu').hidden=true;});
  $('openVoicePanel').addEventListener('click', () => { showPanel('voicePanel'); if (!state.voiceSession) toggleVoiceSession(); });
  $('ui10Button').addEventListener('click', () => setMode('1.0'));
  $('ui20Button').addEventListener('click', () => setMode('2.0'));
  document.querySelectorAll('.side-link').forEach(button => button.addEventListener('click', () => showPanel(button.dataset.panel)));
  $('sendButton').addEventListener('click', () => state.controller ? state.controller.abort() : sendChat());
  $('promptInput').addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); sendChat(); }
  });
  $('attachButton').addEventListener('click', () => $('fileInput').click());
  $('fileInput').addEventListener('change', event => selectFile(event.target.files && event.target.files[0]));
  $('removeAttachment').addEventListener('click', clearSelectedFile);
  $('generateImageButton').addEventListener('click', generateOneImage);
  $('desktopFilesButton').addEventListener('click', () => refreshImageQuota());
  $('drawerFilesButton').addEventListener('click', () => refreshImageQuota());
  $('analyzeButton').addEventListener('click', () => {
    const file = state.selectedFile;
    const question = $('imageQuestion').value.trim();
    if (file && !file.type.startsWith('image/')) { $('promptInput').value = question; showPanel('chatPanel'); sendChat(); return; }
    analyseSelectedImage(question || 'Please explain this picture in detail.');
  });
  $('voiceSessionButton').addEventListener('click', () => { if (state.voiceSession) { stopVoiceSession(); showPanel('chatPanel'); } });
  $('voiceMuteButton').addEventListener('click', toggleMicrophoneMute);
  $('voiceStage').addEventListener('click', () => { if (!state.voiceSession) toggleVoiceSession(); });
  $('voiceStage').addEventListener('keydown', event => { if (!state.voiceSession && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); toggleVoiceSession(); } });
  $('voiceLanguage').addEventListener('change', () => {
    if (state.recognition) state.recognition.stop();
  });
  if ('speechSynthesis' in window) {
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
  }
  try { setMode(localStorage.getItem('davidai.voiceInterface') === '2.0' ? '2.0' : '1.0'); } catch (_) { setMode('1.0'); }
  applyWorkspaceLayout();
  showPanel('chatPanel');
  loadThreads();
  wireAccount();
  wireMemory();
  wireWake();
  if (window.DavidReminders) window.DavidReminders.start(item => {
    toast(`Reminder: ${item.text}`);
    try { if ('Notification' in window && Notification.permission === 'granted') new Notification('DAVID AI reminder', { body: item.text, icon: './icon-192.png' }); } catch (_) {}
  });
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => toast('Offline shell could not be enabled.')));
  }
  if (cloud.onChange) cloud.onChange(() => refreshImageQuota());
  fetch(`${API_BASE}/api/health`).then(response => response.json()).then(data => {
    setConnection(data.ok ? 'LOCAL API READY' : 'API CHECK FAILED', Boolean(data.ok));
  }).catch(() => setConnection('LOCAL API NOT RUNNING', false));
})();
