/* G1 Mock Exam Simulator: 40 questions (20 signs + 20 rules), optional countdown,
   answers hidden until you submit, question palette with flags, section scores and full review. */
(function () {
  'use strict';
  const B = G1Bank, S = G1Signs;
  const app = document.getElementById('app');
  const hdr = document.getElementById('hdr-extra');
  const STORE = 'g1-mock-exam-history-v1';
  const hist = () => { try { return JSON.parse(localStorage.getItem(STORE) || '[]'); } catch { return []; } };
  const saveHist = (h) => { try { localStorage.setItem(STORE, JSON.stringify(h.slice(-20))); } catch {} };
  let M = null, tick = null;

  function band(p) {
    if (p >= 90) return ['Well prepared', 'Take one more mock with a fresh mix to confirm, then rest before test day.'];
    if (p >= 80) return ['At the pass mark', 'Take one more mock with a fresh mix to confirm the score holds.'];
    if (p >= 70) return ['Close', 'Review every missed question and try another mock in a day or two.'];
    return ['More study needed', 'Go back over the topics you missed, then use a practice test with instant explanations.'];
  }

  function h(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const key of Object.keys(attrs)) {
        const value = attrs[key];
        if (value == null || value === false) continue;
        if (key === 'class') node.className = value;
        else if (key === 'text') node.textContent = String(value);
        else node.setAttribute(key, value === true ? '' : String(value));
      }
    }
    const kids = children == null ? [] : (Array.isArray(children) ? children : [children]);
    for (const child of kids) {
      if (child == null || child === false) continue;
      node.appendChild(typeof child === 'string' || typeof child === 'number' ? document.createTextNode(String(child)) : child);
    }
    return node;
  }

  function svgNode(markup) {
    const doc = new DOMParser().parseFromString(markup, 'image/svg+xml');
    return document.importNode(doc.documentElement, true);
  }

  function disclaimer() {
    return h('p', { class: 'disclaimer', text: 'Study aid only. Not affiliated with, or endorsed by, the MTO, DriveTest or ServiceOntario. Questions and sign drawings are original.' });
  }

  function home() {
    stopTimer(); M = null; if (hdr) hdr.replaceChildren();
    const histRows = hist();
    const timed = h('input', { type: 'checkbox', id: 'timed', checked: true });
    const mins = h('select', { id: 'mins' }, [
      h('option', { text: '20' }),
      h('option', { text: '30', selected: true }),
      h('option', { text: '40' })
    ]);
    const nodes = [h('div', { class: 'card' }, [
      h('h2', { text: 'Mock exam: test yourself like exam day' }),
      h('p', { class: 'muted', text: '40 questions, 20 on road signs and 20 on rules of the road. No answers or explanations until you submit. Move between questions, change answers and flag questions to revisit. At the end you get your signs, rules and total scores against the 80% mark, plus a review of every question.' }),
      h('div', { class: 'row', style: 'margin:14px 0' }, [
        h('label', { class: 'check' }, [timed, ' 30-minute countdown (a pacing aid; the real test is not timed)'])
      ]),
      h('div', { class: 'row' }, [
        h('label', { class: 'small muted' }, ['Countdown length ', mins, ' minutes'])
      ]),
      h('div', { class: 'row', style: 'margin-top:16px' }, [
        h('button', { class: 'btn primary', id: 'start', text: 'Start mock exam' })
      ])
    ])];
    if (histRows.length) {
      const table = h('table', null, [
        h('tr', null, ['Date', 'Signs', 'Rules', 'Total', 'Time'].map(x => h('th', { text: x })))
      ]);
      histRows.slice().reverse().slice(0, 8).forEach(r => {
        const total = h('td', { text: r.total });
        if (r.passed) total.appendChild(h('span', { class: 'ans-ok', text: ' ✓' }));
        table.appendChild(h('tr', null, [
          h('td', { text: r.date }),
          h('td', { text: r.signs }),
          h('td', { text: r.rules }),
          total,
          h('td', { text: r.time })
        ]));
      });
      nodes.push(h('div', { class: 'card' }, [
        h('h3', { style: 'margin-top:0', text: 'Past mock exams' }),
        table
      ]));
    }
    nodes.push(disclaimer());
    app.replaceChildren(...nodes);
    document.getElementById('start').onclick = () => start(document.getElementById('timed').checked ? +document.getElementById('mins').value : 0);
  }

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
    if (hdr) hdr.replaceChildren(h('span', { class: 'timer' + (left < 5 * 60000 ? ' warn' : ''), text: '⏱ ' + fmtTime(left) }));
    if (left <= 0) { stopTimer(); submit(true); }
  }

  function show() {
    const q = M.set[M.i];
    updateTimer();
    if (!M.minutes && hdr) hdr.replaceChildren();
    const answered = M.answers.filter(a => a !== null).length;
    const choices = h('div', { class: 'choices' }, q.choices.map((c, k) =>
      h('button', { class: 'choice' + (M.answers[M.i] === k ? ' sel' : ''), 'data-k': k }, [
        h('span', { class: 'k', text: 'ABCD'[k] }),
        h('span', { text: c })
      ])
    ));
    const nav = h('div', { class: 'nav' }, [
      h('button', { class: 'btn', id: 'prev', disabled: M.i === 0, text: '← Previous' }),
      h('button', { class: 'btn' + (M.flags[M.i] ? ' sel' : ''), id: 'flag', text: M.flags[M.i] ? '★ Flagged' : '☆ Flag for review' }),
      M.i + 1 < M.set.length
        ? h('button', { class: 'btn primary', id: 'next', text: 'Next →' })
        : h('button', { class: 'btn primary', id: 'submit', text: 'Submit exam' })
    ]);
    const palette = h('div', { class: 'palette' }, M.set.map((_, k) =>
      h('button', {
        'data-i': k,
        class: (M.answers[k] !== null ? 'done ' : '') + (M.flags[k] ? 'flag ' : '') + (k === M.i ? 'cur' : ''),
        text: String(k + 1)
      })
    ));
    const cardKids = [
      h('div', { class: 'meta' }, [
        h('span', { text: 'Question ' + (M.i + 1) + ' of ' + M.set.length }),
        h('span', { class: 'tag ' + (q.section === 'rules' ? 'rules' : ''), text: q.section === 'signs' ? 'Road signs' : 'Rules of the road' })
      ]),
      h('div', { class: 'progress' }, [h('i', { style: 'width:' + (answered / M.set.length * 100) + '%' })]),
      h('div', { class: 'meta' }, [
        h('span', { text: answered + ' answered' }),
        h('span', { text: M.flags.filter(Boolean).length + ' flagged' })
      ])
    ];
    if (q.sign) cardKids.push(h('div', { class: 'signbox' }, [svgNode(S.signSvg(q.sign, 150))]));
    cardKids.push(
      h('div', { class: 'prompt', text: q.prompt }),
      choices,
      nav,
      h('h3', { text: 'Questions' }),
      palette,
      h('div', { class: 'row between', style: 'margin-top:12px' }, [
        h('span', { class: 'kbd', text: 'Keys: A–D answer, ← → move, F flag' }),
        h('button', { class: 'btn', id: 'submit2', text: 'Submit exam' })
      ])
    );
    app.replaceChildren(h('div', { class: 'card' }, cardKids));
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
  function scoreBar(label, s) {
    return h('div', { class: 'score' }, [
      h('div', { class: 'lbl' }, [
        h('span', { text: label }),
        h('span', { text: s.correct + ' / ' + s.total + ' · ' + s.percent + '%' })
      ]),
      h('div', { class: 'bar' }, [
        h('i', { class: s.atPassMark ? '' : 'low', style: 'width:' + s.percent + '%' }),
        h('span', { class: 'mark', style: 'left:80%' })
      ])
    ]);
  }
  function submit(timeout) {
    stopTimer(); M.submitted = true; if (hdr) hdr.replaceChildren();
    const r = B.scoreSet(M.set, M.answers);
    const used = fmtTime(Date.now() - M.started);
    const history = hist();
    history.push({ date: new Date().toLocaleDateString('en-CA'), signs: r.sections.signs.correct + '/20', rules: r.sections.rules.correct + '/20', total: r.correct + '/40', passed: r.passed, time: used });
    saveHist(history);
    const [bt, ba] = band(r.percent);
    const resultKids = [h('h2', { text: 'Mock exam results' })];
    if (timeout) resultKids.push(h('p', { class: 'ans-bad', text: 'Time ran out, so the exam was submitted automatically.' }));
    resultKids.push(
      h('p', null, [
        h('span', { class: 'verdict ' + (r.passed ? 'pass' : 'fail'), text: r.passed ? 'At or above 80%' : 'Below 80%' }),
        h('b', { style: 'margin-left:8px', text: bt })
      ]),
      h('p', { class: 'muted', text: ba }),
      h('div', { class: 'scores' }, [
        scoreBar('Road signs', r.sections.signs),
        scoreBar('Rules of the road', r.sections.rules),
        scoreBar('Total', { correct: r.correct, total: 40, percent: r.percent, atPassMark: r.passed })
      ]),
      h('p', { class: 'small muted', style: 'margin-top:10px', text: 'Time used: ' + used + (M.minutes ? ' of ' + M.minutes + ' minutes' : '') + '. Bands are study advice, not an official rating. The real test needs a total of at least 80%.' })
    );
    if (r.weakTopics.length) {
      const table = h('table', null, [
        h('tr', null, ['Topic', 'Missed', 'Asked'].map(x => h('th', { text: x })))
      ]);
      r.weakTopics.forEach(t => table.appendChild(h('tr', null, [
        h('td', { text: t.topic }),
        h('td', { text: t.missed }),
        h('td', { text: t.total })
      ])));
      resultKids.push(h('h3', { text: 'Weakest topics' }), table);
    }
    resultKids.push(h('div', { class: 'row', style: 'margin-top:16px' }, [
      h('button', { class: 'btn primary', id: 'again', text: 'New mock exam' }),
      h('button', { class: 'btn', id: 'wrong', text: 'Show only missed' }),
      h('button', { class: 'btn', id: 'home', text: 'Home' })
    ]));
    const review = h('div', { class: 'card', id: 'rev' }, [
      h('h3', { style: 'margin-top:0', text: 'Full review' })
    ]);
    M.set.forEach((q, k) => {
      const a = M.answers[k], ok = a === q.answer;
      const block = h('div', { class: 'review' }, [
        h('div', { class: 'meta' }, [
          h('span', { text: 'Question ' + (k + 1) + (M.flags[k] ? ' · ★ flagged' : '') }),
          h('span', { class: ok ? 'ans-ok' : 'ans-bad', text: ok ? 'Correct' : a === null ? 'Not answered' : 'Wrong' })
        ])
      ]);
      if (q.sign) block.appendChild(h('div', { class: 'signbox' }, [svgNode(S.signSvg(q.sign, 90))]));
      block.appendChild(h('p', null, [h('b', { text: q.prompt })]));
      if (ok) block.appendChild(h('p', { class: 'ans-ok', text: 'Your answer: ' + q.choices[a] }));
      else {
        block.appendChild(h('p', { class: 'ans-bad', text: 'Your answer: ' + (a === null ? '—' : q.choices[a]) }));
        block.appendChild(h('p', { class: 'ans-ok', text: 'Correct answer: ' + q.choices[q.answer] }));
      }
      block.appendChild(h('p', { class: 'small', text: q.explanation }));
      review.appendChild(block);
    });
    app.replaceChildren(h('div', { class: 'card' }, resultKids), review, disclaimer());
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
