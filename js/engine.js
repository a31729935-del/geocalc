/* GeoCalc – calculator engine: validates raw form input, runs a calculator, formats text results (no DOM).
   API used by ui.js and the tests:
     GC.Engine.exec(calc, raw)  -> { v: validatedValues, out: calc.run(v) }   (throws Error with .user = true on bad input)
     GC.Engine.errText(e)       -> translated, human readable message
     GC.Engine.showing(field, raw) -> is the field visible for the current selections
     GC.Engine.summary(calc, out)  -> one-line summary (history / saved list)
     GC.Engine.textOf(calc, v, out) -> multi-line text for copy / share / save */
(function (root) {
  'use strict';
  var GC = root.GC = root.GC || {};
  var S = GC.Stats;
  var T = function () { return GC.t.apply(null, arguments); };

  function showing(f, raw) {
    if (!f.showIf) return true;
    var cur = raw[f.showIf.k], v = f.showIf.v;
    return Array.isArray(v) ? v.indexOf(cur) >= 0 : cur === v;
  }
  function parseNum(s) {
    s = String(s == null ? '' : s).trim().replace(/\s+/g, '');
    if (/^[+\-−]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');
    return S.toNum(s);
  }
  function userErr(msg, args) { var e = new Error(msg); e.user = true; e.args = args || []; return e; }
  function fieldErr(f, msg, args) {
    var e = userErr(T(f.l) + ': ' + T(msg, args && args[0], args && args[1])); e.args = []; e.field = f.k; e.composed = true; return e;
  }
  function optional(f) { return !!f.opt || /\(optional/i.test(f.l) || /\(optional/i.test(f.ph || ''); }

  /* validate + convert raw strings to typed values; throws on the first problem */
  function readValues(calc, raw) {
    var v = {};
    calc.fields.forEach(function (f) {
      if (!showing(f, raw)) return;
      var s = raw[f.k] == null ? '' : String(raw[f.k]), st = s.trim();
      if (f.t === 'sel') {
        var ok = f.opts.some(function (o) { return o[0] === s; });
        v[f.k] = ok ? s : (f.def != null ? f.def : f.opts[0][0]);
        return;
      }
      if (f.u) { var u = raw[f.k + '_u']; v[f.k + '_u'] = f.u.some(function (o) { return o[0] === u; }) ? u : (f.ud || f.u[0][0]); }
      if (f.t === 'num') {
        if (st === '') { if (optional(f)) { v[f.k] = null; return; } throw fieldErr(f, 'Please enter a value'); }
        var n = parseNum(st);
        if (isNaN(n) || !isFinite(n)) throw fieldErr(f, 'Please enter a valid number');
        if (f.int && Math.floor(n) !== n) throw fieldErr(f, 'Must be a whole number');
        if (f.pos && n <= 0) throw fieldErr(f, 'Must be greater than zero');
        if (f.nonneg && n < 0) throw fieldErr(f, 'Cannot be negative');
        if (f.gt != null && n <= f.gt) throw fieldErr(f, 'Must be greater than {0}', [f.gt]);
        var lo = f.min != null ? f.min : (f.nonneg ? 0 : null);
        if (f.max != null && n > f.max) { if (lo != null) throw fieldErr(f, 'Must be between {0} and {1}', [lo, f.max]); throw fieldErr(f, 'Must be at most {0}', [f.max]); }
        if (f.min != null && n < f.min) { if (f.max != null) throw fieldErr(f, 'Must be between {0} and {1}', [f.min, f.max]); throw fieldErr(f, 'Must be at least {0}', [f.min]); }
        v[f.k] = n; return;
      }
      if (f.t === 'dt') {
        if (st === '') { if (optional(f)) { v[f.k] = null; return; } throw fieldErr(f, 'Please enter a value'); }
        if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(st)) throw fieldErr(f, 'Enter a valid date and time');
        v[f.k] = st; return;
      }
      if (f.t === 'date') {
        if (st === '') { v[f.k] = null; return; }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(st)) throw fieldErr(f, 'Enter a valid date');
        v[f.k] = st; return;
      }
      /* text / area */
      if (st === '') { if (optional(f)) { v[f.k] = ''; return; } throw fieldErr(f, 'Please enter a value'); }
      v[f.k] = f.t === 'area' ? s : st;
    });
    return v;
  }

  function exec(calc, raw) {
    var v = readValues(calc, raw || {}), out = calc.run(v);
    if (!out || !out.res || !out.res.length) throw new Error('Calculator returned no result');
    out.res.forEach(function (row) {
      if (typeof row[1] === 'number' && !isFinite(row[1])) throw userErr('Result is not a finite number – check your inputs');
    });
    if (out.svg && /NaN|Infinity|undefined/.test(out.svg)) throw userErr('The chart could not be drawn from these values');
    return { v: v, out: out };
  }

  function errText(e) {
    if (e && e.composed) return e.message;
    if (e && e.user) return T.apply(null, [e.message].concat(e.args || []));
    if (e && e.isMath) return T(e.message);
    return T('Unexpected error – please check your input');
  }

  function val(x) { return typeof x === 'number' ? GC.fmt(x) : T(String(x)); }
  function summary(calc, out) {
    var r = out.res[0];
    return T(r[0]) + ' = ' + val(r[1]) + (r[2] ? ' ' + T(r[2]) : '');
  }
  function textOf(calc, v, out) {
    var lines = [T(calc.title), ''];
    calc.fields.forEach(function (f) {
      if (!(f.k in v) || v[f.k] === null || v[f.k] === '') return;
      var x = v[f.k];
      if (f.t === 'sel') { var o = f.opts.filter(function (q) { return q[0] === x; })[0]; x = T(o ? o[1] : x); }
      else if (f.u) { var uu = f.u.filter(function (q) { return q[0] === v[f.k + '_u']; })[0]; x = x + ' ' + (uu ? uu[1] : ''); }
      lines.push(T(f.l) + ': ' + String(x).replace(/\s*\n\s*/g, ' ; '));
    });
    lines.push('', T('Result') + ':');
    out.res.forEach(function (r) { lines.push('• ' + T(r[0]) + ' = ' + val(r[1]) + (r[2] ? ' ' + T(r[2]) : '')); });
    lines.push('', T('Formula') + ': ' + String(calc.formula).split('\n')[0], '— GeoCalc');
    return lines.join('\n');
  }

  GC.Engine = { exec: exec, errText: errText, showing: showing, summary: summary, textOf: textOf, parseNum: parseNum, readValues: readValues };
})(typeof window !== 'undefined' ? window : globalThis);
