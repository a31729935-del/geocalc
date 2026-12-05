/* GeoCalc – Question Bank screen (#/bank): status, filters, quizzes, viva practice, progress.
   All question text comes from JSON, so every value is escaped before it is put into HTML. */
(function (root) {
  'use strict';
  var GC = root.GC, Q = GC.QBank, doc = root.document;
  var T = function () { return GC.t.apply(null, arguments); }, esc = GC.esc, I = function (n) { return GC.icon(n); };
  var sync = null;
  var filters = { 'class': '', subject: '', chapter: '', topic: '', difficulty: '', kind: '', count: '10' };
  var TYPE_LABEL = { mcq: 'MCQ', viva: 'Viva', practical: 'Practical', numerical: 'Numerical' };
  var DIFF_LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

  function engine() { return sync || (sync = GC.QSync.create()); }
  function lang() { return GC.settings.lang || 'en'; }
  function progress() { return Q.cleanProgress(GC.Store.get('qbprog', null)); }
  function saveProgress(p) { GC.Store.set('qbprog', p); }

  function load(language) {
    return engine().cached(language).then(function (c) {
      var seed = GC.QSeed || { questions: [], explanations: [], taxonomy: {} };
      var list = Q.merge(language, c.questions, seed.questions, Q.legacy(), c.retired);
      var expl = {};
      seed.explanations.forEach(function (x) { expl[x.questionId] = x.detail; });
      Object.keys(c.explanations).forEach(function (k) { expl[k] = c.explanations[k]; });
      return { language: language, list: list, expl: expl, tax: [seed.taxonomy, c.taxonomy || {}], version: c.bankVersion, checkedAt: c.checkedAt };
    });
  }
  /* display name of a class/subject/chapter/topic slug; unknown slugs are shown readably */
  function name(bank, group, id) {
    for (var i = bank.tax.length - 1; i >= 0; i--) {
      var g = bank.tax[i] && bank.tax[i][group], n = g && g[id];
      if (n) return n[bank.language] || n.en || id;
    }
    if (id === 'revision') return T('Revision');
    if (group === 'classes') return T('Class {0}', id);
    return String(id).replace(/-/g, ' ');
  }

  function view(h, arg, headHTML) {
    var language = lang(), bank = null;
    h.innerHTML = headHTML + '<div id="qbStatus" class="qb-status" aria-live="polite"></div><div id="qbMain"><p class="muted pad qb-loading">' + esc(T('Loading questions…')) + '</p></div>';
    var statusEl = h.querySelector('#qbStatus'), main = h.querySelector('#qbMain'), screen = 'setup';
    function alive() { return doc.body.contains(h); }

    /* ---- online/offline status with retry ---- */
    function status(state, kind, text, button) {
      statusEl.innerHTML = '<div class="alert ' + kind + '" role="status" data-state="' + state + '">' + esc(text) + (button ? ' <button class="btn small" data-qb="refresh">' + esc(T(button)) + '</button>' : '') + '</div>';
    }
    function showResult(r) {
      var fallback = bank && bank.version ? T('Using saved questions.') : T('Using built-in questions.');
      if (r.status === 'unconfigured') status(r.status, 'info', T('Online question bank is not set up. Using built-in questions.'));
      else if (r.status === 'offline') status(r.status, 'warn', T('You are offline.') + ' ' + fallback, 'Retry');
      else if (r.status === 'error') status(r.status, 'err', T('Could not update questions.') + ' ' + fallback, 'Retry');
      else if (r.status === 'cleared') status(r.status, 'info', T('Using built-in questions.'), 'Check for updates');
      else {
        var msg = r.status === 'updated' ? T('Questions updated.') : r.status === 'fresh' ? T('Using saved questions.') : T('Questions are up to date.');
        if (r.rejected || r.duplicates) msg += ' ' + T('{0} invalid and {1} duplicate entries were skipped.', r.rejected, r.duplicates);
        status(r.status, 'ok', msg, 'Check for updates');
      }
    }
    function update(force) {
      if (engine().configured()) status('loading', 'info', T('Checking for new questions…'));
      return engine().sync(language, { force: force }).then(function (r) {
        return load(language).then(function (b) {
          if (!alive()) return;
          bank = b; showResult(r);
          if (screen === 'setup') setup(); /* never replace a running quiz */
        });
      });
    }

    /* ---- setup screen ---- */
    function options(list, key, group, current) {
      var seen = [], i;
      for (i = 0; i < list.length; i++) if (seen.indexOf(list[i][key]) < 0) seen.push(list[i][key]);
      seen.sort(function (a, b) { return String(a).localeCompare(String(b), undefined, { numeric: true }); });
      return '<option value="">' + esc(T('All')) + '</option>' + seen.map(function (v) {
        var label = group ? name(bank, group, v) : T(DIFF_LABEL[v] || v);
        return '<option value="' + esc(v) + '"' + (v === current ? ' selected' : '') + '>' + esc(label) + '</option>';
      }).join('');
    }
    function currentPool(types) {
      var f = { types: types };
      ['class', 'subject', 'chapter', 'topic', 'difficulty'].forEach(function (k) { f[k] = filters[k]; });
      return Q.filter(bank.list, f);
    }
    function objectiveTypes() { return filters.kind && filters.kind !== 'viva' ? [filters.kind] : Q.OBJECTIVE; }
    function field(id, label, html) { return '<div class="field"><label for="' + id + '">' + esc(T(label)) + '</label><select id="' + id + '" data-f="' + id.slice(3) + '">' + html + '</select></div>'; }

    function setup() {
      screen = 'setup';
      /* drop a selection that no longer exists in the narrower list */
      var scope = bank.list, scopes = {};
      ['class', 'subject', 'chapter', 'topic'].forEach(function (k) {
        if (filters[k] && !scope.some(function (q) { return q[k] === filters[k]; })) filters[k] = '';
        scopes[k] = scope;
        if (filters[k]) scope = scope.filter(function (q) { return q[k] === filters[k]; });
      });
      var pool = currentPool(objectiveTypes()), viva = currentPool(['viva']), p = progress(), st = Q.stats(p);
      var mistakes = bank.list.filter(function (q) { return q.type !== 'viva' && st.mistakes.indexOf(Q.key(q)) >= 0; });
      var kinds = '<option value="">' + esc(T('All')) + '</option>' + Q.TYPES.map(function (t) { return '<option value="' + t + '"' + (t === filters.kind ? ' selected' : '') + '>' + esc(T(TYPE_LABEL[t])) + '</option>'; }).join('');
      var counts = ['5', '10', '20', '0'].map(function (n) { return '<option value="' + n + '"' + (n === filters.count ? ' selected' : '') + '>' + esc(n === '0' ? T('All') : n) + '</option>'; }).join('');
      var vivaOnly = filters.kind === 'viva';
      var chapters = Object.keys(st.chapters);
      main.innerHTML =
        '<form class="card inputs qb-filters" onsubmit="return false">' +
        field('qb_class', 'Class', options(scopes['class'], 'class', 'classes', filters['class'])) +
        field('qb_subject', 'Subject', options(scopes.subject, 'subject', 'subjects', filters.subject)) +
        field('qb_chapter', 'Chapter', options(scopes.chapter, 'chapter', 'chapters', filters.chapter)) +
        field('qb_topic', 'Topic', options(scopes.topic, 'topic', 'topics', filters.topic)) +
        field('qb_difficulty', 'Difficulty', options(bank.list, 'difficulty', null, filters.difficulty)) +
        field('qb_kind', 'Question type', kinds) +
        field('qb_count', 'Number of questions', counts) + '</form>' +
        '<p class="muted pad" id="qbCount" data-n="' + pool.length + '">' + esc(T('{0} quiz questions and {1} viva questions match.', pool.length, viva.length)) + '</p>' +
        (!bank.list.length || (!pool.length && !viva.length) ? '<div class="card center"><p>' + esc(T('No questions match these filters.')) + '</p><div class="btn-row"><button class="btn" data-qb="clearfilters">' + esc(T('Clear filters')) + '</button>' + (bank.language !== 'en' ? '<button class="btn" data-qb="english">' + esc(T('Use English questions')) + '</button>' : '') + '</div></div>' : '') +
        '<div class="btn-row">' +
        '<button class="btn primary" data-qb="random"' + (!pool.length || vivaOnly ? ' disabled' : '') + '>' + I('swap') + esc(T('Random quiz')) + '</button>' +
        '<button class="btn" data-qb="timed"' + (!pool.length || vivaOnly ? ' disabled' : '') + '>' + I('clock') + esc(T('Timed quiz')) + '</button>' +
        '<button class="btn" data-qb="chapter"' + (!pool.length || vivaOnly || !filters.chapter ? ' disabled' : '') + '>' + I('book') + esc(T('Chapter-wise quiz')) + '</button>' +
        '<button class="btn" data-qb="viva"' + (!viva.length || (filters.kind && !vivaOnly) ? ' disabled' : '') + '>' + I('help') + esc(T('Viva practice')) + '</button>' +
        '<button class="btn" data-qb="mistakes"' + (!mistakes.length ? ' disabled' : '') + '>' + I('flag') + esc(T('Review mistakes ({0})', mistakes.length)) + '</button></div>' +
        (!filters.chapter ? '<p class="hint">' + esc(T('Choose a chapter to start a chapter-wise quiz.')) + '</p>' : '') +
        '<section class="sect"><div class="sect-head"><h3>' + esc(T('Your progress')) + '</h3></div><article class="card" id="qbProgress">' +
        (st.questions ? '<p>' + esc(T('Quizzes finished: {0} · Best score: {1}%', st.sessions, st.best)) + '</p><p>' + esc(T('Answers: {0} · Accuracy: {1}%', st.answered, st.accuracy)) + '</p>' +
          chapters.map(function (c) { var x = st.chapters[c], pc = Math.round(x.ok / x.seen * 100); return '<div class="qb-bar"><span>' + esc(name(bank, 'chapters', c)) + '</span><progress max="100" value="' + pc + '">' + pc + '%</progress><small>' + pc + '% · ' + esc(T('{0} of {1} correct last time', x.mastered, x.questions)) + '</small></div>'; }).join('') +
          p.sessions.slice(0, 5).map(function (s) { return '<p class="muted qb-hist">' + esc(new Date(s.at).toLocaleDateString() + ' · ' + T(s.label) + ' · ' + s.correct + '/' + s.total) + '</p>'; }).join('')
          : '<p class="muted">' + esc(T('No practice yet. Your scores are stored only on this device.')) + '</p>') +
        '<div class="btn-row"><button class="btn small danger" data-qb="reset"' + (st.questions ? '' : ' disabled') + '>' + I('trash') + esc(T('Reset progress')) + '</button>' +
        '<button class="btn small" data-qb="clearcache">' + esc(T('Delete downloaded questions')) + '</button></div></article></section>';
    }

    /* ---- objective quiz (random, timed, chapter-wise, mistakes) ---- */
    function quiz(pool, label, o) {
      screen = 'quiz';
      var items = Q.buildQuiz(pool, { count: o.count, byTopic: o.byTopic }), answers = [], idx = 0, timed = !!o.timed, over = false, timer = null;
      var started = Date.now(), deadline = timed ? started + items.length * (GC.QBankConfig.secondsPerQuestion || 45) * 1000 : 0;
      function clock() { var s = Math.max(0, Math.ceil((deadline - Date.now()) / 1000)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
      function tick() {
        if (over || screen !== 'quiz' || !alive()) { clearInterval(timer); return; }
        var el = main.querySelector('#qbClock'); if (el) el.textContent = clock();
        if (Date.now() >= deadline) finish(true);
      }
      function draw() {
        var it = items[idx];
        main.innerHTML = '<div class="qb-top"><span class="muted">' + esc(T('Question {0} of {1}', idx + 1, items.length)) + '</span>' + (timed ? '<span class="badge warn" role="timer">' + esc(T('Time left')) + ' <b id="qbClock">' + clock() + '</b></span>' : '') + '</div>' +
          '<article class="card" data-qid="' + esc(it.q.id) + '"><p class="muted">' + esc(name(bank, 'chapters', it.q.chapter) + ' · ' + T(DIFF_LABEL[it.q.difficulty])) + '</p><h4>' + esc(it.q.question) + '</h4><div class="opts">' +
          it.order.map(function (orig, i) { return '<button class="opt" data-pick="' + i + '">' + esc(it.q.options[orig]) + '</button>'; }).join('') + '</div><div id="qbFb"></div></article>' +
          '<div class="btn-row"><button class="btn" data-qb="skip">' + esc(T('Skip')) + '</button><button class="btn" data-qb="quit">' + esc(T('Quit quiz')) + '</button></div>';
      }
      function next() { if (idx + 1 >= items.length) finish(false); else { idx++; draw(); } }
      function pick(i) {
        if (over || answers[idx] !== undefined) return;
        if (timed && Date.now() >= deadline) { finish(true); return; }
        var it = items[idx], ok = i === it.correct;
        answers[idx] = i;
        saveProgress(Q.recordAnswer(progress(), it.q, ok, Date.now()));
        if (timed) { next(); return; }
        main.querySelectorAll('.opt').forEach(function (b, j) { b.disabled = true; if (j === it.correct) b.classList.add('right'); else if (j === i) b.classList.add('wrong'); });
        main.querySelector('#qbFb').innerHTML = '<div class="alert ' + (ok ? 'ok' : 'err') + '" role="status"><b>' + esc(T(ok ? 'Correct!' : 'Incorrect')) + '</b> ' + esc(it.q.explanation) + '</div>' + more(it.q) +
          '<div class="btn-row"><button class="btn primary" data-qb="next">' + esc(T(idx + 1 >= items.length ? 'See score' : 'Next question')) + '</button></div>';
        var skip = main.querySelector('[data-qb="skip"]'); if (skip) skip.hidden = true;
      }
      function finish(timeUp) {
        if (over) return; over = true; clearInterval(timer); screen = 'result';
        var r = Q.score(items, answers);
        var p = Q.recordSession(progress(), { at: Date.now(), label: label, total: r.total, correct: r.correct, percent: r.percent, seconds: Math.round((Date.now() - started) / 1000), timed: timed });
        saveProgress(p);
        main.innerHTML = '<article class="card center" id="qbResult"><h3>' + esc(T(timeUp ? 'Time is up!' : 'Finished!')) + '</h3><p class="big">' + r.correct + ' / ' + r.total + ' (' + r.percent + '%)</p><p class="muted">' + esc(T('Wrong: {0} · Not answered: {1}', r.wrong, r.skipped)) + '</p>' +
          '<div class="btn-row"><button class="btn primary" data-qb="back">' + esc(T('Back to question bank')) + '</button></div></article>' +
          '<h3>' + esc(T('Review')) + '</h3>' + items.map(function (it, i) {
            var a = answers[i], ok = a === it.correct;
            return '<details class="card acc"' + (ok ? '' : ' open') + '><summary>' + (ok ? '✓ ' : '✗ ') + esc(it.q.question) + '</summary><div class="acc-body"><p><b>' + esc(T('Your answer')) + ':</b> ' + esc(a === undefined ? T('Not answered') : it.q.options[it.order[a]]) + '</p><p><b>' + esc(T('Correct answer')) + ':</b> ' + esc(it.q.options[it.q.correctAnswer]) + '</p><p>' + esc(it.q.explanation) + '</p>' + more(it.q) + '</div></details>';
          }).join('');
        root.scrollTo(0, 0);
      }
      ctl = { pick: pick, next: next, skip: next, quit: function () { over = true; clearInterval(timer); setup(); } };
      draw();
      if (timed) timer = setInterval(tick, 500);
    }
    function more(q) {
      var d = bank.expl[q.id];
      return d ? '<details class="qb-more"><summary>' + esc(T('More detail')) + '</summary><p>' + esc(d) + '</p></details>' : '';
    }

    /* ---- viva: show the model answer, then self-assess ---- */
    function vivaRun(pool, count) {
      screen = 'viva';
      var items = Q.shuffle(pool); if (count > 0) items = items.slice(0, count);
      var idx = 0, knew = 0;
      function draw() {
        if (idx >= items.length) {
          screen = 'result';
          main.innerHTML = '<article class="card center"><h3>' + esc(T('Finished!')) + '</h3><p class="big">' + knew + ' / ' + items.length + '</p><p class="muted">' + esc(T('Self-assessed. Viva answers are not counted in quiz accuracy.')) + '</p><div class="btn-row"><button class="btn primary" data-qb="back">' + esc(T('Back to question bank')) + '</button></div></article>';
          return;
        }
        var q = items[idx];
        main.innerHTML = '<p class="muted">' + esc(T('Question {0} of {1}', idx + 1, items.length)) + '</p><article class="card" data-qid="' + esc(q.id) + '"><h4>' + esc(q.question) + '</h4><div id="qbFb"><div class="btn-row"><button class="btn primary" data-qb="show">' + esc(T('Show answer')) + '</button></div></div></article><div class="btn-row"><button class="btn" data-qb="quit">' + esc(T('Quit quiz')) + '</button></div>';
      }
      function mark(ok) { saveProgress(Q.recordAnswer(progress(), items[idx], ok, Date.now(), true)); if (ok) knew++; idx++; draw(); }
      ctl = {
        show: function () {
          var q = items[idx];
          main.querySelector('#qbFb').innerHTML = '<div class="alert info"><b>' + esc(T('Model answer')) + ':</b> ' + esc(q.correctAnswer) + '</div>' + (q.explanation !== q.correctAnswer ? '<p>' + esc(q.explanation) + '</p>' : '') + more(q) +
            '<div class="btn-row"><button class="btn primary" data-qb="knew">' + esc(T('I knew it')) + '</button><button class="btn" data-qb="revise">' + esc(T('Revise again')) + '</button></div>';
        },
        knew: function () { mark(true); }, revise: function () { mark(false); }, quit: setup
      };
      draw();
    }

    var ctl = {};
    function count() { return +filters.count || 0; }
    var actions = {
      refresh: function () { update(true); },
      random: function () { quiz(currentPool(objectiveTypes()), 'Random quiz', { count: count() }); },
      timed: function () { quiz(currentPool(objectiveTypes()), 'Timed quiz', { count: count(), timed: true }); },
      chapter: function () { quiz(currentPool(objectiveTypes()), 'Chapter-wise quiz', { count: count(), byTopic: true }); },
      mistakes: function () { var m = progress(), s = Q.stats(m).mistakes; quiz(bank.list.filter(function (q) { return q.type !== 'viva' && s.indexOf(Q.key(q)) >= 0; }), 'Mistake review', { count: count() }); },
      viva: function () { vivaRun(currentPool(['viva']), count()); },
      back: function () { setup(); root.scrollTo(0, 0); },
      clearfilters: function () { ['class', 'subject', 'chapter', 'topic', 'difficulty', 'kind'].forEach(function (k) { filters[k] = ''; }); setup(); },
      english: function () { language = 'en'; update(false); },
      reset: function () { if (root.confirm(T('Reset all progress?'))) { saveProgress(Q.emptyProgress()); setup(); } },
      clearcache: function () {
        if (!root.confirm(T('Delete all items?'))) return;
        engine().clear().then(function () { return load(language); }).then(function (b) { bank = b; setup(); showResult({ status: engine().configured() ? 'cleared' : 'unconfigured' }); GC.UI.toast(T('Cleared')); });
      }
    };
    h.addEventListener('click', function (e) {
      var pickBtn = e.target.closest('[data-pick]');
      if (pickBtn) { if (ctl.pick) ctl.pick(+pickBtn.getAttribute('data-pick')); return; }
      var b = e.target.closest('[data-qb]'); if (!b || b.disabled) return;
      var a = b.getAttribute('data-qb');
      if (screen !== 'setup' && ctl[a]) ctl[a](); else if (actions[a] && bank) actions[a]();
    });
    h.addEventListener('change', function (e) {
      var k = e.target.getAttribute && e.target.getAttribute('data-f'); if (!k) return;
      filters[k] = e.target.value; setup();
      var again = main.querySelector('[data-f="' + k + '"]'); if (again) again.focus(); /* keep keyboard position */
    });

    /* cached and built-in questions first; the network never blocks practice */
    load(language).then(function (b) {
      if (!alive()) return;
      bank = b; setup();
      return update(false);
    }).catch(function (e) {
      if (root.console) console.error(e);
      if (!alive()) return;
      main.innerHTML = '<div class="alert err" role="alert">' + esc(T('Could not load questions.')) + '</div><div class="btn-row"><button class="btn primary" data-go="bank">' + esc(T('Retry')) + '</button></div>';
    });
  }

  GC.QBankUI = { view: view, load: load };
})(typeof window !== 'undefined' ? window : globalThis);
