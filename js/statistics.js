/* GeoCalc – statistics helpers */
(function (root) {
  'use strict';
  var GC = root.GC = root.GC || {};
  function fail(m) { var e = new Error(m); e.user = true; e.args = [].slice.call(arguments, 1); return e; }

  function toNum(s) {
    s = String(s).replace(/−/g, '-').trim();
    if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s)) return NaN;
    return Number(s);
  }
  function parseList(str, min) {
    var parts = String(str || '').split(/[\s,;]+/).filter(Boolean);
    var out = parts.map(function (p) {
      var n = toNum(p);
      if (isNaN(n)) throw fail('Invalid number: {0}', p);
      return n;
    });
    if (out.length < (min || 1)) throw fail('Enter at least {0} values', min || 1);
    if (out.length > 5000) throw fail('Too many values (maximum 5000)');
    return out;
  }
  /* lines of "a, b, c" -> arrays of numbers (label column optional via labelFirst) */
  function parseRows(str, labelFirst) {
    var rows = String(str || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
    return rows.map(function (line) {
      var parts = line.split(/[,;\t]+/).map(function (x) { return x.trim(); }).filter(function (x) { return x !== ''; });
      if (parts.length === 1 && labelFirst) parts = line.split(/\s+/);
      var label = null;
      if (labelFirst) label = parts.shift();
      var nums = parts.map(function (p) {
        var n = toNum(p); if (isNaN(n)) throw fail('Invalid number: {0}', p); return n;
      });
      return { label: label, nums: nums };
    });
  }
  function sum(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s; }
  function mean(a) { return sum(a) / a.length; }
  function sorted(a) { return a.slice().sort(function (x, y) { return x - y; }); }
  function median(a) {
    var s = sorted(a), n = s.length, m = Math.floor(n / 2);
    return n % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }
  function modes(a) {
    var c = {}, best = 0;
    a.forEach(function (x) { c[x] = (c[x] || 0) + 1; if (c[x] > best) best = c[x]; });
    if (best < 2) return { modes: [], count: best };
    var m = Object.keys(c).filter(function (k) { return c[k] === best; }).map(Number).sort(function (x, y) { return x - y; });
    return { modes: m, count: best };
  }
  /* Quartiles by median-of-halves (median excluded from halves when n is odd) */
  function quartiles(a) {
    var s = sorted(a), n = s.length;
    if (n === 1) return { q1: s[0], q2: s[0], q3: s[0] };
    var h = Math.floor(n / 2);
    return { q1: median(s.slice(0, h)), q2: median(s), q3: median(s.slice(n - h)) };
  }
  function variance(a, sample) {
    var m = mean(a), ss = 0;
    for (var i = 0; i < a.length; i++) ss += (a[i] - m) * (a[i] - m);
    var d = sample ? a.length - 1 : a.length;
    if (d <= 0) throw fail('At least 2 values are needed for sample statistics');
    return ss / d;
  }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a; }

  GC.Stats = { parseList: parseList, parseRows: parseRows, toNum: toNum, sum: sum, mean: mean, median: median, modes: modes,
    quartiles: quartiles, variance: variance, sorted: sorted, gcd: gcd };
})(typeof window !== 'undefined' ? window : globalThis);
