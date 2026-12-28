/* G1 Mock Exam Simulator: 40 questions (20 signs + 20 rules), optional countdown,
   answers hidden until you submit, question palette with flags, section scores and full review. */
(function () {
  'use strict';
  const B = G1Bank, S = G1Signs;
  const app = document.getElementById('app');
  const hdr = document.getElementById('hdr-extra');
  const STORE = 'g1-mock-exam-history-v1';
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const hist = () => { try { return JSON.parse(localStorage.getItem(STORE) || '[]'); } catch { return []; } };
  const saveHist = (h) => { try { localStorage.setItem(STORE, JSON.stringify(h.slice(-20))); } catch {} };
  let M = null, tick = null;

  function band(p) {
    if (p >= 90) return ['Well prepared', 'Take one more mock with a fresh mix to confirm, then rest before test day.'];
    if (p >= 80) return ['At the pass mark', 'Take one more mock with a fresh mix to confirm the score holds.'];
    if (p >= 70) return ['Close', 'Review every missed question and try another mock in a day or two.'];
    return ['More study needed', 'Go back over the topics you missed, then use a practice test with instant explanations.'];
  }

  function home() {
    stopTimer(); M = null; if (hdr) hdr.innerHTML = '';
    const h = hist();
    app.innerHTML = '<div class="card"><h2>Mock exam: test yourself like exam day</h2>' +
      '<p class="muted">40 questions, 20 on road signs and 20 on rules of the road. No answers or explanations until you submit. Move between questions, change answers and flag questions to revisit. At the end you get your signs, rules and total scores against the 80% mark, plus a review of every question.</p>' +
      '<div class="row" style="margin:14px 0"><label class="check"><input type="checkbox" id="timed" checked> 30-minute countdown (a pacing aid; the real test is not timed)</label></div>' +
      '<div class="row"><label class="small muted">Countdown length <select id="mins"><option>20</option><option selected>30</option><option>40</option></select> minutes</label></div>' +
      '<div class="row" style="margin-top:16px"><button class="btn primary" id="start">Start mock exam</button></div></div>' +
      (h.length ? '<div class="card"><h3 style="margin-top:0">Past mock exams</h3><table><tr><th>Date</th><th>Signs</th><th>Rules</th><th>Total</th><th>Time</th></tr>' +
        h.slice().reverse().slice(0, 8).map(r => '<tr><td>' + esc(r.date) + '</td><td>' + r.signs + '</td><td>' + r.rules + '</td><td>' + r.total + (r.passed ? ' <span class="ans-ok">✓</span>' : '') + '</td><td>' + esc(r.time) + '</td></tr>').join('') + '</table></div>' : '') +
      disclaimer();
    document.getElementById('start').onclick = () => start(document.getElementById('timed').checked ? +document.getElementById('mins').value : 0);
  }
  const disclaimer = () => '<p class="disclaimer">Study aid only. Not affiliated with, or endorsed by, the MTO, DriveTest or ServiceOntario. Questions and sign drawings are original.</p>';

  function start(minutes, seed) {
    const set = B.buildSet({ mode: 'full', seed });
    M = { set, answers: new Array(set.length).fill(null), flags: new Array(set.length).fill(false), i: 0, minutes, started: Date.now(), ends: minutes ? Date.now() + minutes * 60000 : 0, submitted: false };
    if (minutes) { tick = setInterval(updateTimer, 500); }
    show();
  }
  function stopTimer() { if (tick) clearInterval(tick); tick = null; }
  const fmtTime = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function updateTimer() {
    if (!M || !M.ends || M.submitted) return;
    const left = M.ends - Date.now();
    if (hdr) hdr.innerHTML = '<span class="timer' + (left < 5 * 60000 ? ' warn' : '') + '">⏱ ' + fmtTime(left) + '</span>';
    if (left <= 0) { stopTimer(); submit(true); }
  }

  function show() {
    const q = M.set[M.i];
    updateTimer();
    if (!M.minutes && hdr) hdr.innerHTML = '';
    const answered = M.answers.filter(a => a !== null).length;
    app.innerHTML = '<div class="card"><div class="meta"><span>Question ' + (M.i + 1) + ' of ' + M.set.length + '</span><span class="tag ' + (q.section === 'rules' ? 'rules' : '') + '">' + (q.section === 'signs' ? 'Road signs' : 'Rules of the road') + '</span></div>' +
      '<div class="progress"><i style="width:' + (answered / M.set.length * 100) + '%"></i></div><div class="meta"><span>' + answered + ' answered</span><span>' + M.flags.filter(Boolean).length + ' flagged</span></div>' +
      (q.sign ? '<div class="signbox">' + S.signSvg(q.sign, 150) + '</div>' : '') +
      '<div class="prompt">' + esc(q.prompt) + '</div>' +
      '<div class="choices">' + q.choices.map((c, k) => '<button class="choice' + (M.answers[M.i] === k ? ' sel' : '') + '" data-k="' + k + '"><span class="k">' + 'ABCD'[k] + '</span><span>' + esc(c) + '</span></button>').join('') + '</div>' +
      '<div class="nav"><button class="btn" id="prev"' + (M.i === 0 ? ' disabled' : '') + '>← Previous</button><button class="btn' + (M.flags[M.i] ? ' sel' : '') + '" id="flag">' + (M.flags[M.i] ? '★ Flagged' : '☆ Flag for review') + '</button>' +
      (M.i + 1 < M.set.length ? '<button class="btn primary" id="next">Next →</button>' : '<button class="btn primary" id="submit">Submit exam</button>') + '</div>' +
      '<h3>Questions</h3><div class="palette">' + M.set.map((_, k) => '<button data-i="' + k + '" class="' + (M.answers[k] !== null ? 'done ' : '') + (M.flags[k] ? 'flag ' : '') + (k === M.i ? 'cur' : '') + '">' + (k + 1) + '</button>').join('') + '</div>' +
      '<div class="row between" style="margin-top:12px"><span class="kbd">Keys: A–D answer, ← → move, F flag</span><button class="btn" id="submit2">Submit exam</button></div></div>';
    app.querySelectorAll('.choice').forEach(b => b.onclick = () => { M.answers[M.i] = +b.dataset.k; show(); });
    document.getElementById('prev').onclick = () => go(M.i - 1);
    const nx = document.getElementById('next'); if (nx) nx.onclick = () => go(M.i + 1);
    const sb = document.getElementById('submit'); if (sb) sb.onclick = () => confirmSubmit();
    document.getElementById('submit2').onclick = () => confirmSubmit();
    document.getElementById('flag').onclick = () => { M.flags[M.i] = !M.flags[M.i]; show(); };
    app.querySelectorAll('.palette button').forEach(b => b.onclick = () => go(+b.dataset.i));
  }
  function go(i) { if (i >= 0 && i < M.set.length) { M.i = i; show(); } }
  function confirmSubmit() {
    const un = M.answers.filter(a => a === null).length;
    if (un && !confirm(un + ' question' + (un > 1 ? 's are' : ' is') + ' unanswered and will be marked wrong. Submit anyway?')) return;
    submit(false);
  }
  function submit(timeout) {
    stopTimer(); M.submitted = true; if (hdr) hdr.innerHTML = '';
    const r = B.scoreSet(M.set, M.answers);
    const used = fmtTime(Date.now() - M.started);
    const h = hist();
    h.push({ date: new Date().toLocaleDateString('en-CA'), signs: r.sections.signs.correct + '/20', rules: r.sections.rules.correct + '/20', total: r.correct + '/40', passed: r.passed, time: used });
    saveHist(h);
    const [bt, ba] = band(r.percent);
    const bar = (label, s) => '<div class="score"><div class="lbl"><span>' + label + '</span><span>' + s.correct + ' / ' + s.total + ' · ' + s.percent + '%</span></div><div class="bar"><i class="' + (s.atPassMark ? '' : 'low') + '" style="width:' + s.percent + '%"></i><span class="mark" style="left:80%"></span></div></div>';
    const review = M.set.map((q, k) => {
      const a = M.answers[k], ok = a === q.answer;
      return '<div class="review"><div class="meta"><span>Question ' + (k + 1) + (M.flags[k] ? ' · ★ flagged' : '') + '</span><span class="' + (ok ? 'ans-ok' : 'ans-bad') + '">' + (ok ? 'Correct' : a === null ? 'Not answered' : 'Wrong') + '</span></div>' +
        (q.sign ? '<div class="signbox">' + S.signSvg(q.sign, 90) + '</div>' : '') + '<p><b>' + esc(q.prompt) + '</b></p>' +
        (ok ? '<p class="ans-ok">Your answer: ' + esc(q.choices[a]) + '</p>' : '<p class="ans-bad">Your answer: ' + (a === null ? '—' : esc(q.choices[a])) + '</p><p class="ans-ok">Correct answer: ' + esc(q.choices[q.answer]) + '</p>') +
        '<p class="small">' + esc(q.explanation) + '</p></div>';
    }).join('');
    app.innerHTML = '<div class="card"><h2>Mock exam results</h2>' + (timeout ? '<p class="ans-bad">Time ran out, so the exam was submitted automatically.</p>' : '') +
      '<p><span class="verdict ' + (r.passed ? 'pass' : 'fail') + '">' + (r.passed ? 'At or above 80%' : 'Below 80%') + '</span> <b style="margin-left:8px">' + bt + '</b></p><p class="muted">' + ba + '</p>' +
      '<div class="scores">' + bar('Road signs', r.sections.signs) + bar('Rules of the road', r.sections.rules) + bar('Total', { correct: r.correct, total: 40, percent: r.percent, atPassMark: r.passed }) + '</div>' +
      '<p class="small muted" style="margin-top:10px">Time used: ' + used + (M.minutes ? ' of ' + M.minutes + ' minutes' : '') + '. Bands are study advice, not an official rating. The real test needs a total of at least 80%.</p>' +
      (r.weakTopics.length ? '<h3>Weakest topics</h3><table><tr><th>Topic</th><th>Missed</th><th>Asked</th></tr>' + r.weakTopics.map(t => '<tr><td>' + esc(t.topic) + '</td><td>' + t.missed + '</td><td>' + t.total + '</td></tr>').join('') + '</table>' : '') +
      '<div class="row" style="margin-top:16px"><button class="btn primary" id="again">New mock exam</button><button class="btn" id="wrong">Show only missed</button><button class="btn" id="home">Home</button></div></div>' +
      '<div class="card" id="rev"><h3 style="margin-top:0">Full review</h3>' + review + '</div>' + disclaimer();
    document.getElementById('again').onclick = home;
    document.getElementById('home').onclick = home;
    let only = false;
    document.getElementById('wrong').onclick = (e) => {
      only = !only; e.target.textContent = only ? 'Show all questions' : 'Show only missed';
      document.querySelectorAll('#rev .review').forEach((el, k) => el.classList.toggle('hidden', only && M.answers[k] === M.set[k].answer));
    };
    window.scrollTo(0, 0);
  }
  document.addEventListener('keydown', (e) => {
    if (!M || M.submitted) return;
    const k = 'ABCD'.indexOf(e.key.toUpperCase());
    if (k >= 0) { M.answers[M.i] = k; show(); }
    else if (e.key === 'ArrowRight') go(M.i + 1);
    else if (e.key === 'ArrowLeft') go(M.i - 1);
    else if (e.key.toUpperCase() === 'F') { M.flags[M.i] = !M.flags[M.i]; show(); }
  });
  window.MockExam = { start, submit, band, get: () => M };
  home();
})();
