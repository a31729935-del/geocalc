/* GeoCalc – SVG chart generators (no external libraries). All charts return an SVG string. */
(function (root) {
  'use strict';
  var GC = root.GC = root.GC || {};
  var PAL = ['#1976d2', '#e64a19', '#2e7d32', '#f9a825', '#6a1b9a', '#00838f', '#c2185b', '#5d4037'];
  var W = 600, H = 400;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function trunc(s, n) { s = String(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function num(n) { return +(+n).toFixed(2); }
  function lab(n) { return GC.fmt ? GC.fmt(n, 2) : String(num(n)); }
  function head(w, h, title) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" font-family="Arial, Helvetica, sans-serif">' +
      '<rect width="100%" height="100%" fill="#fff"/>' +
      (title ? '<text x="' + w / 2 + '" y="26" text-anchor="middle" font-size="16" font-weight="bold" fill="#111">' + esc(title) + '</text>' : '');
  }
  function txt(x, y, s, o) {
    o = o || {};
    return '<text x="' + num(x) + '" y="' + num(y) + '" font-size="' + (o.size || 11) + '" fill="' + (o.fill || '#222') + '" text-anchor="' + (o.anchor || 'middle') + '"' +
      (o.bold ? ' font-weight="bold"' : '') + (o.rot ? ' transform="rotate(' + o.rot + ' ' + num(x) + ' ' + num(y) + ')"' : '') + '>' + esc(s) + '</text>';
  }
  function axis(lo, hi) {
    if (hi === lo) hi = lo + 1;
    var raw = (hi - lo) / 5, mag = Math.pow(10, Math.floor(Math.log10(raw))), n = raw / mag;
    var step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
    var a = Math.floor(lo / step + 1e-9) * step, b = Math.ceil(hi / step - 1e-9) * step, ticks = [];
    for (var v = a; v <= b + step / 1000; v += step) ticks.push(+v.toFixed(10));
    return { min: a, max: b, step: step, ticks: ticks };
  }
  function legend(names, y) {
    var x = 40, s = '';
    names.forEach(function (n, i) {
      s += '<rect x="' + x + '" y="' + (y - 9) + '" width="12" height="12" fill="' + PAL[i % PAL.length] + '"/>' + txt(x + 17, y + 1, trunc(n, 18), { anchor: 'start' });
      x += 28 + Math.min(18, String(n).length) * 6.5;
    });
    return s;
  }
  /* plot frame for category charts */
  function frame(o, ax) {
    var L = 62, R = 18, T = 44, B = o.legend ? 92 : 70, PW = W - L - R, PH = H - T - B, s = '';
    function Y(v) { return T + PH * (1 - (v - ax.min) / (ax.max - ax.min)); }
    ax.ticks.forEach(function (t) {
      s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + num(Y(t)) + '" y2="' + num(Y(t)) + '" stroke="#ddd"/>' + txt(L - 6, Y(t) + 4, lab(t), { anchor: 'end' });
    });
    s += '<line x1="' + L + '" x2="' + L + '" y1="' + T + '" y2="' + (T + PH) + '" stroke="#333"/><line x1="' + L + '" x2="' + (W - R) + '" y1="' + num(Y(Math.max(0, ax.min))) + '" y2="' + num(Y(Math.max(0, ax.min))) + '" stroke="#333"/>';
    if (o.ytitle) s += txt(16, T + PH / 2, o.ytitle, { rot: -90, size: 12 });
    if (o.xtitle) s += txt(L + PW / 2, H - (o.legend ? 36 : 12), o.xtitle, { size: 12 });
    return { L: L, R: R, T: T, B: B, PW: PW, PH: PH, Y: Y, s: s };
  }

  /* ---- bars: simple | multiple | compound ---- */
  function bar(o) {
    var n = o.labels.length, ns = o.series.length, mode = o.mode || (ns > 1 ? 'multiple' : 'simple'), mx = 0, i, j;
    for (i = 0; i < n; i++) {
      if (mode === 'compound') { var t = 0; o.series.forEach(function (s) { t += s.values[i]; }); mx = Math.max(mx, t); }
      else o.series.forEach(function (s) { mx = Math.max(mx, s.values[i]); });
    }
    var ax = axis(0, mx || 1), fr = frame({ ytitle: o.ytitle, xtitle: o.xtitle, legend: ns > 1 }, ax);
    var out = head(W, H, o.title) + fr.s, gw = fr.PW / n;
    for (i = 0; i < n; i++) {
      var cx = fr.L + gw * (i + 0.5);
      if (mode === 'multiple') {
        var bw = gw * 0.78 / ns;
        for (j = 0; j < ns; j++) {
          var v = o.series[j].values[i], y = fr.Y(v), x = cx - gw * 0.39 + j * bw;
          out += '<rect x="' + num(x) + '" y="' + num(y) + '" width="' + num(bw) + '" height="' + num(fr.Y(0) - y) + '" fill="' + PAL[j % PAL.length] + '"/>';
          if (n * ns <= 18) out += txt(x + bw / 2, y - 3, lab(v), { size: 9 });
        }
      } else {
        var bw2 = gw * 0.6, acc = 0;
        for (j = 0; j < ns; j++) {
          var val = o.series[j].values[i], y0 = fr.Y(acc + val), hh = fr.Y(acc) - y0;
          out += '<rect x="' + num(cx - bw2 / 2) + '" y="' + num(y0) + '" width="' + num(bw2) + '" height="' + num(hh) + '" fill="' + PAL[j % PAL.length] + '" stroke="#fff" stroke-width="0.5"/>';
          if (mode === 'compound' && hh > 14) out += txt(cx, y0 + hh / 2 + 3, lab(val), { size: 9, fill: '#fff' });
          acc += val;
        }
        if (mode === 'compound') out += txt(cx, fr.Y(acc) - 3, lab(acc), { size: 9, bold: true });
        else out += txt(cx, fr.Y(acc) - 3, lab(acc), { size: 10 });
      }
      out += txt(cx, fr.T + fr.PH + 15, trunc(o.labels[i], n > 8 ? 7 : 12), { size: 10, rot: n > 8 ? -35 : 0, anchor: n > 8 ? 'end' : 'middle' });
    }
    if (ns > 1) out += legend(o.series.map(function (s) { return s.name; }), H - 14);
    return out + '</svg>';
  }

  /* ---- line graph / polygraph (category x axis) ---- */
  function line(o) {
    var n = o.labels.length, ns = o.series.length, lo = 0, hi = -Infinity, i, j;
    o.series.forEach(function (s) { s.values.forEach(function (v) { lo = Math.min(lo, v); hi = Math.max(hi, v); }); });
    var ax = axis(lo, hi), fr = frame({ ytitle: o.ytitle, xtitle: o.xtitle, legend: ns > 1 }, ax);
    var out = head(W, H, o.title) + fr.s, gw = fr.PW / n;
    for (j = 0; j < ns; j++) {
      var pts = [], c = PAL[j % PAL.length];
      for (i = 0; i < n; i++) pts.push([fr.L + gw * (i + 0.5), fr.Y(o.series[j].values[i])]);
      out += '<polyline fill="none" stroke="' + c + '" stroke-width="2.2" points="' + pts.map(function (p) { return num(p[0]) + ',' + num(p[1]); }).join(' ') + '"/>';
      pts.forEach(function (p, k) {
        out += '<circle cx="' + num(p[0]) + '" cy="' + num(p[1]) + '" r="3.5" fill="' + c + '"/>';
        if (ns === 1 && n <= 14) out += txt(p[0], p[1] - 8, lab(o.series[j].values[k]), { size: 9 });
      });
    }
    for (i = 0; i < n; i++) out += txt(fr.L + gw * (i + 0.5), fr.T + fr.PH + 15, trunc(o.labels[i], n > 8 ? 7 : 12), { size: 10, rot: n > 8 ? -35 : 0, anchor: n > 8 ? 'end' : 'middle' });
    if (ns > 1) out += legend(o.series.map(function (s) { return s.name; }), H - 14);
    return out + '</svg>';
  }

  /* ---- pie ---- */
  function pie(o) {
    var tot = 0; o.values.forEach(function (v) { tot += v; });
    var cx = 175, cy = 215, r = 130, a0 = -Math.PI / 2, out = head(W, 420, o.title), i;
    if (o.values.length === 1) out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + PAL[0] + '"/>';
    for (i = 0; i < o.values.length && o.values.length > 1; i++) {
      var a1 = a0 + o.values[i] / tot * 2 * Math.PI;
      if (o.values[i] > 0) {
        var large = (a1 - a0) > Math.PI ? 1 : 0;
        out += '<path d="M' + cx + ',' + cy + ' L' + num(cx + r * Math.cos(a0)) + ',' + num(cy + r * Math.sin(a0)) + ' A' + r + ',' + r + ' 0 ' + large + ' 1 ' + num(cx + r * Math.cos(a1)) + ',' + num(cy + r * Math.sin(a1)) + ' Z" fill="' + PAL[i % PAL.length] + '" stroke="#fff" stroke-width="1.5"/>';
        if (o.values[i] / tot > 0.05) { var am = (a0 + a1) / 2; out += txt(cx + r * 0.65 * Math.cos(am), cy + r * 0.65 * Math.sin(am) + 4, GC.fmt(o.values[i] / tot * 100, 1) + '%', { fill: '#fff', size: 11, bold: true }); }
      }
      a0 = a1;
    }
    for (i = 0; i < o.values.length; i++) {
      var y = 70 + i * 24;
      out += '<rect x="340" y="' + (y - 10) + '" width="13" height="13" fill="' + PAL[i % PAL.length] + '"/>' +
        txt(360, y + 1, trunc(o.labels[i], 14) + ': ' + lab(o.values[i]) + ' (' + GC.fmt(o.values[i] / tot * 100, 1) + '%, ' + GC.fmt(o.values[i] / tot * 360, 1) + '°)', { anchor: 'start', size: 11 });
    }
    return out + '</svg>';
  }

  /* ---- percentage circle ---- */
  function pctCircle(o) {
    var p = Math.max(0, Math.min(100, o.pct)), r = 100, c = 2 * Math.PI * r, out = head(400, 340, o.title);
    out += '<g transform="rotate(-90 200 180)"><circle cx="200" cy="180" r="' + r + '" fill="none" stroke="#e0e0e0" stroke-width="34"/>' +
      '<circle cx="200" cy="180" r="' + r + '" fill="none" stroke="' + PAL[0] + '" stroke-width="34" stroke-dasharray="' + num(c * p / 100) + ' ' + num(c) + '"/></g>' +
      txt(200, 190, GC.fmt(o.pct, 2) + '%', { size: 30, bold: true }) +
      txt(200, 318, o.caption || '', { size: 12 });
    return out + '</svg>';
  }

  /* ---- numeric x-y chart (histogram bars, polygon, ogive) ---- */
  function xy(o) {
    var xs = [], ys = [0];
    (o.bars || []).forEach(function (b) { xs.push(b.lo, b.hi); ys.push(b.h); });
    (o.series || []).forEach(function (s) { s.pts.forEach(function (p) { xs.push(p[0]); ys.push(p[1]); }); });
    var xa = axis(Math.min.apply(null, xs), Math.max.apply(null, xs)), ya = axis(Math.min(0, Math.min.apply(null, ys)), Math.max.apply(null, ys));
    var fr = frame({ ytitle: o.ytitle, xtitle: o.xtitle, legend: false }, ya);
    function X(v) { return fr.L + fr.PW * (v - xa.min) / (xa.max - xa.min); }
    var out = head(W, H, o.title) + fr.s, i;
    (o.bars || []).forEach(function (b) {
      var y = fr.Y(b.h);
      out += '<rect x="' + num(X(b.lo)) + '" y="' + num(y) + '" width="' + num(X(b.hi) - X(b.lo)) + '" height="' + num(fr.Y(0) - y) + '" fill="' + PAL[0] + '" fill-opacity="' + (o.faint ? 0.18 : 0.75) + '" stroke="#0d47a1"/>';
    });
    (o.series || []).forEach(function (s, k) {
      var c = PAL[(k + 1) % PAL.length];
      out += '<polyline fill="none" stroke="' + c + '" stroke-width="2.4" points="' + s.pts.map(function (p) { return num(X(p[0])) + ',' + num(fr.Y(p[1])); }).join(' ') + '"/>';
      s.pts.forEach(function (p) { out += '<circle cx="' + num(X(p[0])) + '" cy="' + num(fr.Y(p[1])) + '" r="3.2" fill="' + c + '"/>'; });
    });
    var ticks = o.xticks || xa.ticks, skip = Math.ceil(ticks.length / 10);
    ticks.forEach(function (t, k) {
      if (k % skip) return;
      out += '<line x1="' + num(X(t)) + '" x2="' + num(X(t)) + '" y1="' + (fr.T + fr.PH) + '" y2="' + (fr.T + fr.PH + 4) + '" stroke="#333"/>' + txt(X(t), fr.T + fr.PH + 17, lab(t), { size: 10 });
    });
    return out + '</svg>';
  }

  /* ---- flowchart ---- */
  function wrap(s, n) {
    var words = String(s).split(/\s+/), lines = [], cur = '';
    words.forEach(function (w) { if ((cur + ' ' + w).trim().length > n && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); });
    if (cur) lines.push(cur);
    return lines.slice(0, 3);
  }
  function flow(o) {
    var steps = o.steps, y = 50, nodes = '', arrows = '', cx = 250, i, total = 0;
    steps.forEach(function (s) { total += (/\?\s*$/.test(s) ? 84 : 52) + 30; });
    var h = total + 70, out = head(500, h, o.title);
    out += '<defs><marker id="ah" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto"><path d="M0,0 L9,4.5 L0,9 Z" fill="#333"/></marker></defs>';
    for (i = 0; i < steps.length; i++) {
      var s = steps[i], dec = /\?\s*$/.test(s), term = (i === 0 || i === steps.length - 1) && !dec, bh = dec ? 84 : 52, lines = wrap(s, dec ? 22 : 30);
      if (dec) nodes += '<polygon points="' + cx + ',' + y + ' ' + (cx + 130) + ',' + (y + bh / 2) + ' ' + cx + ',' + (y + bh) + ' ' + (cx - 130) + ',' + (y + bh / 2) + '" fill="#fff3e0" stroke="#e65100" stroke-width="1.5"/>';
      else nodes += '<rect x="' + (cx - 115) + '" y="' + y + '" width="230" height="' + bh + '" rx="' + (term ? 26 : 5) + '" fill="' + (term ? '#e8f5e9' : '#e3f2fd') + '" stroke="' + (term ? '#2e7d32' : '#1565c0') + '" stroke-width="1.5"/>';
      lines.forEach(function (ln, k) { nodes += txt(cx, y + bh / 2 + 4 + (k - (lines.length - 1) / 2) * 14, ln, { size: 12 }); });
      if (i < steps.length - 1) {
        arrows += '<line x1="' + cx + '" y1="' + (y + bh) + '" x2="' + cx + '" y2="' + (y + bh + 30) + '" stroke="#333" stroke-width="1.5" marker-end="url(#ah)"/>';
        if (dec) arrows += txt(cx + 16, y + bh + 17, 'Yes', { size: 10, anchor: 'start' });
      }
      y += bh + 30;
    }
    return out + arrows + nodes + '</svg>';
  }

  /* ---- deterministic PRNG for dot maps ---- */
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function dotMap(o) {
    var n = o.regions.length, cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols), cw = (W - 40) / cols, ch = Math.min(150, (H + 40 - 90) / rows);
    var h = 70 + rows * (ch + 10) + 30, out = head(W, h, o.title), i;
    for (i = 0; i < n; i++) {
      var r = o.regions[i], cx = 20 + (i % cols) * cw, cy = 50 + Math.floor(i / cols) * (ch + 10), k = Math.round(r.value / o.dotValue), rand = rng(i * 7919 + 13);
      out += '<rect x="' + num(cx + 3) + '" y="' + cy + '" width="' + num(cw - 6) + '" height="' + num(ch) + '" fill="#fafafa" stroke="#555"/>' + txt(cx + 8, cy + 14, trunc(r.name, 16) + ' (' + k + ')', { anchor: 'start', size: 11, bold: true });
      for (var d = 0; d < k; d++) out += '<circle cx="' + num(cx + 8 + rand() * (cw - 22)) + '" cy="' + num(cy + 22 + rand() * (ch - 30)) + '" r="2.4" fill="#c62828"/>';
    }
    out += '<circle cx="30" cy="' + (h - 14) + '" r="3" fill="#c62828"/>' + txt(40, h - 10, '1 dot = ' + lab(o.dotValue) + (o.unit ? ' ' + o.unit : ''), { anchor: 'start', size: 12 });
    return out + '</svg>';
  }

  /* ---- choropleth (tile layout; real boundaries need a GIS dataset) ---- */
  function shade(t) { var a = [222, 235, 247], b = [8, 48, 107]; return 'rgb(' + a.map(function (x, i) { return Math.round(x + (b[i] - x) * t); }).join(',') + ')'; }
  function choroClasses(values, k) {
    var mn = Math.min.apply(null, values), mx = Math.max.apply(null, values), w = (mx - mn) / k, cls = [], i;
    if (w === 0) k = 1;
    for (i = 0; i < k; i++) cls.push({ lo: mn + w * i, hi: i === k - 1 ? mx : mn + w * (i + 1) });
    return { classes: cls, width: w, index: function (v) { return w === 0 ? 0 : Math.min(k - 1, Math.floor((v - mn) / w)); } };
  }
  function choropleth(o) {
    var n = o.regions.length, cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols), cw = Math.min(110, (W - 200) / cols), ch = 56;
    var cc = choroClasses(o.regions.map(function (r) { return r.value; }), o.k), K = cc.classes.length;
    var h = Math.max(150 + 40, 70 + rows * (ch + 6) + 20), out = head(W, h, o.title), i;
    for (i = 0; i < n; i++) {
      var r = o.regions[i], x = 20 + (i % cols) * (cw + 6), y = 50 + Math.floor(i / cols) * (ch + 6), t = K === 1 ? 0.5 : cc.index(r.value) / (K - 1), dark = t > 0.45;
      out += '<rect x="' + x + '" y="' + y + '" width="' + cw + '" height="' + ch + '" fill="' + shade(t) + '" stroke="#fff" stroke-width="2"/>' +
        txt(x + cw / 2, y + 24, trunc(r.name, 13), { size: 11, bold: true, fill: dark ? '#fff' : '#111' }) + txt(x + cw / 2, y + 42, lab(r.value), { size: 11, fill: dark ? '#fff' : '#111' });
    }
    var lx = W - 160;
    out += txt(lx, 60, 'Legend', { anchor: 'start', bold: true, size: 12 });
    for (i = 0; i < K; i++) out += '<rect x="' + lx + '" y="' + (70 + i * 24) + '" width="22" height="16" fill="' + shade(K === 1 ? 0.5 : i / (K - 1)) + '" stroke="#555"/>' + txt(lx + 30, 83 + i * 24, lab(cc.classes[i].lo) + ' – ' + lab(cc.classes[i].hi), { anchor: 'start', size: 11 });
    return out + '</svg>';
  }

  /* ---- isopleth: marching squares over a regular grid ---- */
  var CASES = { 1: [[3, 2]], 2: [[2, 1]], 3: [[3, 1]], 4: [[0, 1]], 5: [[0, 1], [3, 2]], 6: [[0, 2]], 7: [[3, 0]], 8: [[3, 0]], 9: [[0, 2]], 10: [[3, 0], [2, 1]], 11: [[0, 1]], 12: [[3, 1]], 13: [[2, 1]], 14: [[3, 2]] };
  function isopleth(o) {
    var g = o.grid, m = g.length, n = g[0].length, mn = Infinity, mx = -Infinity, i, j;
    g.forEach(function (r) { r.forEach(function (v) { mn = Math.min(mn, v); mx = Math.max(mx, v); }); });
    var pad = 50, cell = Math.min(60, (W - 2 * pad) / Math.max(1, n - 1), (380 - pad) / Math.max(1, m - 1)), w = pad * 2 + cell * (n - 1), h = pad + 30 + cell * (m - 1) + 20;
    w = Math.max(w, 360);
    var out = head(w, h, o.title), levels = [];
    for (var L = Math.ceil(mn / o.interval - 1e-9) * o.interval; L <= mx + 1e-9; L += o.interval) levels.push(+L.toFixed(10));
    function P(x, y) { return [pad + x * cell, pad + 10 + y * cell]; }
    out += '<rect x="' + pad + '" y="' + (pad + 10) + '" width="' + cell * (n - 1) + '" height="' + cell * (m - 1) + '" fill="#fafafa" stroke="#999"/>';
    if (m * n <= 100) for (i = 0; i < m; i++) for (j = 0; j < n; j++) { var p = P(j, i); out += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2" fill="#777"/>' + txt(p[0] + 3, p[1] - 4, lab(g[i][j]), { size: 8, fill: '#777', anchor: 'start' }); }
    levels.forEach(function (lv, li) {
      var color = 'hsl(' + Math.round(220 - 220 * (levels.length === 1 ? 0.5 : li / (levels.length - 1))) + ',75%,42%)', labelled = false;
      for (var r = 0; r < m - 1; r++) for (var c = 0; c < n - 1; c++) {
        var a = g[r][c], b = g[r][c + 1], cc = g[r + 1][c + 1], d = g[r + 1][c];
        var idx = (a >= lv ? 8 : 0) | (b >= lv ? 4 : 0) | (cc >= lv ? 2 : 0) | (d >= lv ? 1 : 0), segs = CASES[idx];
        if (!segs) continue;
        var edge = [
          function () { return P(c + (lv - a) / (b - a), r); },
          function () { return P(c + 1, r + (lv - b) / (cc - b)); },
          function () { return P(c + (lv - d) / (cc - d), r + 1); },
          function () { return P(c, r + (lv - a) / (d - a)); }];
        segs.forEach(function (sg) {
          var p1 = edge[sg[0]](), p2 = edge[sg[1]]();
          out += '<line x1="' + num(p1[0]) + '" y1="' + num(p1[1]) + '" x2="' + num(p2[0]) + '" y2="' + num(p2[1]) + '" stroke="' + color + '" stroke-width="2.2"/>';
          if (!labelled) { labelled = true; out += txt((p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2 - 3, lab(lv), { size: 10, bold: true, fill: color }); }
        });
      }
    });
    out += txt(w / 2, h - 6, 'Isoline interval = ' + lab(o.interval) + (o.unit ? ' ' + o.unit : ''), { size: 11 });
    return { svg: out + '</svg>', levels: levels };
  }

  GC.Charts = { bar: bar, line: line, pie: pie, pctCircle: pctCircle, xy: xy, flow: flow, dotMap: dotMap, choropleth: choropleth, choroClasses: choroClasses, isopleth: isopleth, axis: axis, esc: esc };
})(typeof window !== 'undefined' ? window : globalThis);
