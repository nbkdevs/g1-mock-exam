'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { createServer } = require('../server.js');

let server, base;
test.before(async () => {
  server = createServer();
  await new Promise(r => server.listen(0, r));
  base = 'http://127.0.0.1:' + server.address().port;
});
test.after(() => server.close());

test('healthz and static app', async () => {
  assert.deepEqual(await (await fetch(base + '/healthz')).json(), { ok: true });
  const html = await fetch(base + '/');
  assert.equal(html.status, 200);
  assert.match(await html.text(), /G1 Mock Exam Simulator/);
  assert.equal((await fetch(base + '/app.js')).status, 200);
  assert.equal((await fetch(base + '/../server.js')).status, 404);
});

test('exam endpoint is reproducible and split 20/20', async () => {
  const a = await (await fetch(base + '/api/exam?seed=42')).json();
  const b = await (await fetch(base + '/api/exam?seed=42')).json();
  assert.equal(a.count, 40);
  assert.deepEqual(a, b);
  assert.equal(a.questions.filter(q => q.section === 'signs').length, 20);
});

test('score endpoint', async () => {
  const a = await (await fetch(base + '/api/exam?seed=42')).json();
  const answers = a.questions.map(q => q.answer);
  const r = await (await fetch(base + '/api/score', { method: 'POST', body: JSON.stringify({ seed: 42, answers }) })).json();
  assert.equal(r.correct, 40);
  assert.equal(r.passed, true);
  const bad = await fetch(base + '/api/score', { method: 'POST', body: JSON.stringify({ answers }) });
  assert.equal(bad.status, 400);
});

test('bad params return 400', async () => {
  assert.equal((await fetch(base + '/api/exam?mode=weird')).status, 400);
  assert.equal((await fetch(base + '/api/exam?count=1')).status, 400);
});
