/* GeoCalc – question bank download and cache.
   Static JSON only, straight from raw.githubusercontent.com (never api.github.com, never a token).
   Request budget: at most one manifest.json check per checkIntervalHours; a data file is downloaded only
   when its sha256 in the manifest differs from the cached copy.
   Conditional requests: fetch(..., { cache: 'no-cache' }) makes the browser revalidate its HTTP cache
   (If-None-Match, 304). No request header is set by hand on purpose: that would force a CORS preflight,
   which raw.githubusercontent.com rejects. */
(function (root) {
  'use strict';
  var GC = root.GC = root.GC || {};
  var Q = GC.QBank;
  var MAX_BYTES = 2 * 1024 * 1024;

  /* ---- storage: IndexedDB, else localStorage (GC.Store), else memory inside GC.Store ---- */
  function fallbackStore() {
    var S = GC.Store;
    return {
      kind: 'localStorage',
      get: function (k) { return Promise.resolve(S.get('qbc.' + k, null)); },
      set: function (k, v) { S.set('qbc.' + k, v); var ks = S.get('qbc._keys', []); if (ks.indexOf(k) < 0) { ks.push(k); S.set('qbc._keys', ks); } return Promise.resolve(); },
      clear: function () { S.get('qbc._keys', []).forEach(function (k) { S.set('qbc.' + k, null); }); S.set('qbc._keys', []); return Promise.resolve(); }
    };
  }
  function idbStore() {
    return new Promise(function (resolve) {
      var done = false;
      function finish(s) { if (!done) { done = true; resolve(s); } }
      setTimeout(function () { finish(fallbackStore()); }, 3000); /* some WebViews never answer */
      try {
        var req = root.indexedDB.open('geocalc-qbank', 1);
        req.onupgradeneeded = function () { req.result.createObjectStore('kv'); };
        req.onerror = req.onblocked = function () { finish(fallbackStore()); };
        req.onsuccess = function () {
          var db = req.result;
          db.onversionchange = function () { db.close(); };
          function tx(mode, fn) {
            return new Promise(function (res, rej) {
              var t = db.transaction('kv', mode), r = fn(t.objectStore('kv'));
              t.oncomplete = function () { res(r && r.result !== undefined ? r.result : null); };
              t.onerror = t.onabort = function () { rej(t.error || new Error('storage')); };
            });
          }
          finish({
            kind: 'indexedDB',
            get: function (k) { return tx('readonly', function (s) { return s.get(k); }); },
            set: function (k, v) { return tx('readwrite', function (s) { s.put(v, k); }); },
            clear: function () { return tx('readwrite', function (s) { s.clear(); }); }
          });
        };
      } catch (e) { finish(fallbackStore()); }
    });
  }

  function allowedBase(url) {
    /* GitHub raw files, or a local server while developing/testing */
    return /^https:\/\/raw\.githubusercontent\.com\/[\w.-]+\/[\w.-]+\/.+\/$/.test(url) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/(.*\/)?$/.test(url);
  }
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return (b < 16 ? '0' : '') + b.toString(16); }).join(''); }

  /* deps (all optional, used by tests): config, store, fetch, now, online, digest */
  function create(deps) {
    deps = deps || {};
    var cfg = deps.config || GC.QBankConfig || {};
    var now = deps.now || Date.now;
    var online = deps.online || function () { return !(root.navigator && root.navigator.onLine === false); };
    var storeP = deps.store ? Promise.resolve(deps.store) : (root.indexedDB ? idbStore() : Promise.resolve(fallbackStore()));
    var doFetch = deps.fetch || (root.fetch ? function (u, o) { return root.fetch(u, o); } : null);
    var digest = deps.digest !== undefined ? deps.digest : (root.crypto && root.crypto.subtle ? function (buf) { return root.crypto.subtle.digest('SHA-256', buf).then(hex); } : null);
    var running = {};

    function base() { var b = String(cfg.baseUrl || '').trim(); return b && b.charAt(b.length - 1) !== '/' ? b + '/' : b; }

    function meta() {
      return storeP.then(function (s) { return s.get('meta'); }).then(function (m) {
        /* a different source repository starts with an empty cache */
        return m && m.baseUrl === base() ? m : { baseUrl: base(), files: {}, checked: {}, failed: {}, retired: [], taxonomy: null, bankVersion: null };
      }, function () { return { baseUrl: base(), files: {}, checked: {}, failed: {}, retired: [], taxonomy: null, bankVersion: null }; });
    }
    function saveMeta(m) { return storeP.then(function (s) { return s.set('meta', m); }); }

    /* everything cached for one language; works without any network */
    function cached(lang) {
      return meta().then(function (m) {
        var paths = Object.keys(m.files).filter(function (p) { return m.files[p].language === lang; });
        return storeP.then(function (s) {
          return Promise.all(paths.map(function (p) { return s.get('file:' + p).then(function (rows) { return { type: m.files[p].type, rows: rows || [] }; }); }));
        }).then(function (files) {
          var out = { questions: [], explanations: {}, retired: m.retired || [], taxonomy: m.taxonomy, bankVersion: m.bankVersion, checkedAt: m.checked[lang] || 0 };
          files.forEach(function (f) {
            if (f.type === 'explanations') f.rows.forEach(function (x) { out.explanations[x.questionId] = x.detail; });
            else out.questions = out.questions.concat(f.rows);
          });
          return out;
        });
      }).catch(function () { return { questions: [], explanations: {}, retired: [], taxonomy: null, bankVersion: null, checkedAt: 0 }; });
    }

    function getBytes(url) {
      var ctl = root.AbortController ? new root.AbortController() : null, timer;
      var timeout = new Promise(function (_, rej) { timer = setTimeout(function () { if (ctl) ctl.abort(); rej(new Error('timeout')); }, cfg.timeoutMs || 12000); });
      var opts = { cache: 'no-cache', credentials: 'omit' }; if (ctl) opts.signal = ctl.signal;
      var work = doFetch(url, opts).then(function (r) {
        if (!r.ok) { var e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
        return r.arrayBuffer();
      }).then(function (buf) { if (buf.byteLength > MAX_BYTES) throw new Error('file too large'); return buf; });
      return Promise.race([work, timeout]).then(function (v) { clearTimeout(timer); return v; }, function (e) { clearTimeout(timer); throw e; });
    }
    function decodeJSON(buf) {
      var s = new root.TextDecoder('utf-8').decode(new Uint8Array(buf));
      return JSON.parse(s.replace(/^﻿/, ''));
    }

    function run(lang, force) {
      var res = { status: '', updated: 0, rejected: 0, duplicates: 0, error: '' };
      function done(status, error) { res.status = status; res.error = error || ''; return res; }
      if (!base()) return Promise.resolve(done('unconfigured'));
      if (!allowedBase(base())) return Promise.resolve(done('error', 'baseUrl must be a raw.githubusercontent.com folder'));
      if (!doFetch || !root.TextDecoder) return Promise.resolve(done('error', 'this browser cannot download files'));
      return meta().then(function (m) {
        var t = now();
        if (!force) {
          if (m.checked[lang] && t - m.checked[lang] >= 0 && t - m.checked[lang] < (cfg.checkIntervalHours || 12) * 3600000) return done('fresh');
          if (m.failed[lang] && t - m.failed[lang] >= 0 && t - m.failed[lang] < (cfg.retryAfterMinutes || 5) * 60000) return done('error', 'recent attempt failed');
        }
        if (!online()) return done('offline');
        return getBytes(base() + 'manifest.json').then(function (buf) {
          var man = Q.parseManifest(decodeJSON(buf));
          var wanted = man.files.filter(function (f) { return f.language === lang; });
          var changed = wanted.filter(function (f) { return !m.files[f.path] || m.files[f.path].sha256 !== f.sha256; });
          var errors = [];
          return changed.reduce(function (chain, f) {
            return chain.then(function () {
              return getBytes(base() + f.path).then(function (bytes) {
                return (digest ? digest(bytes) : Promise.resolve(f.sha256)).then(function (sha) {
                  /* raw.githubusercontent.com caches ~5 minutes, so right after a push files can disagree */
                  if (sha !== f.sha256) throw new Error('checksum mismatch');
                  var data = decodeJSON(bytes);
                  var parsed = f.type === 'explanations' ? Q.parseExplanationFile(data, lang) : Q.parseQuestionFile(data, f.type, lang);
                  res.rejected += parsed.rejected.length; res.duplicates += parsed.duplicates.length;
                  return storeP.then(function (s) { return s.set('file:' + f.path, parsed.rows); }).then(function () {
                    m.files[f.path] = { sha256: f.sha256, language: lang, type: f.type }; res.updated++;
                  });
                });
              }).catch(function (e) { errors.push(f.path + ': ' + e.message); }); /* the old cached copy stays */
            });
          }, Promise.resolve()).then(function () {
            var listed = wanted.map(function (f) { return f.path; });
            Object.keys(m.files).forEach(function (p) { if (m.files[p].language === lang && listed.indexOf(p) < 0) delete m.files[p]; });
            m.retired = man.retired || []; m.taxonomy = man.taxonomy || m.taxonomy; m.bankVersion = man.bankVersion;
            if (errors.length) { m.failed[lang] = now(); return saveMeta(m).then(function () { return done('error', errors.join('; ')); }); }
            m.checked[lang] = now(); delete m.failed[lang];
            return saveMeta(m).then(function () { return done(res.updated ? 'updated' : 'current'); });
          });
        }).catch(function (e) {
          m.failed[lang] = now();
          return saveMeta(m).catch(function () { }).then(function () { return done('error', e.message); });
        });
      }).catch(function (e) { return done('error', e.message); });
    }

    return {
      cached: cached,
      /* concurrent calls for one language share the same requests */
      sync: function (lang, o) {
        if (running[lang]) return running[lang];
        var p = running[lang] = run(lang, !!(o && o.force)).then(function (r) { delete running[lang]; return r; }, function (e) { delete running[lang]; throw e; });
        return p;
      },
      clear: function () { return storeP.then(function (s) { return s.clear(); }); },
      storageKind: function () { return storeP.then(function (s) { return s.kind; }); },
      configured: function () { return !!base(); }
    };
  }

  GC.QSync = { create: create, allowedBase: allowedBase };
})(typeof window !== 'undefined' ? window : globalThis);
