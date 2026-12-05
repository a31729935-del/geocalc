/* GeoCalc – Scientific calculator (Casio fx-82MS style key set: SHIFT / ALPHA layers, hyp, nCr, nPr, Pol, Rec, STO/RCL, M+, Ans, DRG►, ENG, a b/c, °′″, Rnd, Ran#) */
(function (root) {
  'use strict';
  var GC = root.GC = root.GC || {};
  var P = GC.Parser;

  /* ---------- display helpers ---------- */
  var PRETTY = [[/asinh\(/g, 'sinh⁻¹('], [/acosh\(/g, 'cosh⁻¹('], [/atanh\(/g, 'tanh⁻¹('], [/asin\(/g, 'sin⁻¹('], [/acos\(/g, 'cos⁻¹('], [/atan\(/g, 'tan⁻¹('], [/sqrt\(/g, '√('], [/cbrt\(/g, '∛('],
    [/\bpi\b/gi, 'π'], [/\*/g, '×'], [/\//g, '÷'], [/-/g, '−'], [/\broot\b/g, ' ˣ√ '], [/\bnPr\b/gi, ' nPr '], [/\bnCr\b/gi, ' nCr '], [/exp\(/g, 'e^('], [/(\d)E/g, '$1×10^']];
  function pretty(s) { PRETTY.forEach(function (p) { s = s.replace(p[0], p[1]); }); return s; }
  function fracOf(x, mixed) {
    if (!isFinite(x) || Math.floor(x) === x) return null;
    var sign = x < 0 ? '-' : '', a = Math.abs(x), h1 = 1, h0 = 0, k1 = 0, k0 = 1, b = a, n = 0;
    for (var i = 0; i < 40; i++) {
      var ai = Math.floor(b), h2 = ai * h1 + h0, k2 = ai * k1 + k0;
      if (k2 > 9999) break; h0 = h1; h1 = h2; k0 = k1; k1 = k2;
      if (Math.abs(a - h1 / k1) < 1e-10 * Math.max(1, a)) { n = 1; break; }
      b = 1 / (b - ai); if (!isFinite(b)) break;
    }
    if (!n || k1 > 9999) return null;
    if (!mixed || h1 < k1) return sign + h1 + '/' + k1;
    var w = Math.floor(h1 / k1), r = h1 - w * k1;
    return sign + w + ' ' + r + '/' + k1;
  }
  function dms(x) {
    var s = x < 0 ? '−' : '', a = Math.abs(x), d = Math.floor(a + 1e-12), mf = (a - d) * 60, m = Math.floor(mf + 1e-9), sec = +((mf - m) * 60).toFixed(2);
    if (sec >= 60) { sec = 0; m++; } if (m >= 60) { m = 0; d++; }
    return s + d + '°' + m + '′' + sec + '″';
  }
  function eng(x, sci) {
    if (x === 0) return '0';
    var e = Math.floor(Math.log10(Math.abs(x))), ee = sci ? e : Math.floor(e / 3) * 3, m = x / Math.pow(10, ee);
    return +m.toPrecision(10) + '×10^' + ee;
  }

  var KEYS = [
    /* each key: id, primary label, shift label, alpha label, class */
    [['inv', 'x⁻¹', 'x!'], ['ncr', 'nCr', 'nPr'], ['pol', 'Pol(', 'Rec('], ['cube', 'x³', '∛'], ['abc', 'a b/c', 'd/c']],
    [['sqrt', '√', '', ''], ['sq', 'x²', '', ''], ['pow', '^', 'ˣ√'], ['log', 'log', '10ˣ'], ['ln', 'ln', 'eˣ']],
    [['neg', '(−)', '', 'A'], ['dms', '°′″', '', 'B'], ['hyp', 'hyp', '', 'C'], ['sin', 'sin', 'sin⁻¹', 'D'], ['cos', 'cos', 'cos⁻¹', 'E'], ['tan', 'tan', 'tan⁻¹', 'F']],
    [['rcl', 'RCL', 'STO'], ['eng', 'ENG', 'SCI'], ['lp', '(', ''], ['rp', ')', '', 'X'], ['comma', ',', ';', 'Y'], ['mplus', 'M+', 'M−', 'M']]
  ];

  GC.Sci = {
    mount: function (el) {
      var T = GC.t, st = { expr: '', result: '', done: false, shift: false, alpha: false, hyp: false, mode: 'rcl-none', stoPend: false, rclPend: false, fmt: 'norm', fr: null, ans: 0, err: '', vars: GC.Store.get('vars', {}), showHist: false };
      st.mem = GC.Store.memory();
      function angle() { return GC.settings.angle; }

      function html() {
        var rows = '';
        var fn = [
          ['shift', 'SHIFT', 'k-shift'], ['alpha', 'ALPHA', 'k-alpha'], ['drg', 'DRG►', 'k-fn'], ['mc', 'MC', 'k-fn'], ['mr', 'MR', 'k-fn']];
        rows += '<div class="sci-row r5">' + fn.map(function (k) { return '<button class="key ' + k[2] + '" data-k="' + k[0] + '">' + T(k[1]) + '</button>'; }).join('') + '</div>';
        KEYS.forEach(function (r) {
          rows += '<div class="sci-row r' + r.length + '">' + r.map(function (k) {
            return '<button class="key k-fn" data-k="' + k[0] + '">' + (k[2] ? '<i class="sl">' + k[2] + '</i>' : '') + (k[3] ? '<i class="al">' + k[3] + '</i>' : '') + '<span>' + k[1] + '</span></button>';
          }).join('') + '</div>';
        });
        var num = [
          [['7', '7'], ['8', '8'], ['9', '9'], ['del', 'DEL', 'k-del', 'INS'], ['ac', 'AC', 'k-ac', 'CLR']],
          [['4', '4'], ['5', '5'], ['6', '6'], ['mul', '×', 'k-op'], ['div', '÷', 'k-op']],
          [['1', '1'], ['2', '2'], ['3', '3'], ['add', '+', 'k-op'], ['sub', '−', 'k-op']],
          [['0', '0', '', 'Rnd'], ['dot', '.', '', 'Ran#'], ['exp', '×10ˣ', '', 'π'], ['ans', 'Ans', '', 'DRG►'], ['eq', '=', 'k-eq', '%']]];
        num.forEach(function (r) {
          rows += '<div class="sci-row r5">' + r.map(function (k) { return '<button class="key k-num ' + (k[2] || '') + '" data-k="' + k[0] + '">' + (k[3] ? '<i class="sl">' + k[3] + '</i>' : '') + '<span>' + k[1] + '</span></button>'; }).join('') + '</div>';
        });
        return '<div class="sci-wrap"><div class="sci-display" id="sciDisp" aria-live="polite"><div class="ind" id="sciInd"></div><div class="sci-expr" id="sciExpr"></div><div class="sci-res" id="sciRes">0</div></div>' +
          '<div class="seg sci-mode" role="group" aria-label="Angle mode">' + ['deg', 'rad', 'gra'].map(function (a) { return '<button data-ang="' + a + '" class="' + (angle() === a ? 'on' : '') + '">' + T(a === 'deg' ? 'Degree' : a === 'rad' ? 'Radian' : 'Gradian') + '</button>'; }).join('') + '<button id="sciHistBtn">' + T('History') + '</button></div>' +
          '<div class="sci-hist" id="sciHist" hidden></div><div class="sci-keys">' + rows + '</div></div>';
      }
      el.innerHTML = html();

      var $ = function (id) { return el.querySelector(id); };
      function ind() {
        var a = angle(), t = [];
        t.push('<b>' + (a === 'deg' ? 'D' : a === 'rad' ? 'R' : 'G') + '</b>');
        if (st.shift) t.push('<b class="on">S</b>'); if (st.alpha) t.push('<b class="on">A</b>'); if (st.hyp) t.push('<b class="on">hyp</b>');
        if (st.mem) t.push('<b>M</b>'); if (st.stoPend) t.push('<b class="on">STO</b>'); if (st.rclPend) t.push('<b class="on">RCL</b>');
        if (st.fmt !== 'norm') t.push('<b>' + st.fmt.toUpperCase() + '</b>');
        return t.join('');
      }
      function resText() {
        if (st.err) return GC.t(st.err);
        if (st.result === '') return '0';
        var n = st.num;
        if (typeof n !== 'number') return st.result;
        if (st.fmt === 'eng' || st.fmt === 'sci') return eng(n, st.fmt === 'sci');
        if (st.fmt === 'dms') return dms(n);
        if (st.fmt === 'frac' || st.fmt === 'imp') { var fr = fracOf(n, st.fmt === 'frac'); return fr || P.format(n); }
        return GC.settings.notation === 'sci' ? eng(n, true) : P.format(n);
      }
      function paint() {
        $('#sciExpr').textContent = pretty(st.expr) || ' ';
        $('#sciRes').textContent = resText();
        $('#sciRes').classList.toggle('err', !!st.err);
        $('#sciInd').innerHTML = ind();
        el.querySelectorAll('[data-k=shift]').forEach(function (b) { b.classList.toggle('on', st.shift); });
        el.querySelectorAll('[data-k=alpha]').forEach(function (b) { b.classList.toggle('on', st.alpha); });
        el.querySelectorAll('[data-k=hyp]').forEach(function (b) { b.classList.toggle('on', st.hyp); });
        el.querySelectorAll('[data-ang]').forEach(function (b) { b.classList.toggle('on', angle() === b.getAttribute('data-ang')); });
        el.classList.toggle('shifted', st.shift); el.classList.toggle('alphaed', st.alpha);
      }
      function preview() {
        if (!st.expr || st.done) return;
        try { var v = P.evaluate(st.expr, { angle: angle(), ans: st.ans, vars: JSON.parse(JSON.stringify(st.vars)) }); st.num = v; st.result = P.format(v); st.err = ''; }
        catch (e) { st.result = st.result; }
        if (!st.expr) { st.result = ''; }
      }
      function startNew(txt) { if (st.done) { st.done = false; st.expr = ''; st.fmt = st.fmt === 'norm' ? 'norm' : 'norm'; st.result = ''; st.err = ''; if (/^[+\-*\/^]|^!|^%|^root|^nCr|^nPr/.test(txt)) st.expr = 'Ans'; } }
      function ins(txt) { startNew(txt); st.err = ''; st.fmt = 'norm'; st.expr += txt; preview(); }
      function trailingOperandOk() { return /[\d.)!%πeAns]$|Ans$|Ran$|[A-FMXY]$/.test(st.expr); }
      function setMem(v) { st.mem = v; GC.Store.setMemory(v); }
      function curValue() { if (st.done) return st.ans; try { return P.evaluate(st.expr, { angle: angle(), ans: st.ans, vars: JSON.parse(JSON.stringify(st.vars)) }); } catch (e) { return null; } }
      function equals() {
        if (!st.expr) return;
        if (st.done) { return; }
        try {
          var vars = st.vars, v = P.evaluate(st.expr, { angle: angle(), ans: st.ans, vars: vars });
          GC.Store.set('vars', vars);
          st.num = v; st.result = P.format(v); st.err = ''; st.ans = v; st.done = true; st.fmt = 'norm';
          GC.Store.addHistory({ type: 'sci', text: pretty(st.expr) + ' = ' + st.result, expr: st.expr });
          if (st.hist) renderHist();
        } catch (e) { st.err = e.isMath ? e.message : 'Invalid expression'; st.result = ''; }
      }
      function renderHist() {
        var h = GC.Store.history().filter(function (x) { return x.type === 'sci'; }).slice(0, 25), box = $('#sciHist');
        box.innerHTML = h.length ? h.map(function (x) { return '<button class="hrow" data-expr="' + GC.esc(x.expr || '') + '"><span>' + GC.esc(x.text) + '</span></button>'; }).join('') : '<p class="muted">' + T('No history yet') + '</p>';
      }
      function alphaVar(k) {
        var map = { neg: 'A', dms: 'B', hyp: 'C', sin: 'D', cos: 'E', tan: 'F', rp: 'X', comma: 'Y', mplus: 'M' };
        return map[k];
      }
      function fnKey(name, shiftName) {
        var nm = st.shift && shiftName ? shiftName : name;
        if (st.hyp && /^(sin|cos|tan|asin|acos|atan)$/.test(nm)) nm = nm.replace('sin', 'sinh').replace('cos', 'cosh').replace('tan', 'tanh'), st.hyp = false;
        ins(nm + '(');
      }

      function press(k) {
        var wasShift = st.shift, wasAlpha = st.alpha, out = false;
        if (k === 'shift') { st.shift = !st.shift; st.alpha = false; paint(); return; }
        if (k === 'alpha') { st.alpha = !st.alpha; st.shift = false; paint(); return; }
        st.shift = false; st.alpha = false;

        /* STO / RCL awaiting a variable */
        if ((st.stoPend || st.rclPend) && (wasAlpha || alphaVar(k) || k === 'mplus')) {
          var vn = alphaVar(k); if (k === 'mplus') vn = 'M';
          if (vn) {
            if (st.stoPend) { var cv = curValue(); if (cv == null) { st.err = 'Invalid expression'; } else { if (vn === 'M') setMem(cv); st.vars[vn] = cv; GC.Store.set('vars', st.vars); st.ans = cv; st.num = cv; st.result = P.format(cv); st.done = true; st.expr = st.expr || ''; } }
            else { var val = vn === 'M' ? st.mem : (st.vars[vn] || 0); ins(vn); }
            st.stoPend = false; st.rclPend = false; paint(); return;
          }
        }
        if (wasAlpha) { var av = alphaVar(k); if (av) { ins(av); paint(); return; } }

        switch (k) {
          case '0': case '1': case '2': case '3': case '4': case '5': case '6': case '7': case '8': case '9':
            if (wasShift && k === '0') { var cv0 = curValue(); if (cv0 != null) { var rv = Number(cv0.toFixed(Math.min(GC.settings.precision, 12))); st.ans = rv; st.num = rv; st.result = P.format(rv); st.done = true; st.err = ''; } break; }
            ins(k); break;
          case 'dot':
            if (wasShift) { ins('Ran'); break; } ins('.'); break;
          case 'exp':
            if (wasShift) { ins('π'); break; }
            ins(/[\d.]$/.test(st.expr) ? 'E' : '1E'); break;
          case 'ans':
            if (wasShift) { drgMenu(); break; } ins('Ans'); break;
          case 'add': ins('+'); break;
          case 'sub': ins('−'); break;
          case 'mul': ins('×'); break;
          case 'div': ins('÷'); break;
          case 'neg': ins('−'); break;
          case 'lp': ins('('); break;
          case 'rp': ins(')'); break;
          case 'comma': ins(wasShift ? ';' : ','); break;
          case 'sq': ins('^2'); break;
          case 'cube': if (wasShift) fnKey('cbrt'); else ins('^3'); break;
          case 'inv': if (wasShift) ins('!'); else ins('^(−1)'); break;
          case 'sqrt': fnKey('sqrt'); break;
          case 'pow': if (wasShift) ins(' root '); else ins('^'); break;
          case 'log': if (wasShift) ins('10^('); else fnKey('log'); break;
          case 'ln': if (wasShift) ins('exp('); else fnKey('ln'); break;
          case 'sin': fnKey(wasShift ? 'asin' : 'sin'); break;
          case 'cos': fnKey(wasShift ? 'acos' : 'cos'); break;
          case 'tan': fnKey(wasShift ? 'atan' : 'tan'); break;
          case 'hyp': st.hyp = !st.hyp; break;
          case 'ncr': ins(wasShift ? ' nPr ' : ' nCr '); break;
          case 'pol': ins(wasShift ? 'rec(' : 'pol('); break;
          case 'dms': { var v1 = curValue(); if (v1 != null) { st.num = v1; st.result = P.format(v1); st.fmt = st.fmt === 'dms' ? 'norm' : 'dms'; st.err = ''; if (!st.done) { equals(); st.fmt = 'dms'; } } break; }
          case 'abc': { var v2 = curValue(); if (v2 != null) { if (!st.done) equals(); st.fmt = wasShift ? 'imp' : (st.fmt === 'frac' ? 'norm' : 'frac'); if (!fracOf(st.ans)) { st.fmt = 'norm'; st.err = 'Not a fraction'; } } break; }
          case 'eng': { if (!st.done) equals(); if (st.done) st.fmt = wasShift ? (st.fmt === 'sci' ? 'norm' : 'sci') : (st.fmt === 'eng' ? 'norm' : 'eng'); break; }
          case 'rcl': if (wasShift) { st.stoPend = true; st.rclPend = false; } else { st.rclPend = true; st.stoPend = false; } break;
          case 'mplus': { var v3 = curValue(); if (v3 != null) { if (!st.done) equals(); setMem(st.mem + (wasShift ? -1 : 1) * v3); st.vars.M = st.mem; } break; }
          case 'mc': setMem(0); st.vars.M = 0; break;
          case 'mr': ins(st.mem < 0 ? '(' + st.mem + ')' : String(st.mem)); break;
          case 'drg': drgMenu(); break;
          case 'del':
            if (st.done) { st.done = false; st.fmt = 'norm'; } else { st.expr = /( root | nPr | nCr )$/.test(st.expr) ? st.expr.replace(/ (root|nPr|nCr) $/, '') : (/(asinh|acosh|atanh|asin|acos|atan|sinh|cosh|tanh|sin|cos|tan|sqrt|cbrt|log|ln|exp|pol|rec)\($/.test(st.expr) ? st.expr.replace(/(asinh|acosh|atanh|asin|acos|atan|sinh|cosh|tanh|sin|cos|tan|sqrt|cbrt|log|ln|exp|pol|rec)\($/, '') : st.expr.slice(0, -1)); }
            st.err = ''; if (!st.expr) st.result = ''; else preview(); break;
          case 'ac':
            if (wasShift) { st.vars = {}; GC.Store.set('vars', {}); setMem(0); }
            st.expr = ''; st.result = ''; st.err = ''; st.done = false; st.fmt = 'norm'; st.hyp = false; st.stoPend = false; st.rclPend = false; st.num = 0; break;
          case 'eq':
            if (wasShift) { ins('%'); break; }
            if (st.stoPend || st.rclPend) { st.stoPend = st.rclPend = false; break; }
            equals(); break;
        }
        paint();
      }

      function drgMenu() {
        var v = curValue(); if (v == null) { st.err = 'Invalid expression'; paint(); return; }
        if (!st.done) equals(); if (st.err) { paint(); return; }
        var cur = angle(), toR = { deg: Math.PI / 180, rad: 1, gra: Math.PI / 200 }, names = { deg: 'Degree', rad: 'Radian', gra: 'Gradian' }, unit = { deg: '°', rad: 'r', gra: 'g' };
        var box = $('#sciHist'); box.hidden = false; st.showHist = true;
        box.innerHTML = '<p class="muted">' + T('Convert the answer (currently treated as {0}) to:', T(names[cur])) + '</p>' + ['deg', 'rad', 'gra'].filter(function (a) { return a !== cur; }).map(function (a) { return '<button class="hrow" data-drg="' + a + '"><span>' + T(names[a]) + ' (' + unit[a] + ')</span></button>'; }).join('');
        box.onclick = function (e) {
          var b = e.target.closest('[data-drg]'); if (!b) return handleHistClick(e);
          var a = b.getAttribute('data-drg'), nv = st.ans * toR[cur] / toR[a]; st.ans = nv; st.num = nv; st.result = P.format(nv); st.done = true; st.expr = pretty(P.format(v)) + unit[cur] + ' → ' + unit[a]; st.err = ''; box.hidden = true; st.showHist = false; paint();
        };
        paint();
      }
      function handleHistClick(e) { var b = e.target.closest('[data-expr]'); if (!b) return; st.done = false; st.expr = b.getAttribute('data-expr'); st.err = ''; st.fmt = 'norm'; preview(); $('#sciHist').hidden = true; st.showHist = false; paint(); }

      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-k]'); if (b) { press(b.getAttribute('data-k')); return; }
        var a = e.target.closest('[data-ang]'); if (a) { GC.Store.setSetting('angle', a.getAttribute('data-ang')); st.done = false; paint(); return; }
        if (e.target.closest('#sciHistBtn')) { st.showHist = !st.showHist; var box = $('#sciHist'); box.hidden = !st.showHist; box.onclick = handleHistClick; if (st.showHist) renderHist(); return; }
      });
      GC.sciKey = function (ev) {
        if (ev.ctrlKey || ev.metaKey || ev.altKey) return false;
        var map = { '+': 'add', '-': 'sub', '*': 'mul', '/': 'div', '.': 'dot', '(': 'lp', ')': 'rp', ',': 'comma', '^': 'pow', '!': 'inv', '%': 'eq', Enter: 'eq', '=': 'eq', Backspace: 'del', Escape: 'ac', Delete: 'ac' }, k = ev.key;
        if (/^[0-9]$/.test(k)) { press(k); return true; }
        if (map[k]) {
          if (k === '!') { ins('!'); paint(); return true; }
          if (k === '%') { ins('%'); paint(); return true; }
          if (k === '^') { ins('^'); paint(); return true; }
          press(map[k]); return true;
        }
        return false;
      };
      paint();
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
