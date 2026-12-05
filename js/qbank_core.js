/* GeoCalc – question bank logic with no DOM and no network: validation, duplicate detection,
   merging, filtering, quiz building, scoring and progress. */
(function (root) {
  'use strict';
  var GC = root.GC = root.GC || {};

  var TYPES = ['mcq', 'viva', 'practical', 'numerical'];
  var OBJECTIVE = ['mcq', 'practical', 'numerical'];
  var LANGS = ['en', 'bn', 'hi'];
  var DIFFS = ['easy', 'medium', 'hard'];
  var ID_RE = /^[A-Za-z0-9._-]{3,80}$/, SLUG_RE = /^[a-z0-9][a-z0-9-]{0,59}$/;

  function isStr(s, max) { return typeof s === 'string' && s.trim().length > 0 && s.length <= max; }
  function isObj(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }

  /* comparison form of a text: case, spacing, quotes and closing punctuation do not make it different */
  function normalize(s) {
    s = String(s == null ? '' : s);
    if (s.normalize) s = s.normalize('NFC');
    return s.toLowerCase().replace(/[​-‍﻿]/g, '').replace(/[“”"‘’']/g, '').replace(/\s+/g, ' ').replace(/[\s?.!:।]+$/, '').trim();
  }
  function contentKey(q) {
    return [q.language, q.type, normalize(q.question), (q.options || []).map(normalize).sort().join('|')].join('#');
  }

  /* returns a list of problems; an empty list means the record is usable */
  function validateQuestion(q) {
    var e = [];
    if (!isObj(q)) return ['not an object'];
    if (typeof q.id !== 'string' || !ID_RE.test(q.id)) e.push('bad id');
    if (q.qid !== undefined && (typeof q.qid !== 'string' || !ID_RE.test(q.qid))) e.push('bad qid');
    if (TYPES.indexOf(q.type) < 0) e.push('bad type');
    if (LANGS.indexOf(q.language) < 0) e.push('bad language');
    if (!isStr(q['class'], 20)) e.push('bad class');
    ['subject', 'chapter', 'topic'].forEach(function (k) { if (typeof q[k] !== 'string' || !SLUG_RE.test(q[k])) e.push('bad ' + k); });
    if (DIFFS.indexOf(q.difficulty) < 0) e.push('bad difficulty');
    if (!isStr(q.question, 1000)) e.push('bad question text');
    if (!isStr(q.explanation, 2000)) e.push('bad explanation');
    if (!Array.isArray(q.options)) e.push('options must be an array');
    else if (q.type === 'viva') {
      if (q.options.length) e.push('viva options must be empty');
      if (!isStr(q.correctAnswer, 2000)) e.push('bad model answer');
    } else {
      if (q.options.length < 2 || q.options.length > 6) e.push('need 2-6 options');
      else if (!q.options.every(function (o) { return isStr(o, 300); })) e.push('empty or invalid option');
      else {
        var seen = Object.create(null), dup = q.options.some(function (o) { var k = '$' + normalize(o); if (seen[k]) return true; seen[k] = 1; return false; });
        if (dup) e.push('duplicate options');
      }
      var a = q.correctAnswer;
      if (typeof a !== 'number' || a % 1 !== 0 || a < 0 || a >= q.options.length) e.push('correctAnswer out of range');
    }
    return e;
  }

  /* keep the first of every id and of every identical content */
  function dedupe(list) {
    var ids = Object.create(null), texts = Object.create(null), out = [], dups = [];
    list.forEach(function (q) {
      var t = contentKey(q);
      if (ids[q.id]) dups.push({ id: q.id, reason: 'id', of: q.id });
      else if (texts[t]) dups.push({ id: q.id, reason: 'content', of: texts[t] });
      else { ids[q.id] = 1; texts[t] = q.id; out.push(q); }
    });
    return { list: out, duplicates: dups };
  }

  /* validate a downloaded question file; throws when the file as a whole is unusable */
  function parseQuestionFile(data, type, language) {
    if (!isObj(data) || data.schemaVersion !== 1) throw new Error('unsupported schemaVersion');
    if (data.type !== type || data.language !== language) throw new Error('type/language does not match the manifest');
    if (!Array.isArray(data.questions) || data.questions.length > 5000) throw new Error('questions must be an array');
    var ok = [], bad = [];
    data.questions.forEach(function (q, i) {
      var e = validateQuestion(q);
      if (!e.length && (q.type !== type || q.language !== language)) e.push('wrong type or language for this file');
      if (e.length) bad.push({ id: (q && q.id) || '#' + i, errors: e }); else ok.push(q);
    });
    if (data.questions.length && !ok.length) throw new Error('no valid questions in file');
    var d = dedupe(ok);
    return { rows: d.list, rejected: bad, duplicates: d.duplicates };
  }
  function parseExplanationFile(data, language) {
    if (!isObj(data) || data.schemaVersion !== 1 || data.type !== 'explanations' || data.language !== language || !Array.isArray(data.explanations)) throw new Error('bad explanation file');
    var seen = Object.create(null), ok = [], bad = [], dups = [];
    data.explanations.forEach(function (x, i) {
      if (!isObj(x) || !ID_RE.test(x.id) || !ID_RE.test(x.questionId) || x.language !== language || !isStr(x.detail, 4000)) { bad.push({ id: (x && x.id) || '#' + i, errors: ['invalid explanation'] }); return; }
      if (seen[x.questionId]) { dups.push({ id: x.id, reason: 'question', of: seen[x.questionId] }); return; }
      seen[x.questionId] = x.id; ok.push(x);
    });
    return { rows: ok, rejected: bad, duplicates: dups };
  }
  function parseManifest(m) {
    if (!isObj(m) || m.schemaVersion !== 1 || !isStr(m.bankVersion, 80) || !Array.isArray(m.files) || m.files.length > 200) throw new Error('bad manifest');
    m.files.forEach(function (f) {
      /* relative paths only: a manifest must not be able to point the app at another site or folder */
      if (!isObj(f) || typeof f.path !== 'string' || !/^[a-z]{2}\/[a-z0-9-]+\.json$/.test(f.path) || typeof f.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(f.sha256) || LANGS.indexOf(f.language) < 0 || TYPES.concat('explanations').indexOf(f.type) < 0) throw new Error('bad manifest entry');
    });
    if (m.retired !== undefined && !(Array.isArray(m.retired) && m.retired.every(function (x) { return typeof x === 'string'; }))) throw new Error('bad retired list');
    return m;
  }

  /* ---- the older built-in MCQ and viva (English), exposed in the same record shape ---- */
  var LEGACY_MCQ = 'pe pe me me ce ce de le lm lm pe pm gm ge ge ge ge se se se dm pm gm sm cm pe';
  var LEGACY_VIVA = 'me me ce ce cm de dm gm ge ge ge se se se pm cm';
  function legacy() {
    var L = GC.Learn; if (!L) return [];
    var CH = { p: 'population', m: 'map-scale', c: 'contours-relief', d: 'data-processing', l: 'latitude-longitude-time', g: 'graphical-representation', s: 'spatial-it' };
    var DF = { e: 'easy', m: 'medium', h: 'hard' };
    function rec(type, i, code, q, options, a, e) {
      return { id: 'builtin-' + type + '-' + (i + 1), type: type, 'class': '12', subject: 'geography', chapter: CH[code.charAt(0)], topic: 'revision', difficulty: DF[code.charAt(1)], language: 'en', question: q, options: options, correctAnswer: a, explanation: e };
    }
    var mc = LEGACY_MCQ.split(' '), vc = LEGACY_VIVA.split(' ');
    return L.mcq.map(function (m, i) { return rec('mcq', i, mc[i] || 'de', m.q, m.o.slice(), m.a, m.e); })
      .concat(L.viva.map(function (v, i) { return rec('viva', i, vc[i] || 'de', v.q, [], v.a, v.a); }));
  }

  /* priority: downloaded questions, then the bundled seed, then the older built-ins */
  function merge(lang, remote, seed, extra, retired) {
    var gone = Object.create(null); (retired || []).forEach(function (id) { gone[id] = 1; });
    var all = [].concat(remote || [], seed || [], extra || []).filter(function (q) {
      return q.language === lang && !gone[q.id] && !gone[q.qid || q.id] && !validateQuestion(q).length;
    });
    return dedupe(all).list;
  }

  function filter(list, f) {
    f = f || {};
    return list.filter(function (q) {
      if (f.types && f.types.indexOf(q.type) < 0) return false;
      return ['class', 'subject', 'chapter', 'topic', 'difficulty'].every(function (k) { return !f[k] || q[k] === f[k]; });
    });
  }
  function shuffle(a, rnd) {
    a = a.slice(); rnd = rnd || Math.random;
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  /* items carry a shuffled option order; "order[i]" is the original index of the option shown at position i */
  function buildQuiz(pool, o) {
    o = o || {};
    var picked = shuffle(pool, o.rnd);
    if (o.count > 0) picked = picked.slice(0, o.count);
    if (o.byTopic) picked.sort(function (a, b) { return a.topic < b.topic ? -1 : a.topic > b.topic ? 1 : DIFFS.indexOf(a.difficulty) - DIFFS.indexOf(b.difficulty); });
    return picked.map(function (q) {
      var order = shuffle(q.options.map(function (_, i) { return i; }), o.rnd);
      return { q: q, order: order, correct: order.indexOf(q.correctAnswer) };
    });
  }
  /* answers[i] = shown position chosen, or null/undefined when unanswered */
  function score(items, answers) {
    var r = { total: items.length, correct: 0, wrong: 0, skipped: 0, percent: 0 };
    items.forEach(function (it, i) { var a = answers[i]; if (a === null || a === undefined) r.skipped++; else if (a === it.correct) r.correct++; else r.wrong++; });
    r.percent = r.total ? Math.round(r.correct / r.total * 100) : 0;
    return r;
  }

  /* ---- progress (plain object, stored by the caller) ---- */
  function emptyProgress() { return { v: 1, sessions: [], q: {} }; }
  function cleanProgress(p) { return isObj(p) && Array.isArray(p.sessions) && isObj(p.q) ? p : emptyProgress(); }
  function key(q) { return q.qid || q.id; }
  /* one answer: ok true/false. "self" marks viva self-assessment, kept out of quiz accuracy */
  function recordAnswer(p, q, ok, now, self) {
    var s = p.q[key(q)] || { seen: 0, ok: 0, wrong: 0, last: null, at: 0 };
    s.seen++; if (ok) s.ok++; else s.wrong++;
    s.last = !!ok; s.at = now; s.chapter = q.chapter; if (self) s.self = true;
    p.q[key(q)] = s; return p;
  }
  function recordSession(p, session) { p.sessions.unshift(session); if (p.sessions.length > 100) p.sessions.length = 100; return p; }
  function stats(p) {
    var r = { answered: 0, correct: 0, accuracy: 0, questions: 0, mistakes: [], chapters: {}, sessions: p.sessions.length, best: 0 };
    Object.keys(p.q).forEach(function (id) {
      var s = p.q[id]; r.questions++;
      if (s.last === false) r.mistakes.push(id);
      if (s.self) return;
      r.answered += s.seen; r.correct += s.ok;
      var c = r.chapters[s.chapter] || (r.chapters[s.chapter] = { seen: 0, ok: 0, questions: 0, mastered: 0 });
      c.seen += s.seen; c.ok += s.ok; c.questions++; if (s.last) c.mastered++;
    });
    r.accuracy = r.answered ? Math.round(r.correct / r.answered * 100) : 0;
    p.sessions.forEach(function (s) { r.best = Math.max(r.best, s.percent || 0); });
    return r;
  }

  GC.QBank = {
    TYPES: TYPES, OBJECTIVE: OBJECTIVE, LANGS: LANGS, DIFFS: DIFFS,
    normalize: normalize, contentKey: contentKey, validateQuestion: validateQuestion, dedupe: dedupe,
    parseQuestionFile: parseQuestionFile, parseExplanationFile: parseExplanationFile, parseManifest: parseManifest,
    legacy: legacy, merge: merge, filter: filter, shuffle: shuffle, buildQuiz: buildQuiz, score: score,
    emptyProgress: emptyProgress, cleanProgress: cleanProgress, recordAnswer: recordAnswer, recordSession: recordSession, stats: stats, key: key
  };
})(typeof window !== 'undefined' ? window : globalThis);
