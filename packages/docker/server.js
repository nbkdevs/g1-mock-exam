'use strict';
// G1 Mock Exam Simulator: serves the web app and a small JSON API. No dependencies, no outbound requests.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const PUBLIC = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml' };

// Load the same question bank the web app uses.
const ctx = { console };
vm.createContext(ctx);
for (const f of ['signs.js', 'bank.js']) vm.runInContext(fs.readFileSync(path.join(PUBLIC, f), 'utf8'), ctx, { filename: f });
const B = ctx.G1Bank;

const HELP = 'Endpoints: /healthz, /api/exam?seed=42&mode=full|signs|rules&count=40, /api/score (POST {seed, mode, answers:[...]}) , /api/questions?section=signs|rules';

function json(res, code, body) {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body, null, 2));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', c => { data += c; if (data.length > 1e6) reject(new Error('body too large')); });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

function examOptions(sp) {
  const mode = sp.get('mode') || 'full';
  if (!['full', 'signs', 'rules'].includes(mode)) throw new RangeError('mode must be full, signs or rules');
  const o = { mode };
  if (sp.has('seed')) o.seed = Number(sp.get('seed'));
  if (sp.has('count')) {
    const c = Number(sp.get('count'));
    if (!(c >= 2 && c <= 120)) throw new RangeError('count must be between 2 and 120');
    o.count = c;
  }
  return o;
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const sp = url.searchParams;
  try {
    if (url.pathname === '/healthz') return json(res, 200, { ok: true });
    if (url.pathname === '/api/exam') {
      const set = B.buildSet(examOptions(sp));
      // answers are included so the client can reveal them after submission, as the web app does
      return json(res, 200, { count: set.length, questions: set });
    }
    if (url.pathname === '/api/questions') {
      const section = sp.get('section');
      const qs = section ? B.QUESTIONS.filter(q => q.section === section) : B.QUESTIONS;
      return json(res, 200, { count: qs.length, questions: qs });
    }
    if (url.pathname === '/api/score' && req.method === 'POST') {
      const body = JSON.parse((await readBody(req)) || '{}');
      const opts = examOptions(new URLSearchParams(Object.entries(body).filter(([k]) => ['seed', 'mode', 'count'].includes(k)).map(([k, v]) => [k, String(v)])));
      if (opts.seed == null) return json(res, 400, { error: 'seed is required so the same exam can be rebuilt' });
      if (!Array.isArray(body.answers)) return json(res, 400, { error: 'answers must be an array of chosen indexes (null = unanswered)' });
      return json(res, 200, B.scoreSet(B.buildSet(opts), body.answers));
    }
    if (url.pathname.startsWith('/api/')) return json(res, 404, { error: 'Not found. ' + HELP });
    const rel = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
    const full = path.normalize(path.join(PUBLIC, rel));
    if (!full.startsWith(PUBLIC + path.sep) || !TYPES[path.extname(full)] || !fs.existsSync(full) || !fs.statSync(full).isFile()) {
      return json(res, 404, { error: 'Not found. ' + HELP });
    }
    res.writeHead(200, { 'content-type': TYPES[path.extname(full)] });
    fs.createReadStream(full).pipe(res);
  } catch (e) {
    json(res, e instanceof RangeError || e instanceof SyntaxError ? 400 : 500, { error: e.message });
  }
}

function createServer() { return http.createServer(handle); }

if (require.main === module) {
  const port = Number(process.env.PORT) || 8080;
  createServer().listen(port, () => console.log('G1 Mock Exam Simulator listening on port ' + port));
}
module.exports = { createServer };
