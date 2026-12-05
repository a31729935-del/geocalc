/* GeoCalc – core: number formatting + safe math expression parser (NO eval, NO Function) */
(function (root) {
  'use strict';
  var GC = root.GC = root.GC || {};
  GC.settings = GC.settings || { lang: 'en', theme: 'auto', precision: 4, notation: 'normal', angle: 'deg' };

  /* ---------- formatting for calculators ---------- */
  GC.fmt = function (n, p) {
    if (typeof n !== 'number') return String(n);
    if (!isFinite(n)) return '—';
    if (n === 0) return '0';
    var s = GC.settings, dp = (p == null) ? s.precision : p;
    var sci = function (x, d) { return x.toExponential(d).replace(/e\+?(-?)(\d+)/, '×10^$1$2'); };
    if (s.notation === 'sci' && p == null) return sci(n, Math.max(dp, 1));
    var a = Math.abs(n);
    if (a >= 1e15 || a < Math.pow(10, -Math.max(dp, 3))) return sci(n, Math.max(dp, 2));
    var x = Number(n.toFixed(Math.min(dp, 20)));
    if (x === 0) return '0';
    return x.toLocaleString('en-US', { maximumFractionDigits: dp });
  };

  /* ---------- scientific-calculator result formatting ---------- */
  function formatResult(n) {
    if (!isFinite(n)) return 'Error';
    if (n === 0) return '0';
    var a = Math.abs(n);
    if (a >= 1e12 || a < 1e-6) {
      var s = n.toExponential(9).replace(/\.?0+e/, 'e');
      return s.replace('e+', 'E').replace('e', 'E');
    }
    return String(Number(n.toPrecision(12)));
  }

  /* ---------- safe parser ---------- */
  var FUNCS = { sin: 1, cos: 1, tan: 1, asin: 1, acos: 1, atan: 1, sinh: 1, cosh: 1, tanh: 1, asinh: 1, acosh: 1, atanh: 1, pol: 1, rec: 1, sqrt: 1, cbrt: 1, log: 1, ln: 1, exp: 1, abs: 1 };
  var ALIAS = { '√': 'sqrt', '∛': 'cbrt', arcsin: 'asin', arccos: 'acos', arctan: 'atan', arcsinh: 'asinh', arccosh: 'acosh', arctanh: 'atanh' };
  var OPS = { '+': '+', '-': '-', '−': '-', '–': '-', '*': '*', '×': '*', '/': '/', '÷': '/', '^': '^', '!': '!', '%': '%', '(': '(', ')': ')', ',': ',' };

  function err(m) { var e = new Error(m); e.isMath = true; return e; }

  function tokenize(s) {
    var out = [], i = 0, m;
    s = String(s);
    while (i < s.length) {
      var ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (/[0-9.]/.test(ch)) {
        m = /^(?:\d+\.?\d*|\.\d+)(?:E[+-]?\d+)?/.exec(s.slice(i));
        if (!m) throw err('Invalid expression');
        out.push({ t: 'num', v: parseFloat(m[0]) }); i += m[0].length; continue;
      }
      if (/[a-zA-Z]/.test(ch)) {
        m = /^[a-zA-Z]+/.exec(s.slice(i)); var w = m[0]; i += w.length;
        var lw = w.toLowerCase(); lw = ALIAS[lw] || lw;
        if (lw === 'npr' || lw === 'ncr' || lw === 'root') out.push({ t: 'op', v: lw });
        else if (lw === 'ran') out.push({ t: 'const', v: 'ran' });
        else if (w.length === 1 && 'ABCDEFMXY'.indexOf(w) >= 0) out.push({ t: 'var', v: w });
        else if (FUNCS[lw]) out.push({ t: 'fn', v: lw });
        else if (lw === 'pi') out.push({ t: 'const', v: 'pi' });
        else if (w === 'e') out.push({ t: 'const', v: 'e' });
        else if (lw === 'ans') out.push({ t: 'const', v: 'ans' });
        else throw err('Invalid expression');
        continue;
      }
      if (ch === 'π') { out.push({ t: 'const', v: 'pi' }); i++; continue; }
      if (ALIAS[ch]) { out.push({ t: 'fn', v: ALIAS[ch] }); i++; continue; }
      if (OPS[ch]) { out.push({ t: 'op', v: OPS[ch] }); i++; continue; }
      throw err('Invalid expression');
    }
    return out;
  }

  function clean(x) { if (!isFinite(x)) return x; if (Math.abs(x) < 1e-14) return 0; return Number(x.toPrecision(14)); }

  function fact(n) {
    if (n < 0 || Math.floor(n) !== n) throw err('Factorial needs a non-negative whole number');
    if (n > 170) throw err('Overflow');
    var r = 1; for (var i = 2; i <= n; i++) r *= i; return r;
  }

  function applyFn(name, x, ctx) {
    var k = ctx.deg === 'gra' ? Math.PI / 200 : Math.PI / 180, ik = ctx.deg === 'gra' ? 200 / Math.PI : 180 / Math.PI, r = ctx.deg ? x * k : x, v;
    switch (name) {
      case 'sin': return clean(Math.sin(r));
      case 'cos': return clean(Math.cos(r));
      case 'tan':
        if (Math.abs(Math.cos(r)) < 1e-12) throw err('Undefined (tan of 90°)');
        return clean(Math.tan(r));
      case 'asin': if (x < -1 || x > 1) throw err('Domain error'); v = Math.asin(x); return clean(ctx.deg ? v * ik : v);
      case 'acos': if (x < -1 || x > 1) throw err('Domain error'); v = Math.acos(x); return clean(ctx.deg ? v * ik : v);
      case 'atan': v = Math.atan(x); return clean(ctx.deg ? v * ik : v);
      case 'asinh': return Math.asinh(x);
      case 'acosh': if (x < 1) throw err('Domain error'); return Math.acosh(x);
      case 'atanh': if (x <= -1 || x >= 1) throw err('Domain error'); return Math.atanh(x);
      case 'sinh': return Math.sinh(x);
      case 'cosh': return Math.cosh(x);
      case 'tanh': return Math.tanh(x);
      case 'sqrt': if (x < 0) throw err('Domain error'); return Math.sqrt(x);
      case 'cbrt': return Math.cbrt(x);
      case 'log': if (x <= 0) throw err('Domain error'); return clean(Math.log10(x));
      case 'ln': if (x <= 0) throw err('Domain error'); return Math.log(x);
      case 'exp': return Math.exp(x);
      case 'abs': return Math.abs(x);
    }
    throw err('Invalid expression');
  }

  function evaluate(src, opt) {
    opt = opt || {};
    var ctx = { deg: opt.angle === 'rad' ? false : (opt.angle === 'gra' ? 'gra' : true), ans: opt.ans || 0, vars: opt.vars || {} };
    var toks = tokenize(src), pos = 0, depth = 0;
    toks.forEach(function (t) { if (t.t === 'op') { if (t.v === '(') depth++; else if (t.v === ')') depth--; } });
    if (depth < 0) throw err('Invalid expression');
    while (depth-- > 0) toks.push({ t: 'op', v: ')' });
    if (!toks.length) throw err('Empty expression');

    function isOp(v) { var t = toks[pos]; return t && t.t === 'op' && t.v === v; }
    function startsOperand() { var t = toks[pos]; return t && (t.t === 'num' || t.t === 'const' || t.t === 'var' || t.t === 'fn' || (t.t === 'op' && t.v === '(')); }

    function expr() {
      var l = term();
      while (isOp('+') || isOp('-')) {
        var op = toks[pos++].v, r = term();
        var rv = r.pct ? l.v * r.v : r.v;
        l = { v: op === '+' ? l.v + rv : l.v - rv, pct: false };
      }
      return l;
    }
    function term() {
      var l = unary();
      for (;;) {
        if (isOp('*')) { pos++; var r = unary(); l = { v: l.v * r.v, pct: false }; }
        else if (isOp('/')) { pos++; var d = unary(); if (d.v === 0) throw err('Cannot divide by zero'); l = { v: l.v / d.v, pct: false }; }
        else if (startsOperand() && toks[pos].t !== 'num') { var q = unary(); l = { v: l.v * q.v, pct: false }; }
        else break;
      }
      return l;
    }
    function unary() {
      if (isOp('-')) { pos++; var u = unary(); return { v: -u.v, pct: false }; }
      if (isOp('+')) { pos++; return unary(); }
      return perm();
    }
    function perm() {
      var l = power();
      while (isOp('npr') || isOp('ncr') || isOp('root')) {
        var op = toks[pos++].v, r = power(), n = l.v, k = r.v;
        if (op === 'root') {
          if (n === 0) throw err('Cannot divide by zero');
          var rv = (k < 0 && Math.floor(n) === n && Math.abs(n) % 2 === 1) ? -Math.pow(-k, 1 / n) : Math.pow(k, 1 / n);
          if (isNaN(rv)) throw err('Domain error');
          l = { v: clean(rv), pct: false }; continue;
        }
        if (n < 0 || k < 0 || Math.floor(n) !== n || Math.floor(k) !== k || k > n) throw err('Domain error');
        if (n > 170) throw err('Overflow');
        var pr = 1; for (var i = 0; i < k; i++) pr *= (n - i);
        l = { v: op === 'npr' ? pr : pr / fact(k), pct: false };
      }
      return l;
    }
    function power() {
      var b = postfix();
      if (isOp('^')) {
        pos++; var e = unary();
        if (b.v === 0 && e.v < 0) throw err('Cannot divide by zero');
        var r = Math.pow(b.v, e.v);
        if (isNaN(r)) throw err('Math error');
        if (!isFinite(r)) throw err('Overflow');
        return { v: r, pct: false };
      }
      return b;
    }
    function postfix() {
      var p = primary();
      for (;;) {
        if (isOp('!')) { pos++; p = { v: fact(p.v), pct: false }; }
        else if (isOp('%')) { pos++; p = { v: p.v / 100, pct: true }; }
        else break;
      }
      return p;
    }
    function primary() {
      var t = toks[pos];
      if (!t) throw err('Invalid expression');
      if (t.t === 'num') { pos++; return { v: t.v, pct: false }; }
      if (t.t === 'const') { pos++; return { v: t.v === 'pi' ? Math.PI : t.v === 'e' ? Math.E : t.v === 'ran' ? Math.floor(Math.random() * 1000) / 1000 : ctx.ans, pct: false }; }
      if (t.t === 'var') { pos++; return { v: ctx.vars[t.v] || 0, pct: false }; }
      if (t.t === 'fn') {
        pos++; var arg;
        if ((t.v === 'pol' || t.v === 'rec') && isOp('(')) {
          pos++; var a1 = expr(); if (!isOp(',')) throw err('Invalid expression'); pos++; var a2 = expr();
          if (!isOp(')')) throw err('Invalid expression'); pos++;
          var kk = ctx.deg === 'gra' ? Math.PI / 200 : Math.PI / 180, rr;
          if (t.v === 'pol') {
            rr = Math.hypot(a1.v, a2.v); var th = Math.atan2(a2.v, a1.v);
            ctx.vars.X = clean(rr); ctx.vars.Y = clean(ctx.deg ? th / kk : th); return { v: clean(rr), pct: false };
          }
          var ang = ctx.deg ? a2.v * kk : a2.v;
          ctx.vars.X = clean(a1.v * Math.cos(ang)); ctx.vars.Y = clean(a1.v * Math.sin(ang)); return { v: ctx.vars.X, pct: false };
        }
        if (isOp('(')) { pos++; arg = expr(); if (!isOp(')')) throw err('Invalid expression'); pos++; }
        else arg = postfix();
        return { v: applyFn(t.v, arg.v, ctx), pct: false };
      }
      if (t.t === 'op' && t.v === '(') {
        pos++; var e = expr();
        if (!isOp(')')) throw err('Invalid expression');
        pos++; return { v: e.v, pct: false };
      }
      throw err('Invalid expression');
    }

    var res = expr();
    if (pos < toks.length) throw err('Invalid expression');
    if (!isFinite(res.v)) throw err('Math error');
    return Number(res.v.toPrecision(14));
  }

  GC.Parser = { evaluate: evaluate, tokenize: tokenize, format: formatResult };
})(typeof window !== 'undefined' ? window : globalThis);
