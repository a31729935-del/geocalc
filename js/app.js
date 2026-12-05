/* GeoCalc – application shell: router, dashboard, category lists, Class 12 section, history, settings */
(function (root) {
  'use strict';
  var GC = root.GC, Store = GC.Store, UI = GC.UI, L = GC.Learn;
  var T = function () { return GC.t.apply(null, arguments); }, esc = GC.esc, I = function (n, c) { return GC.icon(n, c); };
  var doc = root.document, view = doc.getElementById('view'), navEl = doc.getElementById('nav');
  var ALLCATS = GC.CATS.concat(GC.C12CATS);
  var current = { name: '', arg: '', sub: '' };

  /* ---------------- helpers ---------------- */
  function catTitle(id) { var c = ALLCATS.filter(function (x) { return x.id === id; })[0]; return c ? c.title : id; }
  function calcsIn(id) { return GC.calcs.filter(function (c) { return c.cats.indexOf(id) >= 0; }); }
  function go(r) { root.location.hash = '#/' + r; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function locale() { return { en: 'en-IN', bn: 'bn-IN', hi: 'hi-IN' }[GC.settings.lang] || 'en-IN'; }
  function when(ts) { try { return new Date(ts).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return new Date(ts).toLocaleString(); } }
  function mount(html) {
    view.innerHTML = ''; var h = doc.createElement('div'); h.className = 'page'; if (html != null) h.innerHTML = html; view.appendChild(h); return h;
  }
  function head(title, o) {
    o = o || {};
    return '<div class="page-head">' + (o.noBack ? '' : '<button class="icon-btn" data-nav="back" aria-label="' + esc(T('Back')) + '">' + I('back') + '</button>') + '<h2>' + esc(T(title)) + '</h2>' + (o.right || '') + '</div>';
  }
  function calcItem(c) {
    var fav = Store.isFav(c.id), tags = '';
    if (c.geo) tags += ' <span class="tag">' + esc(T('Location optional')) + '</span>';
    if (c.chart) tags += ' <span class="tag">' + esc(T('Graph')) + '</span>';
    return '<div class="item"><button class="item-main" data-calc="' + c.id + '"><span class="ic-wrap">' + I(c.icon || 'calc') + '</span><span class="txt"><b>' + esc(T(c.title)) + '</b><small>' + esc(T(catTitle(c.cats[0]))) + tags + '</small></span>' + I('chev', 'chev') + '</button>' +
      '<button class="icon-btn star' + (fav ? ' on' : '') + '" data-fav="' + c.id + '" aria-pressed="' + fav + '" aria-label="' + esc(T('Favorite')) + '">' + I('star') + '</button></div>';
  }
  function calcList(list, emptyMsg) {
    return list.length ? '<div class="list">' + list.map(calcItem).join('') + '</div>' : '<p class="muted pad">' + esc(T(emptyMsg || 'Nothing here yet')) + '</p>';
  }
  function section(title, body, right) { return '<section class="sect"><div class="sect-head"><h3>' + esc(T(title)) + '</h3>' + (right || '') + '</div>' + body + '</section>'; }

  /* ---------------- search ---------------- */
  function norm(s) { return String(s || '').toLowerCase(); }
  function search(q) {
    q = norm(q).trim(); if (!q) return [];
    var words = q.split(/\s+/), out = [];
    GC.calcs.forEach(function (c) {
      var title = norm(T(c.title)) + ' ' + norm(c.title), al = norm((c.aliases || []).map(function (a) { return T(a) + ' ' + a; }).join(' ')), ds = norm(T(c.desc)), ct = norm(T(catTitle(c.cats[0])));
      var score = 0, all = true;
      words.forEach(function (w) {
        if (title.indexOf(w) === 0) score += 6; else if (title.indexOf(w) >= 0) score += 4; else if (al.indexOf(w) >= 0) score += 3; else if (ct.indexOf(w) >= 0) score += 2; else if (ds.indexOf(w) >= 0) score += 1; else all = false;
      });
      if (all && score) out.push([score, c]);
    });
    out.sort(function (a, b) { return b[0] - a[0]; });
    return out.map(function (x) { return x[1]; }).slice(0, 40);
  }

  /* ---------------- quick converter ---------------- */
  var QC = ['length', 'area', 'speed', 'temp', 'pressure', 'angle', 'rain', 'time'], QDEF = { length: ['km', 'mi'], area: ['ha', 'acre'], speed: ['kn', 'kmh'], temp: ['C', 'F'], pressure: ['hPa', 'atm'], angle: ['deg', 'arcmin'], rain: ['mm', 'in'], time: ['h', 'min'] };
  function quickConv(box) {
    var st = Store.get('qc', { cat: 'length', v: '1', f: 'km', t: 'mi' });
    box.innerHTML = '<h3>' + I('swap') + esc(T('Quick Unit Converter')) + '</h3><div class="chips" id="qcCats">' + QC.map(function (k) { return '<button class="chip' + (k === st.cat ? ' on' : '') + '" data-qc="' + k + '">' + esc(T(GC.Conv.cats[k].label)) + '</button>'; }).join('') + '</div>' +
      '<div class="qc-row"><input id="qcv" type="text" inputmode="decimal" autocomplete="off" aria-label="' + esc(T('Value')) + '" value="' + esc(st.v) + '"><select id="qcf" aria-label="' + esc(T('From')) + '"></select><button class="icon-btn" id="qcs" aria-label="' + esc(T('Swap units')) + '">' + I('swap') + '</button><select id="qct" aria-label="' + esc(T('To')) + '"></select></div><div class="qc-out" id="qco" aria-live="polite"></div>';
    var $v = box.querySelector('#qcv'), $f = box.querySelector('#qcf'), $t = box.querySelector('#qct'), $o = box.querySelector('#qco');
    function fillUnits() {
      var o = GC.Conv.opts(st.cat).map(function (u) { return '<option value="' + u[0] + '">' + esc(u[1]) + '</option>'; }).join(''); $f.innerHTML = o; $t.innerHTML = o;
      var ok = GC.Conv.opts(st.cat).some(function (u) { return u[0] === st.f; }), ok2 = GC.Conv.opts(st.cat).some(function (u) { return u[0] === st.t; });
      $f.value = ok ? st.f : QDEF[st.cat][0]; $t.value = ok2 && st.t !== st.f ? st.t : QDEF[st.cat][1]; st.f = $f.value; st.t = $t.value;
    }
    function calc() {
      st.v = $v.value; st.f = $f.value; st.t = $t.value; Store.set('qc', st);
      if ($v.value.trim() === '') { $o.textContent = '—'; return; }
      var n = GC.Engine.parseNum($v.value); if (isNaN(n)) { $o.textContent = T('Please enter a valid number'); return; }
      try { var r = GC.Conv.convert(st.cat, st.f, st.t, n); $o.innerHTML = '<span>' + esc(GC.fmt(n) + ' ' + GC.Conv.label(st.cat, st.f)) + ' =</span> <b>' + esc(GC.fmt(r) + ' ' + GC.Conv.label(st.cat, st.t)) + '</b>'; }
      catch (e) { $o.textContent = T('Temperature is below absolute zero'); }
    }
    fillUnits(); calc();
    box.addEventListener('input', calc); box.addEventListener('change', calc);
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-qc]'); if (b) { st.cat = b.getAttribute('data-qc'); box.querySelectorAll('[data-qc]').forEach(function (x) { x.classList.toggle('on', x === b); }); st.f = QDEF[st.cat][0]; st.t = QDEF[st.cat][1]; fillUnits(); calc(); return; }
      if (e.target.closest('#qcs')) { var a = $f.value; $f.value = $t.value; $t.value = a; calc(); }
    });
  }

  /* ---------------- views ---------------- */
  var LOGO = '<svg viewBox="0 0 48 48" class="logo" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#14b8a6"/><stop offset="1" stop-color="#0369a1"/></linearGradient></defs><rect width="48" height="48" rx="12" fill="url(#lg)"/><circle cx="24" cy="24" r="12" fill="none" stroke="#fff" stroke-width="2.4"/><path d="M12 24h24M24 12c5 4 5 20 0 24M24 12c-5 4-5 20 0 24" fill="none" stroke="#fff" stroke-width="2"/></svg>';

  function viewHome() {
    var h = mount('<div class="brand">' + LOGO + '<div><h1>GeoCalc</h1><p>' + esc(T('Geography Calculator & Class 12 Learning')) + '</p></div></div>' +
      '<div class="search">' + I('search') + '<input id="q" type="search" enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder="' + esc(T('Search calculators…')) + '" aria-label="' + esc(T('Search calculators…')) + '"></div>' +
      '<div id="results" hidden></div><div id="homeBody"></div>');
    var body = h.querySelector('#homeBody'), res = h.querySelector('#results'), q = h.querySelector('#q');
    var rec = Store.recents().map(function (id) { return GC.calcMap[id]; }).filter(Boolean).slice(0, 5), fav = Store.favorites().map(function (id) { return GC.calcMap[id]; }).filter(Boolean).slice(0, 5), hist = Store.history().slice(0, 3);
    body.innerHTML =
      '<div class="hero-row"><button class="hero sci" data-go="sci"><span class="ic-wrap lg">' + I('calc') + '</span><span class="txt"><b>' + esc(T('Scientific Calculator')) + '</b><small>' + esc(T('Trig, logs, powers, memory, history')) + '</small></span></button>' +
      '<button class="hero c12" data-go="c12"><span class="ic-wrap lg">' + I('book') + '</span><span class="txt"><b>' + esc(T('Class 12 Geography')) + '</b><small>' + esc(T('Board exam & practical calculators')) + '</small></span></button></div>' +
      section('Geography Calculators', '<div class="grid">' + GC.CATS.map(function (c) { return '<button class="cat-card" data-go="cat/' + c.id + '"><span class="ic-wrap">' + I(c.icon) + '</span><b>' + esc(T(c.title)) + '</b><small>' + calcsIn(c.id).length + ' ' + esc(T('calculators')) + '</small></button>'; }).join('') + '</div>') +
      '<section class="card qc" id="qcBox"></section>' +
      (rec.length ? section('Recently Used', calcList(rec)) : '') +
      (fav.length ? section('Favorite Calculators', calcList(fav), '<button class="link" data-go="favorites">' + esc(T('See all')) + '</button>') : '') +
      (hist.length ? section('Recent Calculations', '<div class="list">' + hist.map(function (x) { return '<div class="hist-mini"><b>' + esc(T(x.title || 'Scientific Calculator')) + '</b><span>' + esc(x.summary || x.text) + '</span></div>'; }).join('') + '</div>', '<button class="link" data-go="history">' + esc(T('See all')) + '</button>') : '') +
      '<div class="quick-links"><button class="chip lg" data-go="bank">' + I('target') + esc(T('Question Bank & Quizzes')) + '</button><button class="chip lg" data-go="formulas">' + I('sigma') + esc(T('Formula Reference')) + '</button><button class="chip lg" data-go="glossary">' + I('book') + esc(T('Geography Glossary')) + '</button><button class="chip lg" data-go="favorites">' + I('star') + esc(T('Favorite Calculators')) + '</button><button class="chip lg" data-go="settings">' + I('settings') + esc(T('Settings')) + '</button></div>';
    quickConv(body.querySelector('#qcBox'));
    q.addEventListener('input', function () {
      var s = q.value.trim(); if (!s) { res.hidden = true; body.hidden = false; return; }
      var r = search(s); body.hidden = true; res.hidden = false; res.innerHTML = '<p class="muted pad">' + esc(T('{0} results', r.length)) + '</p>' + calcList(r, 'No calculators found');
    });
    q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var r = search(q.value); if (r[0]) go('calc/' + r[0].id); q.blur(); } });
  }

  function viewCat(id) {
    var list = calcsIn(id);
    if (!list.length) { return mount(head('Not found') + '<p class="muted pad">' + esc(T('Nothing here yet')) + '</p>'); }
    var h = mount(head(catTitle(id)) + '<p class="muted pad">' + list.length + ' ' + esc(T('calculators')) + '</p>' + (list.length > 8 ? '<div class="search">' + I('search') + '<input id="cf" type="search" placeholder="' + esc(T('Search calculators…')) + '" autocomplete="off"></div>' : '') + '<div id="catList">' + calcList(list) + '</div>');
    var cf = h.querySelector('#cf');
    if (cf) cf.addEventListener('input', function () { var s = norm(cf.value).trim(); h.querySelector('#catList').innerHTML = calcList(s ? list.filter(function (c) { return (norm(T(c.title)) + norm(c.title) + norm((c.aliases || []).join(' '))).indexOf(s) >= 0; }) : list, 'No calculators found'); });
  }

  function viewCalc(id) {
    var c = GC.calcMap[id]; if (!c) { mount(head('Not found') + '<p class="muted pad">' + esc(T('Calculator not found')) + '</p>'); return; }
    var h = mount(null); UI.renderCalc(h, c);
  }

  function viewSci() {
    var h = mount(head('Scientific Calculator')); var box = doc.createElement('div'); h.appendChild(box); GC.Sci.mount(box);
  }

  function viewFav() {
    var list = Store.favorites().map(function (id) { return GC.calcMap[id]; }).filter(Boolean);
    mount(head('Favorite Calculators') + calcList(list, 'No favorites yet. Tap the star on any calculator.'));
  }

  /* ---- history & saved ---- */
  function viewHistory(tab) {
    tab = tab === 'saved' ? 'saved' : 'history';
    var items = tab === 'saved' ? Store.saved() : Store.history();
    var h = mount(head('History') + '<div class="seg" role="tablist"><button data-go="history" class="' + (tab === 'history' ? 'on' : '') + '">' + esc(T('Calculation History')) + '</button><button data-go="history/saved" class="' + (tab === 'saved' ? 'on' : '') + '">' + esc(T('Saved Results')) + '</button></div>' +
      (items.length ? '<div class="btn-row"><button class="btn danger" data-clear="' + tab + '">' + I('trash') + esc(T(tab === 'saved' ? 'Clear Saved' : 'Clear History')) + '</button></div>' : '') +
      (items.length ? '<div class="list">' + items.map(function (x) {
        return '<article class="card hist" data-id="' + x.id + '"><div class="hist-top"><b>' + esc(T(x.title || (x.type === 'sci' ? 'Scientific Calculator' : ''))) + '</b><small>' + esc(when(x.ts)) + '</small></div><pre class="hist-text">' + esc(x.summary && tab === 'history' ? x.summary : x.text) + '</pre><div class="btn-row">' +
          '<button class="btn small" data-h="copy">' + I('copy') + esc(T('Copy')) + '</button><button class="btn small" data-h="share">' + I('share') + esc(T('Share')) + '</button>' + (x.id && x.type === 'calc' && GC.calcMap[x.id] ? '<button class="btn small" data-h="open">' + I('calc') + esc(T('Open')) + '</button>' : '') + (tab === 'history' ? '<button class="btn small" data-h="save">' + I('save') + esc(T('Save')) + '</button>' : '') + '<button class="btn small danger" data-h="del">' + I('trash') + esc(T('Delete')) + '</button></div></article>';
      }).join('') + '</div>' : '<p class="muted pad">' + esc(T(tab === 'saved' ? 'No saved results yet' : 'No history yet')) + '</p>'));
    h.addEventListener('click', function (e) {
      var cl = e.target.closest('[data-clear]');
      if (cl) { if (root.confirm(T('Delete all items?'))) { if (tab === 'saved') Store.clearSaved(); else Store.clearHistory(); UI.toast(T('Cleared')); viewHistory(tab); } return; }
      var b = e.target.closest('[data-h]'); if (!b) return; var card = b.closest('[data-id]'), id = card.getAttribute('data-id'), x = items.filter(function (i) { return i.id === id; })[0]; if (!x) return;
      var a = b.getAttribute('data-h');
      if (a === 'copy') UI.copy(x.text); else if (a === 'share') UI.share(T(x.title || 'GeoCalc'), x.text);
      else if (a === 'open') go('calc/' + x.id);
      else if (a === 'save') { Store.addSaved({ type: x.type, id: x.id, title: x.title, summary: x.summary, text: x.text }); UI.toast(T('Saved')); }
      else if (a === 'del') { if (tab === 'saved') Store.deleteSaved(id); else Store.deleteHistory(id); viewHistory(tab); }
    });
  }

  /* ---- formula reference ---- */
  function viewFormulas() {
    var h = mount(head('Formula Reference') + '<div class="search">' + I('search') + '<input id="ff" type="search" placeholder="' + esc(T('Search formulas…')) + '" autocomplete="off"></div><div id="fl"></div>');
    function draw(s) {
      s = norm(s).trim(); var groups = {}, order = [];
      L.formulas.forEach(function (f) {
        if (s && (norm(T(f.n)) + norm(f.n) + norm(f.f) + norm(T(f.g))).indexOf(s) < 0) return;
        if (!groups[f.g]) { groups[f.g] = []; order.push(f.g); } groups[f.g].push(f);
      });
      h.querySelector('#fl').innerHTML = order.length ? order.map(function (g) {
        return '<section class="sect"><div class="sect-head"><h3>' + esc(T(g)) + '</h3></div>' + groups[g].map(function (f) {
          return '<article class="card fcard"><b>' + esc(T(f.n)) + '</b><code class="formula-text">' + esc(f.f) + '</code><small>' + esc(T(f.v)) + '</small>' + (GC.calcMap[f.c] ? '<button class="btn small" data-calc="' + f.c + '">' + I('calc') + esc(T('Open calculator')) + '</button>' : '') + '</article>';
        }).join('') + '</section>';
      }).join('') : '<p class="muted pad">' + esc(T('Nothing found')) + '</p>';
    }
    draw(''); h.querySelector('#ff').addEventListener('input', function (e) { draw(e.target.value); });
  }

  function viewGlossary() {
    var terms = L.glossary.slice().sort(function (a, b) { return T(a.t).localeCompare(T(b.t), GC.settings.lang); });
    var h = mount(head('Geography Glossary') + '<div class="search">' + I('search') + '<input id="gf" type="search" placeholder="' + esc(T('Search terms…')) + '" autocomplete="off"></div><div id="gl"></div>');
    function draw(s) {
      s = norm(s).trim();
      var r = terms.filter(function (x) { return !s || (norm(T(x.t)) + norm(x.t) + norm(T(x.d))).indexOf(s) >= 0; });
      h.querySelector('#gl').innerHTML = r.length ? '<div class="list">' + r.map(function (x) { return '<article class="card gl"><b>' + esc(T(x.t)) + '</b><p>' + esc(T(x.d)) + '</p></article>'; }).join('') + '</div>' : '<p class="muted pad">' + esc(T('Nothing found')) + '</p>';
    }
    draw(''); h.querySelector('#gf').addEventListener('input', function (e) { draw(e.target.value); });
  }

  /* ---------------- Class 12 section ---------------- */
  var C12S = [['formulas', 'sigma', 'Important Geography Formulas'], ['examples', 'book', 'Formula-Based Numerical Examples'], ['practice', 'target', 'Numerical Practice'], ['mcq', 'list', 'MCQ Practice'], ['bank', 'target', 'Question Bank & Quizzes'], ['viva', 'help', 'Viva Preparation'], ['notes', 'edit', 'Short Notes'], ['guide', 'map', 'Practical Geography Guide'], ['chapters', 'flag', 'Chapter-Wise Calculator Suggestions'], ['revision', 'check', 'Exam Revision'], ['gis', 'layers', 'GIS: Calculators vs Software']];
  function viewC12Hub() {
    mount(head('Class 12 Geography – Board Exam & Practical Calculator', { noBack: false }) + '<p class="note pad">' + esc(T(L.SYLLABUS)) + '</p>' +
      section('Calculators', '<div class="grid">' + GC.C12CATS.map(function (c) { return '<button class="cat-card" data-go="cat/' + c.id + '"><span class="ic-wrap">' + I(c.icon) + '</span><b>' + esc(T(c.title)) + '</b><small>' + calcsIn(c.id).length + ' ' + esc(T('calculators')) + '</small></button>'; }).join('') + '</div>') +
      section('Learn & Practise', '<div class="list">' + C12S.map(function (s) { return '<div class="item"><button class="item-main" data-go="' + (s[0] === 'bank' ? 'bank' : 'c12/' + s[0]) + '"><span class="ic-wrap">' + I(s[1]) + '</span><span class="txt"><b>' + esc(T(s[2])) + '</b></span>' + I('chev', 'chev') + '</button></div>'; }).join('') + '</div>'));
  }

  function exampleHTML(x) {
    return '<article class="card ex"><h4>' + esc(T(x.title)) + '</h4>' +
      '<p><span class="lbl">' + esc(T('Question')) + '</span>' + esc(x.q) + '</p>' +
      '<div><span class="lbl">' + esc(T('Given Data')) + '</span><ul>' + x.given.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul></div>' +
      '<p><span class="lbl">' + esc(T('Formula')) + '</span><code class="formula-text">' + esc(x.formula) + '</code></p>' +
      '<div><span class="lbl">' + esc(T('Calculation Steps')) + '</span><ol>' + x.steps.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ol></div>' +
      '<p><span class="lbl">' + esc(T('Final Answer')) + '</span><b class="ans">' + esc(x.ans) + '</b></p><p><span class="lbl">' + esc(T('Unit')) + '</span>' + esc(T(x.unit)) + '</p>' +
      '<p><span class="lbl">' + esc(T('Short Explanation')) + '</span>' + esc(x.expl) + '</p>' + (GC.calcMap[x.calc] ? '<div class="btn-row"><button class="btn small" data-calc="' + x.calc + '">' + I('calc') + esc(T('Open calculator')) + '</button><button class="btn small" data-newex="' + x.id + '">' + I('swap') + esc(T('New example')) + '</button></div>' : '') + '</article>';
  }
  function viewExamples() {
    var h = mount(head('Formula-Based Numerical Examples') + '<p class="muted pad">' + esc(T('Every example shows: question, given data, formula, steps, final answer, unit and explanation. Tap “New example” for different numbers.')) + '</p><div class="list">' + L.gens.map(function (g) { return '<details class="card acc" data-g="' + g.id + '"><summary>' + esc(T(g.title)) + '</summary><div class="acc-body">' + exampleHTML(L.example(g, 7)) + '</div></details>'; }).join('') + '</div>');
    h.addEventListener('click', function (e) {
      var b = e.target.closest('[data-newex]'); if (!b) return; var g = L.gens.filter(function (x) { return x.id === b.getAttribute('data-newex'); })[0]; if (!g) return;
      b.closest('.acc-body').innerHTML = exampleHTML(L.random(g));
    });
  }

  function viewPractice() {
    var st = Store.quiz(), h = mount(head('Numerical Practice') + '<div id="np"></div>'), box = h.querySelector('#np'), cur = null;
    function next() {
      var g = L.gens[Math.floor(Math.random() * L.gens.length)]; cur = L.random(g); var sc = Store.quiz().num || { ok: 0, n: 0 };
      box.innerHTML = '<p class="muted">' + esc(T('Score: {0} / {1}', sc.ok, sc.n)) + '</p><article class="card ex"><h4>' + esc(T(cur.title)) + '</h4><p>' + esc(cur.q) + '</p><form id="npf" novalidate><div class="field"><label for="npa">' + esc(T('Your answer')) + ' (' + esc(T(cur.unit)) + ')</label><input id="npa" type="text" inputmode="decimal" autocomplete="off"></div><div class="btn-row"><button class="btn primary" type="submit">' + esc(T('Check answer')) + '</button><button class="btn" type="button" id="npshow">' + esc(T('Show solution')) + '</button><button class="btn" type="button" id="npskip">' + esc(T('Skip')) + '</button></div></form><div id="npres"></div></article>';
      var f = box.querySelector('#npf'), res = box.querySelector('#npres');
      function reveal(ok) { res.innerHTML = (ok == null ? '' : '<div class="alert ' + (ok ? 'ok' : 'err') + '" role="status">' + esc(T(ok ? 'Correct!' : 'Not quite. The correct answer is {0}', cur.ans + ' ' + T(cur.unit))) + '</div>') + exampleHTML(cur).replace(/<div class="btn-row">.*<\/div>/, '') + '<div class="btn-row"><button class="btn primary" id="npnext">' + esc(T('Next question')) + '</button></div>'; res.querySelector('#npnext').addEventListener('click', next); }
      f.addEventListener('submit', function (ev) {
        ev.preventDefault(); var v = GC.Engine.parseNum(box.querySelector('#npa').value);
        if (isNaN(v)) { res.innerHTML = '<div class="alert err" role="alert">' + esc(T('Please enter a valid number')) + '</div>'; return; }
        var ok = Math.abs(v - cur.val) <= Math.max(Math.abs(cur.val) * 0.01, 0.01), q = Store.quiz(); q.num = q.num || { ok: 0, n: 0 }; q.num.n++; if (ok) q.num.ok++; Store.setQuiz(q); reveal(ok);
        box.querySelector('p.muted').textContent = T('Score: {0} / {1}', q.num.ok, q.num.n); f.querySelector('.btn.primary').disabled = true;
      });
      box.querySelector('#npshow').addEventListener('click', function () { reveal(null); });
      box.querySelector('#npskip').addEventListener('click', next);
    }
    next();
  }

  function viewMCQ() {
    var h = mount(head('MCQ Practice') + '<div id="mq"></div>'), box = h.querySelector('#mq'), N = 10;
    function start() {
      var order = shuffle(L.mcq.map(function (_, i) { return i; })).slice(0, N), idx = 0, score = 0;
      function draw() {
        if (idx >= order.length) {
          var q = Store.quiz(), pct = Math.round(score / order.length * 100); q.total = (q.total || 0) + 1; q.best = Math.max(q.best || 0, pct); Store.setQuiz(q);
          box.innerHTML = '<article class="card center"><h3>' + esc(T('Finished!')) + '</h3><p class="big">' + score + ' / ' + order.length + ' (' + pct + '%)</p><p class="muted">' + esc(T('Best score: {0}%', q.best)) + '</p><div class="btn-row"><button class="btn primary" id="again">' + esc(T('Try again')) + '</button></div></article>'; box.querySelector('#again').addEventListener('click', start); return;
        }
        var m = L.mcq[order[idx]];
        box.innerHTML = '<p class="muted">' + esc(T('Question {0} of {1}', idx + 1, order.length)) + '</p><article class="card"><h4>' + esc(T(m.q)) + '</h4><div class="opts">' + m.o.map(function (o, i) { return '<button class="opt" data-o="' + i + '">' + esc(T(o)) + '</button>'; }).join('') + '</div><div id="fb"></div></article>';
        box.querySelector('.opts').addEventListener('click', function (e) {
          var b = e.target.closest('[data-o]'); if (!b || box.querySelector('.opts').classList.contains('done')) return; var pick = +b.getAttribute('data-o'); box.querySelector('.opts').classList.add('done');
          box.querySelectorAll('.opt').forEach(function (x, i) { x.disabled = true; if (i === m.a) x.classList.add('right'); else if (i === pick) x.classList.add('wrong'); });
          if (pick === m.a) score++;
          box.querySelector('#fb').innerHTML = '<div class="alert ' + (pick === m.a ? 'ok' : 'err') + '" role="status"><b>' + esc(T(pick === m.a ? 'Correct!' : 'Incorrect')) + '</b> ' + esc(T(m.e)) + '</div><div class="btn-row"><button class="btn primary" id="nx">' + esc(T(idx + 1 >= order.length ? 'See score' : 'Next question')) + '</button></div>';
          box.querySelector('#nx').addEventListener('click', function () { idx++; draw(); });
        });
      }
      draw();
    }
    var q = Store.quiz(); box.innerHTML = '<article class="card center"><h3>' + esc(T('MCQ Practice')) + '</h3><p class="muted">' + esc(T('{0} questions in the bank. Each round has {1} random questions.', L.mcq.length, N)) + '</p>' + (q.best ? '<p>' + esc(T('Best score: {0}%', q.best)) + '</p>' : '') + '<div class="btn-row"><button class="btn primary" id="go">' + esc(T('Start')) + '</button></div></article>';
    box.querySelector('#go').addEventListener('click', start);
  }

  function viewViva() { mount(head('Viva Preparation') + '<div class="list">' + L.viva.map(function (v) { return '<details class="card acc"><summary>' + esc(T(v.q)) + '</summary><div class="acc-body"><p>' + esc(T(v.a)) + '</p></div></details>'; }).join('') + '</div>'); }
  function bullets(a) { return '<ul>' + a.map(function (x) { return '<li>' + esc(T(x)) + '</li>'; }).join('') + '</ul>'; }
  function viewNotes() { mount(head('Short Notes') + '<div class="list">' + L.notes.map(function (v) { return '<details class="card acc"><summary>' + esc(T(v.t)) + '</summary><div class="acc-body">' + bullets(v.p) + '</div></details>'; }).join('') + '</div>'); }
  function viewGuide() { mount(head('Practical Geography Guide') + '<div class="list">' + L.guide.map(function (v) { return '<details class="card acc"><summary>' + esc(T(v.t)) + '</summary><div class="acc-body">' + bullets(v.p) + '</div></details>'; }).join('') + '</div>'); }
  function viewChapters() {
    mount(head('Chapter-Wise Calculator Suggestions') + '<p class="note pad">' + esc(T(L.SYLLABUS)) + '</p><div class="list">' + L.chapters.map(function (c) {
      return '<article class="card"><small class="muted">' + esc(T(c.b)) + '</small><h4>' + esc(T(c.c)) + '</h4><div class="chips">' + c.calcs.filter(function (id) { return GC.calcMap[id]; }).map(function (id) { return '<button class="chip" data-calc="' + id + '">' + esc(T(GC.calcMap[id].title)) + '</button>'; }).join('') + '</div></article>';
    }).join('') + '</div>');
  }
  function viewGIS() {
    mount(head('GIS: Calculators vs Software') + '<p class="note pad">' + esc(T('GeoCalc performs the mathematics of GIS. Drawing, overlaying or analysing real spatial datasets needs GIS software.')) + '</p><div class="list">' + L.gis.map(function (g) {
      var math = /^Mathematical/.test(g.k);
      return '<article class="card"><b>' + esc(T(g.t)) + '</b><p><span class="badge ' + (math ? 'ok' : 'warn') + '">' + esc(T(g.k)) + '</span></p><p>' + esc(T(g.d)) + '</p></article>';
    }).join('') + '</div><div class="btn-row"><button class="btn primary" data-go="cat/c12gis">' + I('layers') + esc(T('Spatial Information Technology (GIS)')) + '</button></div>');
  }
  function viewRevision() {
    var h = mount(head('Exam Revision') + '<p class="muted pad">' + esc(T('Last-minute checklist: formulas, key terms and quick practice.')) + '</p>' +
      '<div class="btn-row"><button class="btn primary" data-go="c12/mcq">' + I('list') + esc(T('MCQ Practice')) + '</button><button class="btn" data-go="c12/practice">' + I('target') + esc(T('Numerical Practice')) + '</button><button class="btn" data-go="c12/viva">' + I('help') + esc(T('Viva Preparation')) + '</button><button class="btn" data-go="bank">' + I('target') + esc(T('Question Bank & Quizzes')) + '</button></div>' +
      section('Important Geography Formulas', '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>' + esc(T('Name')) + '</th><th>' + esc(T('Formula')) + '</th></tr></thead><tbody>' + L.formulas.map(function (f) { return '<tr><td>' + esc(T(f.n)) + '</td><td>' + esc(f.f) + '</td></tr>'; }).join('') + '</tbody></table></div>') +
      section('Key terms', '<div class="list">' + L.glossary.slice(0, 12).map(function (x) { return '<article class="card gl"><b>' + esc(T(x.t)) + '</b><p>' + esc(T(x.d)) + '</p></article>'; }).join('') + '</div><div class="btn-row"><button class="btn" data-go="glossary">' + esc(T('Geography Glossary')) + '</button></div>') +
      section('Short Notes', '<div class="list">' + L.notes.map(function (v) { return '<details class="card acc"><summary>' + esc(T(v.t)) + '</summary><div class="acc-body">' + bullets(v.p) + '</div></details>'; }).join('') + '</div>'));
    return h;
  }
  var C12V = { formulas: viewFormulas, examples: viewExamples, practice: viewPractice, mcq: viewMCQ, viva: viewViva, notes: viewNotes, guide: viewGuide, chapters: viewChapters, revision: viewRevision, gis: viewGIS };

  /* ---------------- settings ---------------- */
  function applyTheme() {
    var t = GC.settings.theme, dark = t === 'dark' || (t === 'auto' && root.matchMedia && root.matchMedia('(prefers-color-scheme: dark)').matches);
    doc.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    var m = doc.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', dark ? '#0b1220' : '#0f766e');
  }
  function applyLang() { doc.documentElement.lang = GC.settings.lang; doc.title = 'GeoCalc – ' + T('Geography Calculator'); }
  function opt(v, cur, label) { return '<option value="' + v + '"' + (String(v) === String(cur) ? ' selected' : '') + '>' + esc(label) + '</option>'; }
  function viewSettings() {
    var s = GC.settings, prec = ''; for (var i = 0; i <= 10; i++) prec += opt(i, s.precision, i);
    var h = mount(head('Settings') +
      '<form class="card inputs" onsubmit="return false">' +
      '<div class="field"><label for="s_lang">' + I('globe') + esc(T('Language')) + '</label><select id="s_lang" data-set="lang">' + GC.LANGS.map(function (l) { return opt(l[0], s.lang, l[1]); }).join('') + '</select></div>' +
      '<div class="field"><label for="s_theme">' + esc(T('Theme')) + '</label><select id="s_theme" data-set="theme">' + opt('auto', s.theme, T('Automatic (follow device)')) + opt('light', s.theme, T('Light')) + opt('dark', s.theme, T('Dark')) + '</select></div>' +
      '<div class="field"><label for="s_prec">' + esc(T('Decimal places')) + '</label><select id="s_prec" data-set="precision">' + prec + '</select></div>' +
      '<div class="field"><label for="s_not">' + esc(T('Number notation')) + '</label><select id="s_not" data-set="notation">' + opt('normal', s.notation, T('Normal')) + opt('sci', s.notation, T('Scientific notation')) + '</select></div>' +
      '<div class="field"><label for="s_ang">' + esc(T('Angle unit')) + '</label><select id="s_ang" data-set="angle">' + opt('deg', s.angle, T('Degree')) + opt('rad', s.angle, T('Radian')) + opt('gra', s.angle, T('Gradian')) + '</select></div></form>' +
      section('Data', '<div class="card"><div class="btn-row"><button class="btn danger" data-wipe="history">' + I('trash') + esc(T('Clear History')) + '</button><button class="btn danger" data-wipe="saved">' + I('trash') + esc(T('Clear Saved')) + '</button><button class="btn danger" data-wipe="favs">' + I('trash') + esc(T('Clear Favorites')) + '</button></div></div>') +
      section('About GeoCalc', '<div class="card about"><p><b>GeoCalc</b> 1.0.0</p><p>' + esc(T('GeoCalc works fully offline. Everything is stored on this device only. No account, no ads, no tracking.')) + '</p><p>' + esc(T('Permissions: none. Location is requested only if you tap “Use my location” in a time calculator.')) + '</p><p class="muted">' + esc(T('Approximate results use a spherical Earth (R = 6371 km). Calculators say clearly whether a result is exact or approximate.')) + '</p></div>'));
    h.addEventListener('change', function (e) {
      var k = e.target.getAttribute && e.target.getAttribute('data-set'); if (!k) return; var v = e.target.value; if (k === 'precision') v = +v;
      Store.setSetting(k, v); applyTheme(); applyLang(); renderNav(); viewSettings();
      UI.toast(T('Saved'));
    });
    h.addEventListener('click', function (e) {
      var b = e.target.closest('[data-wipe]'); if (!b) return; if (!root.confirm(T('Delete all items?'))) return;
      var w = b.getAttribute('data-wipe'); if (w === 'history') Store.clearHistory(); else if (w === 'saved') Store.clearSaved(); else Store.set('favs', []); UI.toast(T('Cleared'));
    });
  }

  /* ---------------- router ---------------- */
  var NAV = [['home', 'Home', ''], ['calc', 'Scientific', 'sci'], ['book', 'Class 12', 'c12'], ['history', 'History', 'history'], ['settings', 'Settings', 'settings']];
  function renderNav() {
    navEl.innerHTML = NAV.map(function (n) { var on = current.name === n[2] || (n[2] === 'c12' && /^c12/.test(current.name + (current.arg || '').slice(0, 3)) && current.name === 'cat' && /^c12/.test(current.arg)); return '<button data-go="' + n[2] + '" class="' + (on ? 'on' : '') + '" aria-label="' + esc(T(n[1])) + '"' + (on ? ' aria-current="page"' : '') + '>' + I(n[0]) + '<span>' + esc(T(n[1])) + '</span></button>'; }).join('');
  }
  function render(keepScroll) {
    var parts = String(root.location.hash || '').replace(/^#\/?/, '').split('/'), name = parts[0] || '', arg = parts[1] || '', sub = parts[2] || '';
    current = { name: name, arg: arg, sub: sub };
    try {
      switch (name) {
        case '': viewHome(); break;
        case 'cat': viewCat(arg); break;
        case 'calc': viewCalc(arg); break;
        case 'sci': viewSci(); break;
        case 'c12': if (arg && C12V[arg]) C12V[arg](); else viewC12Hub(); break;
        case 'formulas': viewFormulas(); break;
        case 'bank': GC.QBankUI.view(mount(null), arg, head('Question Bank & Quizzes')); break;
        case 'glossary': viewGlossary(); break;
        case 'history': viewHistory(arg); break;
        case 'favorites': viewFav(); break;
        case 'settings': viewSettings(); break;
        default: viewHome();
      }
    } catch (e) {
      if (root.console) console.error(e);
      mount(head('Something went wrong') + '<p class="muted pad">' + esc(T('Unexpected error – please check your input')) + '</p><div class="btn-row"><button class="btn primary" data-go="">' + esc(T('Home')) + '</button></div>');
    }
    renderNav();
    if (!keepScroll) root.scrollTo(0, 0);
  }

  /* ---------------- global events ---------------- */
  doc.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest) return;
    var fb = t.closest('[data-fav]');
    if (fb) {
      var id = fb.getAttribute('data-fav'), on = Store.toggleFav(id);
      doc.querySelectorAll('[data-fav="' + id + '"]').forEach(function (el) { el.classList.toggle('on', on); el.setAttribute('aria-pressed', on); });
      UI.toast(T(on ? 'Added to favorites' : 'Removed from favorites'));
      if (current.name === 'favorites' && !on) render(true);
      return;
    }
    var n = t.closest('[data-nav]');
    if (n && n.getAttribute('data-nav') === 'back') { if (root.history.length > 1) root.history.back(); else go(''); return; }
    var g = t.closest('[data-go]');
    if (g) { var r = g.getAttribute('data-go'); if (('#/' + r) === (root.location.hash || '#/') || (r === '' && !root.location.hash)) render(); else go(r); return; }
    var c = t.closest('[data-calc]');
    if (c) { go('calc/' + c.getAttribute('data-calc')); }
  });
  doc.addEventListener('keydown', function (e) {
    if (current.name !== 'sci' || !GC.sciKey) return;
    var a = doc.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
    if (a && a.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return;
    if (GC.sciKey(e)) e.preventDefault();
  });
  root.addEventListener('hashchange', function () { render(); });
  if (root.matchMedia) { var mq = root.matchMedia('(prefers-color-scheme: dark)'); var onMq = function () { if (GC.settings.theme === 'auto') applyTheme(); }; if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq); }

  /* ---------------- start ---------------- */
  Store.loadSettings(); applyTheme(); applyLang(); render();
  GC.App = { render: render, go: go, search: search };
})(typeof window !== 'undefined' ? window : globalThis);
