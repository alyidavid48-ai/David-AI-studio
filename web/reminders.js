/* DAVID AI reminders and tasks (Build 14). Chat-driven, stored on this device, no extra buttons.
   Examples: "remind me to call Eric in 10 minutes", "remind me at 5pm to pray", "tomorrow at 9am remind me to ...",
   "show my reminders", "delete reminder 2", "add task buy data", "show my tasks", "complete task 1".
   Reminders ring only while DAVID AI is open; scheduled native alarms are a later step. */
(function (root) {
  'use strict';
  const NUM = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, ten: 10, fifteen: 15, twenty: 20, thirty: 30 };
  const MS = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
  const UNIT = '(seconds?|secs?|minutes?|mins?|hours?|hrs?|days?)';
  const AMT = '(\\d+|an?|one|two|three|four|five|ten|fifteen|twenty|thirty)';

  function create(storage) {
    const mem = {};
    const store = storage || { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
    const load = k => { try { const v = JSON.parse(store.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch (_) { return []; } };
    const save = (k, v) => { try { store.setItem(k, JSON.stringify(v)); } catch (_) {} };
    const RK = 'davidai.reminders', TK = 'davidai.tasks';
    const id = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const clean = t => String(t || '').replace(/\s+/g, ' ').replace(/^[\s,.:;-]+|[\s,.:;-]+$/g, '').slice(0, 200);
    const fmt = d => new Date(d).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const pending = () => load(RK).filter(r => !r.fired).sort((a, b) => a.due - b.due);

    function addReminder(text, due) {
      const t = clean(text);
      if (!t) return null;
      const all = load(RK); const item = { id: id(), text: t, due, fired: false }; all.push(item); save(RK, all.slice(-200)); return item;
    }
    function parseAmount(a, u) {
      const n = /^\d+$/.test(a) ? Number(a) : NUM[a.toLowerCase()];
      return n * MS[u[0].toLowerCase()];
    }
    function parseClock(h, m, mer, tomorrow, now) {
      let hour = Number(h); const min = m ? Number(m) : 0;
      if (min > 59 || hour > 23) return null;
      if (mer) { mer = mer.toLowerCase(); if (hour < 1 || hour > 12) return null; if (mer === 'pm' && hour < 12) hour += 12; if (mer === 'am' && hour === 12) hour = 0; }
      const d = new Date(now); d.setHours(hour, min, 0, 0);
      if (tomorrow) d.setDate(d.getDate() + 1); else if (d <= now) d.setDate(d.getDate() + 1);
      return d.getTime();
    }

    function handle(raw, now = new Date()) {
      let t = String(raw || '').trim().replace(/^(hey\s+)?(david|ali)[,:]?\s+/i, '').replace(/^(please|can you|could you)\s+/i, '').replace(/[.!?]+$/, '');
      if (!t || t.length > 300) return null;
      let m;
      // ----- list / delete reminders
      if (/^(show|list|view|what are|what's|whats|see)\b.*\breminders?\b/i.test(t) && t.length < 60) {
        const p = pending();
        if (!p.length) return { reply: 'You have no pending reminders.' };
        return { reply: 'Pending reminders:\n' + p.map((r, i) => `${i + 1}. ${r.text} — ${fmt(r.due)}`).join('\n') };
      }
      if ((m = /^(?:delete|cancel|remove|clear)\s+(all\s+)?(?:my\s+)?reminders?(?:\s+(\d+))?$/i.exec(t))) {
        const p = pending();
        if (m[1] || (!m[2] && /reminders$/i.test(t))) { const n = p.length; save(RK, load(RK).filter(r => r.fired)); return { reply: n ? `Deleted ${n} pending reminder${n > 1 ? 's' : ''}.` : 'You have no pending reminders.' }; }
        const target = p[Number(m[2]) - 1];
        if (!target) return { reply: `There is no reminder number ${m[2]}. Say “show my reminders” to see the list.` };
        save(RK, load(RK).filter(r => r.id !== target.id)); return { reply: `Deleted reminder: ${target.text}.` };
      }
      // ----- tasks
      if ((m = /^(?:add|create|new)\s+(?:a\s+)?task\s*[:\-]?\s*(.+)$/i.exec(t))) {
        const text = clean(m[1]); if (!text) return null;
        const all = load(TK); all.push({ id: id(), text, done: false, createdAt: now.getTime() }); save(TK, all.slice(-300));
        return { reply: `Task added (#${all.length}): ${text}` };
      }
      if (/^(show|list|view|what are|what's|whats|see)\b.*\btasks?\b/i.test(t) && t.length < 60) {
        const all = load(TK); if (!all.length) return { reply: 'You have no tasks yet. Say “add task …” to create one.' };
        return { reply: 'Your tasks:\n' + all.map((k, i) => `${i + 1}. [${k.done ? 'x' : ' '}] ${k.text}`).join('\n') };
      }
      if ((m = /^(?:complete|finish|done with|mark)\s+task\s+(\d+)(?:\s+(?:as\s+)?done)?$/i.exec(t)) || (m = /^task\s+(\d+)\s+(?:is\s+)?done$/i.exec(t))) {
        const all = load(TK), k = all[Number(m[1]) - 1];
        if (!k) return { reply: `There is no task number ${m[1]}.` };
        k.done = true; save(TK, all); return { reply: `Marked as done: ${k.text}` };
      }
      if ((m = /^(?:delete|remove)\s+task\s+(\d+)$/i.exec(t))) {
        const all = load(TK), k = all[Number(m[1]) - 1];
        if (!k) return { reply: `There is no task number ${m[1]}.` };
        save(TK, all.filter(x => x !== k)); return { reply: `Deleted task: ${k.text}` };
      }
      // ----- create reminders
      const tomorrowFirst = /^tomorrow\s+(?:at\s+)?/i.test(t);
      let body = t.replace(/^tomorrow\s*,?\s*/i, '');
      if (!/^remind me\b/i.test(body)) return null;
      body = body.replace(/^remind me\s+/i, '');
      let due = null, text = null;
      if ((m = new RegExp(`^in\\s+${AMT}\\s*${UNIT}\\s*(?:to|about|that)?\\s*(.+)$`, 'i').exec(body))) { due = now.getTime() + parseAmount(m[1], m[2]); text = m[3]; }
      else if ((m = /^(tomorrow\s+)?at\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*(?:to|about|that)?\s*(.+)$/i.exec(body))) { due = parseClock(m[2], m[3], m[4], Boolean(m[1]) || tomorrowFirst, now); text = m[5]; }
      else if ((m = new RegExp(`^(?:to|about|that)?\\s*(.+?)\\s+in\\s+${AMT}\\s*${UNIT}$`, 'i').exec(body))) { due = now.getTime() + parseAmount(m[2], m[3]); text = m[1]; }
      else if ((m = /^(?:to|about|that)?\s*(.+?)\s+(tomorrow\s+)?at\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i.exec(body))) { due = parseClock(m[3], m[4], m[5], Boolean(m[2]) || tomorrowFirst, now); text = m[1]; }
      else if ((m = /^(?:to|about|that)?\s*(.+?)\s+tomorrow$/i.exec(body))) { const d = new Date(now); d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); due = d.getTime(); text = m[1]; }
      else return { reply: 'I need a time for that reminder, for example “remind me to call Eric in 10 minutes” or “remind me at 5pm to pray”.' };
      if (due === null || !Number.isFinite(due)) return { reply: 'That time is not valid. Try “at 5pm” or “in 30 minutes”.' };
      const item = addReminder(text, due);
      if (!item) return { reply: 'What should I remind you about?' };
      return { reply: `Reminder set: “${item.text}” — ${fmt(item.due)} (your device time). I will notify you while DAVID AI is open.` };
    }

    function takeDue(now = Date.now()) {
      const all = load(RK), fired = [];
      all.forEach(r => { if (!r.fired && r.due <= now) { r.fired = true; fired.push(r); } });
      if (fired.length) save(RK, all.slice(-200));
      return fired;
    }
    let timer = null;
    function start(onDue) { stop(); const tick = () => takeDue().forEach(r => { try { onDue(r); } catch (_) {} }); tick(); timer = setInterval(tick, 15000); }
    function stop() { if (timer) clearInterval(timer); timer = null; }
    return { handle, takeDue, start, stop, pending, tasks: () => load(TK) };
  }

  let storage = null; try { storage = root.localStorage || null; } catch (_) {}
  const api = Object.assign(create(storage), { create });
  root.DavidReminders = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
