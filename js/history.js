/* GeoCalc – persistent storage (localStorage with in-memory fallback) */
(function (root) {
  'use strict';
  var GC = root.GC = root.GC || {};
  var mem = {};
  var LS = (function () { try { var k = '__gc'; root.localStorage.setItem(k, '1'); root.localStorage.removeItem(k); return root.localStorage; } catch (e) { return null; } })();
  var PFX = 'geocalc.';

  function get(k, d) {
    try { var v = LS ? LS.getItem(PFX + k) : null; if (v == null) v = mem[k]; return v == null ? d : JSON.parse(v); } catch (e) { return d; }
  }
  function set(k, v) {
    var s = JSON.stringify(v); mem[k] = s;
    try { if (LS) LS.setItem(PFX + k, s); } catch (e) { /* quota / private mode: memory copy is kept */ }
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  var DEFAULTS = { lang: 'en', theme: 'auto', precision: 4, notation: 'normal', angle: 'deg' };

  var Store = {
    loadSettings: function () {
      var s = get('settings', {}), out = {};
      for (var k in DEFAULTS) out[k] = (s[k] != null) ? s[k] : DEFAULTS[k];
      GC.settings = out; return out;
    },
    setSetting: function (k, v) { GC.settings[k] = v; set('settings', GC.settings); },
    /* history */
    history: function () { return get('history', []); },
    addHistory: function (e) {
      var h = get('history', []);
      e.id = uid(); e.ts = Date.now();
      if (h[0] && h[0].type === e.type && h[0].text === e.text) return;
      h.unshift(e); if (h.length > 300) h.length = 300; set('history', h);
    },
    deleteHistory: function (id) { set('history', get('history', []).filter(function (x) { return x.id !== id; })); },
    clearHistory: function () { set('history', []); },
    /* saved results */
    saved: function () { return get('saved', []); },
    addSaved: function (e) { var s = get('saved', []); e.id = uid(); e.ts = Date.now(); s.unshift(e); if (s.length > 300) s.length = 300; set('saved', s); },
    deleteSaved: function (id) { set('saved', get('saved', []).filter(function (x) { return x.id !== id; })); },
    clearSaved: function () { set('saved', []); },
    /* favourites & recents (calculator ids) */
    favorites: function () { return get('favs', []); },
    isFav: function (id) { return get('favs', []).indexOf(id) >= 0; },
    toggleFav: function (id) {
      var f = get('favs', []), i = f.indexOf(id);
      if (i >= 0) f.splice(i, 1); else f.unshift(id);
      set('favs', f); return i < 0;
    },
    recents: function () { return get('recents', []); },
    addRecent: function (id) {
      var r = get('recents', []).filter(function (x) { return x !== id; });
      r.unshift(id); if (r.length > 12) r.length = 12; set('recents', r);
    },
    /* scientific calculator memory + misc */
    memory: function () { return get('mem', 0); },
    setMemory: function (v) { set('mem', v); },
    quiz: function () { return get('quiz', { best: 0, total: 0, num: { ok: 0, n: 0 } }); },
    setQuiz: function (q) { set('quiz', q); },
    get: get, set: set
  };
  GC.Store = Store;
})(typeof window !== 'undefined' ? window : globalThis);
