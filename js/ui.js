/* GeoCalc – UI helpers and the generic calculator page renderer */
(function (root) {
  'use strict';
  var GC = root.GC = root.GC || {};
  var T = function () { return GC.t.apply(null, arguments); }, esc = GC.esc, I = function (n, c) { return GC.icon(n, c); };

  var UI = GC.UI = {};

  /* ---------- toast ---------- */
  var toastTimer;
  UI.toast = function (msg) {
    var el = document.getElementById('toast'); if (!el) return;
    el.textContent = msg; el.classList.add('show'); clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2200);
  };

  /* ---------- clipboard / share / download ---------- */
  UI.copy = function (text) {
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; } document.body.removeChild(ta); return ok;
    }
    if (navigator.clipboard && navigator.clipboard.writeText && root.isSecureContext !== false) {
      return navigator.clipboard.writeText(text).then(function () { UI.toast(T('Copied')); }, function () { UI.toast(fallback() ? T('Copied') : T('Could not copy')); });
    }
    UI.toast(fallback() ? T('Copied') : T('Could not copy')); return Promise.resolve();
  };
  UI.share = function (title, text) {
    if (navigator.share) { return navigator.share({ title: title, text: text }).catch(function (e) { if (e && e.name !== 'AbortError') UI.copy(text); }); }
    return UI.copy(text);
  };
  UI.download = function (blob, name) {
    var a = document.createElement('a'), url = URL.createObjectURL(blob); a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1500);
  };
  UI.svgToPng = function (svg, scale) {
    return new Promise(function (resolve, reject) {
      var m = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg), w = m ? +m[1] : 600, h = m ? +m[2] : 400, img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas'); c.width = w * scale; c.height = h * scale; var ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(function (b) { b ? resolve(b) : reject(new Error('png')); }, 'image/png');
      };
      img.onerror = reject; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  };

  /* ---------- formatting of results ---------- */
  UI.val = function (x) { return typeof x === 'number' ? GC.fmt(x) : esc(T(x)); };
  UI.resultHTML = function (calc, v, o) {
    var h = '<div class="card result-card"><h3 class="sec">' + I('check') + T('Result') + '</h3>';
    if (o.warn) h += '<div class="alert warn" role="status">' + esc(T(o.warn)) + '</div>';
    h += '<dl class="res">' + o.res.map(function (r) { return '<div class="res-row"><dt>' + esc(T(r[0])) + '</dt><dd>' + UI.val(r[1]) + (r[2] ? ' <span class="unit">' + esc(T(r[2])) + '</span>' : '') + '</dd></div>'; }).join('') + '</dl>';
    if (o.table) {
      h += '<div class="tbl-wrap"><table class="tbl"><thead><tr>' + o.table.head.map(function (x) { return '<th>' + esc(T(x)) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        o.table.rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + (typeof c === 'number' ? GC.fmt(c) : esc(c)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    }
    if (o.svg) h += '<div class="chart-box" data-chart>' + o.svg + '</div><div class="btn-row"><button class="btn small" data-act="dl-svg">' + I('download') + 'SVG</button><button class="btn small" data-act="dl-png">' + I('download') + 'PNG</button><button class="btn small" data-act="share-png">' + I('share') + T('Share image') + '</button></div>';
    if (o.note) h += '<p class="note">' + esc(T(o.note)) + '</p>';
    h += '<details class="steps" open><summary>' + T('Step-by-step calculation') + '</summary><ol>' + o.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol></details>';
    if (calc.exact === false) h += '<p class="note approx">' + I('flag') + esc(T(calc.approx || 'Approximate result.')) + '</p>';
    else h += '<p class="note exact">' + I('check') + T('Exact result (standard formula and exact conversion factors).') + '</p>';
    return h + '<div class="btn-row res-actions"><button class="btn" data-act="copy">' + I('copy') + T('Copy Result') + '</button><button class="btn" data-act="share">' + I('share') + T('Share Result') + '</button><button class="btn" data-act="save">' + I('save') + T('Save Result') + '</button></div></div>';
  };

  /* ---------- field rendering ---------- */
  function canNeg(fd) { return !(fd.pos || fd.nonneg || (fd.gt != null && fd.gt >= 0) || (fd.min != null && fd.min >= 0)); }
  function fieldHTML(c, fd) {
    var id = 'f_' + c.id + '_' + fd.k, lab = '<label for="' + id + '">' + esc(T(fd.l)) + '</label>', h = '', def = fd.def != null ? fd.def : '';
    if (fd.t === 'sel') {
      h = '<select id="' + id + '" data-k="' + fd.k + '">' + fd.opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === fd.def ? ' selected' : '') + '>' + esc(T(o[1])) + '</option>'; }).join('') + '</select>';
    } else if (fd.t === 'num') {
      h = '<div class="num-row"><input id="' + id + '" data-k="' + fd.k + '" type="text" inputmode="' + (canNeg(fd) ? 'text' : 'decimal') + '" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="' + esc(fd.ph || '') + '" value="' + esc(def) + '">' +
        (canNeg(fd) ? '<button type="button" class="pm" data-pm="' + fd.k + '" aria-label="' + T('Change sign') + '">±</button>' : '') +
        (fd.u ? '<select class="unit-sel" data-k="' + fd.k + '_u" aria-label="' + esc(T('Unit')) + '">' + fd.u.map(function (u) { return '<option value="' + u[0] + '"' + (u[0] === fd.ud ? ' selected' : '') + '>' + esc(u[1]) + '</option>'; }).join('') + '</select>' : '') + '</div>';
    } else if (fd.t === 'area') {
      h = '<textarea id="' + id + '" data-k="' + fd.k + '" rows="5" autocomplete="off" spellcheck="false" placeholder="' + esc(fd.ph || '') + '"></textarea>';
    } else if (fd.t === 'dt') {
      h = '<input id="' + id + '" data-k="' + fd.k + '" type="datetime-local" value="' + esc(GC.nowLocalDT ? GC.nowLocalDT() : '') + '">';
    } else if (fd.t === 'date') {
      h = '<input id="' + id + '" data-k="' + fd.k + '" type="date">';
    } else {
      h = '<input id="' + id + '" data-k="' + fd.k + '" type="text" autocomplete="off" spellcheck="false" enterkeyhint="done" placeholder="' + esc(fd.ph || '') + '" value="' + esc(def) + '">';
    }
    return '<div class="field" data-field="' + fd.k + '">' + lab + h + '</div>';
  }
  function readRaw(root0, c) {
    var raw = {}; root0.querySelectorAll('[data-k]').forEach(function (el) { raw[el.getAttribute('data-k')] = el.value; }); return raw;
  }
  function applyVisibility(root0, c) {
    var raw = readRaw(root0, c);
    c.fields.forEach(function (fd) { var f = root0.querySelector('[data-field="' + fd.k + '"]'); if (f) f.hidden = !GC.Engine.showing(fd, raw); });
  }
  function fill(root0, c, vals) {
    Object.keys(vals).forEach(function (k) { var el = root0.querySelector('[data-k="' + k + '"]'); if (el) el.value = vals[k]; });
    applyVisibility(root0, c);
  }

  /* ---------- badges ---------- */
  function badges(c) {
    var b = ['<span class="badge ok">' + I('check') + T('Works offline') + '</span>'];
    b.push(c.exact === false ? '<span class="badge warn">' + T('Approximate') + '</span>' : '<span class="badge">' + T('Exact formula') + '</span>');
    if (c.geo) b.push('<span class="badge info">' + I('nav') + T('Optional: location permission') + '</span>');
    if (c.chart) b.push('<span class="badge">' + I('chart') + T('Graph') + '</span>');
    if (c.kind) b.push('<span class="badge">' + T(c.kind) + '</span>');
    return '<div class="badges">' + b.join('') + '</div>';
  }

  /* ---------- the calculator page ---------- */
  UI.renderCalc = function (view, c) {
    var fav = GC.Store.isFav(c.id);
    view.innerHTML = '<div class="page-head"><button class="icon-btn" data-nav="back" aria-label="' + T('Back') + '">' + I('back') + '</button><h2>' + esc(T(c.title)) + '</h2><button class="icon-btn star' + (fav ? ' on' : '') + '" data-fav="' + c.id + '" aria-label="' + T('Favorite') + '" aria-pressed="' + fav + '">' + I('star') + '</button></div>' +
      badges(c) + '<p class="desc">' + esc(T(c.desc)) + '</p>' +
      '<details class="card formula"><summary>' + I('sigma') + T('Formula & variables') + '</summary><pre>' + esc(c.formula) + '</pre><p class="vars"><b>' + T('Variables and units') + ':</b> ' + esc(T(c.vars)) + '</p></details>' +
      '<form class="card inputs" novalidate autocomplete="off">' + c.fields.map(function (fd) { return fieldHTML(c, fd); }).join('') +
      (c.geo ? '<div class="field"><button type="button" class="btn ghost" data-act="geo">' + I('nav') + T('Use my location') + '</button><p class="hint">' + T('Asks for location permission only when you tap this. Nothing is uploaded; the calculation stays on your device.') + '</p></div>' : '') +
      '<div class="btn-row"><button type="submit" class="btn primary">' + I('calc') + T('Calculate') + '</button><button type="button" class="btn" data-act="reset">' + T('Reset') + '</button><button type="button" class="btn" data-act="example">' + T('Try example') + '</button></div></form>' +
      '<div id="err" class="alert err" role="alert" hidden></div><div id="out"></div>' +
      '<details class="card example" id="exBox"><summary>' + I('book') + T('Example calculation') + '</summary><div id="exBody"></div></details>';

    var form = view.querySelector('form'), out = view.querySelector('#out'), err = view.querySelector('#err'), last = null;
    applyVisibility(form, c);
    form.addEventListener('input', function () { applyVisibility(form, c); }); form.addEventListener('change', function () { applyVisibility(form, c); });

    function calculate(ev) {
      if (ev) ev.preventDefault();
      err.hidden = true; var res;
      try { res = GC.Engine.exec(c, readRaw(form, c)); }
      catch (e) { if (!(e && (e.user || e.isMath))) { if (root.console) console.error(e); } err.textContent = GC.Engine.errText(e); err.hidden = false; out.innerHTML = ''; last = null; err.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
      last = res; out.innerHTML = UI.resultHTML(c, res.v, res.out);
      GC.Store.addRecent(c.id);
      GC.Store.addHistory({ type: 'calc', id: c.id, title: c.title, summary: GC.Engine.summary(c, res.out), text: GC.Engine.textOf(c, res.v, res.out) });
      out.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
    form.addEventListener('submit', calculate);

    view.addEventListener('click', function (e) {
      var pm = e.target.closest('[data-pm]');
      if (pm) { var inp = form.querySelector('[data-k="' + pm.getAttribute('data-pm') + '"]'), s = inp.value.trim(); inp.value = s.charAt(0) === '-' ? s.slice(1) : (s ? '-' + s : '-'); inp.focus(); return; }
      var b = e.target.closest('[data-act]'); if (!b) return; var act = b.getAttribute('data-act');
      if (act === 'reset') {
        c.fields.forEach(function (fd) { var el = form.querySelector('[data-k="' + fd.k + '"]'); if (!el) return; if (fd.t === 'sel') el.value = fd.def; else if (fd.t === 'dt') el.value = GC.nowLocalDT(); else el.value = fd.def != null ? fd.def : ''; if (fd.u) form.querySelector('[data-k="' + fd.k + '_u"]').value = fd.ud; });
        err.hidden = true; out.innerHTML = ''; last = null; applyVisibility(form, c);
      } else if (act === 'example') {
        var ex = {}; c.fields.forEach(function (fd) { if (fd.t === 'sel') ex[fd.k] = fd.def; if (fd.u) ex[fd.k + '_u'] = fd.ud; if (fd.t !== 'sel' && !fd.u) ex[fd.k] = (fd.t === 'dt') ? GC.nowLocalDT() : (fd.def != null ? fd.def : ''); if (fd.t === 'num' && !('opt' in fd)) { /* keep */ } });
        c.fields.forEach(function (fd) { if (fd.opt && fd.t === 'num') ex[fd.k] = ''; });
        Object.keys(c.ex).forEach(function (k) { ex[k] = c.ex[k]; }); fill(form, c, ex); calculate();
      } else if (act === 'geo') {
        if (!navigator.geolocation) { UI.toast(T('Location is not available on this device')); return; }
        navigator.geolocation.getCurrentPosition(function (p) {
          var vals = { lat: +p.coords.latitude.toFixed(4), lon: +p.coords.longitude.toFixed(4), tz: -new Date().getTimezoneOffset() / 60 }; fill(form, c, vals); UI.toast(T('Location filled in'));
        }, function () { UI.toast(T('Location unavailable or permission denied')); }, { timeout: 10000, maximumAge: 600000 });
      } else if (last) {
        var text = GC.Engine.textOf(c, last.v, last.out), svg = last.out.svg;
        if (act === 'copy') UI.copy(text);
        else if (act === 'share') UI.share(T(c.title), text);
        else if (act === 'save') { GC.Store.addSaved({ type: 'calc', id: c.id, title: c.title, summary: GC.Engine.summary(c, last.out), text: text }); UI.toast(T('Saved')); }
        else if (act === 'dl-svg' && svg) UI.download(new Blob([svg], { type: 'image/svg+xml' }), c.id + '.svg');
        else if (act === 'dl-png' && svg) UI.svgToPng(svg, 2).then(function (bl) { UI.download(bl, c.id + '.png'); }, function () { UI.toast(T('Could not create image')); });
        else if (act === 'share-png' && svg) UI.svgToPng(svg, 2).then(function (bl) {
          var file = new File([bl], c.id + '.png', { type: 'image/png' });
          if (navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file], title: T(c.title) }).catch(function () { });
          UI.download(bl, c.id + '.png');
        }, function () { UI.toast(T('Could not create image')); });
      }
    });

    /* example block (computed from the example inputs, never hard-coded) */
    view.querySelector('#exBox').addEventListener('toggle', function (e) {
      if (!e.target.open) return; var body = view.querySelector('#exBody'); if (body.innerHTML) return;
      var raw = {}; c.fields.forEach(function (fd) { if (fd.t === 'sel') raw[fd.k] = fd.def; if (fd.u) raw[fd.k + '_u'] = fd.ud; if (fd.def != null) raw[fd.k] = fd.def; if (fd.t === 'dt') raw[fd.k] = GC.nowLocalDT(); }); Object.keys(c.ex).forEach(function (k) { raw[k] = c.ex[k]; });
      try {
        var r = GC.Engine.exec(c, raw), lines = [];
        c.fields.forEach(function (fd) { if (!(fd.k in r.v) || r.v[fd.k] === null || r.v[fd.k] === '') return; var val = r.v[fd.k]; if (fd.t === 'sel') { var op = fd.opts.filter(function (x) { return x[0] === val; })[0]; val = T(op ? op[1] : val); } lines.push('<li><b>' + esc(T(fd.l)) + ':</b> ' + esc(String(val).replace(/\n/g, ' ; ')) + (fd.u ? ' ' + esc((fd.u.filter(function (x) { return x[0] === r.v[fd.k + '_u']; })[0] || [0, ''])[1]) : '') + '</li>'); });
        body.innerHTML = '<p class="muted">' + T('Inputs') + '</p><ul class="ex-in">' + lines.join('') + '</ul><dl class="res">' + r.out.res.slice(0, 6).map(function (x) { return '<div class="res-row"><dt>' + esc(T(x[0])) + '</dt><dd>' + UI.val(x[1]) + (x[2] ? ' <span class="unit">' + esc(T(x[2])) + '</span>' : '') + '</dd></div>'; }).join('') + '</dl><ol class="ex-steps">' + r.out.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol><button class="btn small" data-act="example">' + T('Try example') + '</button>';
      } catch (e) { body.innerHTML = '<p class="muted">' + esc(GC.Engine.errText(e)) + '</p>'; }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
