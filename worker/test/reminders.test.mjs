import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { create } = require('../../web/reminders.js');
const app = readFileSync(new URL('../../web/app.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../../web/index.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../../web/sw.js', import.meta.url), 'utf8');
const NOW = new Date(2026, 10, 30, 10, 0, 0);

test('relative reminders in several phrasings', () => {
  const r = create();
  assert.match(r.handle('remind me to call Eric in 10 minutes', NOW).reply, /Reminder set: “call Eric”/);
  assert.match(r.handle('Remind me in two hours to drink water', NOW).reply, /drink water/);
  assert.match(r.handle('David, remind me to stretch in 1 hour.', NOW).reply, /stretch/);
  const p = r.pending();
  assert.equal(p.length, 3);
  assert.equal(p[0].due - NOW.getTime(), 10 * 60000);
});
test('clock-time reminders roll to the next occurrence and handle tomorrow', () => {
  const r = create();
  r.handle('remind me at 5pm to pray', NOW);
  r.handle('remind me at 9am to review notes', NOW); // 9am already passed -> tomorrow
  r.handle('remind me to submit report tomorrow at 8:30am', NOW);
  const due = r.pending().map(x => new Date(x.due));
  assert.ok(due.some(d => d.getDate() === 30 && d.getHours() === 17));
  assert.ok(due.some(d => d.getDate() === 1 && d.getHours() === 9));
  assert.ok(due.some(d => d.getDate() === 1 && d.getHours() === 8 && d.getMinutes() === 30));
});
test('reminders fire once, list and delete', () => {
  const r = create();
  r.handle('remind me to call Eric in 10 minutes', NOW);
  assert.equal(r.takeDue(NOW.getTime() + 5 * 60000).length, 0);
  assert.equal(r.takeDue(NOW.getTime() + 11 * 60000).length, 1);
  assert.equal(r.takeDue(NOW.getTime() + 12 * 60000).length, 0);
  r.handle('remind me to a in 1 hour', NOW); r.handle('remind me to b in 2 hours', NOW);
  assert.match(r.handle('show my reminders', NOW).reply, /1\. a[\s\S]*2\. b/);
  assert.match(r.handle('delete reminder 1', NOW).reply, /Deleted reminder: a/);
  assert.match(r.handle('cancel all reminders', NOW).reply, /Deleted 1/);
  assert.match(r.handle('show my reminders', NOW).reply, /no pending/);
});
test('tasks: add, list, complete, delete', () => {
  const r = create();
  assert.match(r.handle('add task buy data bundle', NOW).reply, /#1/);
  r.handle('add task: finish report', NOW);
  assert.match(r.handle('complete task 1', NOW).reply, /buy data bundle/);
  assert.match(r.handle('show my tasks', NOW).reply, /1\. \[x\] buy data bundle\n2\. \[ \] finish report/);
  assert.match(r.handle('delete task 2', NOW).reply, /finish report/);
  assert.match(r.handle('complete task 9', NOW).reply, /no task number 9/);
});
test('ordinary chat is never intercepted; bad input is handled', () => {
  const r = create();
  for (const t of ['What is the capital of Rwanda?', 'Please remind people about safety in my essay', 'Explain how reminders work in Android', '']) assert.equal(r.handle(t, NOW), null);
  assert.match(r.handle('remind me to call Eric', NOW).reply, /need a time/);
  assert.match(r.handle('remind me at 25:99 to x', NOW).reply, /not valid|need a time/);
});
test('wired into chat flow without UI changes', () => {
  assert.match(app, /DavidReminders\.handle/);
  assert.match(app, /DavidReminders\.start/);
  assert.match(html, /reminders\.js\?v=15.3/); assert.match(sw, /reminders\.js\?v=15.3/);
  assert.match(html, /id="attachButton"/); assert.match(html, /id="openVoicePanel"/);
});
