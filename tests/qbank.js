/* Question bank: content, validation, quiz logic, progress, download/cache.   node tests/qbank.js */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..');
const GC = require('./load.js');
for (const f of ['trans_ui', 'trans_calc', 'trans_res', 'trans_qbank', 'qbank_config', 'qbank_core', 'qbank_seed', 'qbank_sync']) require(path.join(root, 'js', f + '.js'));
const Q = GC.QBank, Sync = GC.QSync;
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const json = p => JSON.parse(read(p));
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const files = l => Object.fromEntries(['mcq', 'viva', 'practical', 'numerical'].map(t => [t, json(`question-bank/${l}/${t}.json`).questions]));
const bank = Object.fromEntries(Q.LANGS.map(l => [l, Object.values(files(l)).flat()]));

function content() {
  const all = Object.values(bank).flat();
  all.forEach(q => ok(!Q.validateQuestion(q).length, q.id + ' ' + Q.validateQuestion(q)));
  ok(new Set(all.map(q => q.id)).size === all.length, 'ids unique');
  ok(Q.dedupe(all).duplicates.length === 0, 'no duplicate content');
  ok(Q.dedupe(bank.en.concat(Q.legacy())).duplicates.length === 0, 'no duplicates with older built-ins');
  Q.legacy().forEach(q => ok(!Q.validateQuestion(q).length, q.id + ' legacy ' + Q.validateQuestion(q)));
  /* translations line up with English */
  const en = new Map(bank.en.map(q => [q.qid, q]));
  for (const l of ['bn', 'hi']) {
    ok(bank[l].length === bank.en.length, l + ' count');
    bank[l].forEach(q => {
      const e = en.get(q.qid);
      ok(e && ['type', 'class', 'subject', 'chapter', 'topic', 'difficulty'].every(k => e[k] === q[k]) && e.options.length === q.options.length && (q.type === 'viva' || e.correctAnswer === q.correctAnswer), q.id + ' differs from English');
    });
  }
  for (const l of Q.LANGS) {
    const ex = json(`question-bank/${l}/explanations.json`).explanations;
    ok(ex.length === bank[l].length && bank[l].every(q => ex.some(x => x.questionId === q.id)), l + ' every question has a detailed explanation');
  }
  /* numerical answers recomputed from their working, in every language */
  const expr = new Map(files('en').numerical.map(q => [q.qid, q.check]));
  Object.values(bank).flat().filter(q => q.type === 'numerical').forEach(q => {
    const c = expr.get(q.qid);
    const v = Function('"use strict";return ' + c.expression.replace(/÷/g, '/').replace(/×/g, '*').replace(/−/g, '-').replace(/\^/g, '**').replace(/sqrt/g, 'Math.sqrt'))();
    ok(Math.abs(v - c.value) < 1e-9, q.id + ' working ' + v + ' != ' + c.value);
    const nums = o => { const m = o.match(/\d+(\.\d+)?/g).map(Number); return /^1 /.test(o) && m[0] === 1 && m.length === 2 ? m[1] : m[0]; };
    const hits = q.options.map((o, i) => Math.abs(nums(o) - c.value) < 1e-9 ? i : -1).filter(i => i >= 0);
    ok(hits.length === 1 && hits[0] === q.correctAnswer, q.id + ' marked option does not match computed answer ' + c.value);
  });
  /* the committed generated files are current */
  const man = json('question-bank/manifest.json');
  man.files.forEach(f => ok(sha(read('question-bank/' + f.path)) === f.sha256, f.path + ' checksum (run node tools/build.js)'));
  ok(GC.QSeed.questions.length === Object.values(bank).flat().length - 3 * man.retired.length, 'seed matches bank');
  /* every interface string of the quiz screens is translated */
  const src = read('js/qbank_ui.js') + read('js/pwa.js');
  const keys = new Set([...src.matchAll(/\bT\('((?:[^'\\]|\\.)*)'/g)].map(m => m[1]));
  for (const m of src.matchAll(/'((?:Random|Timed|Chapter-wise|Viva|Mistake) [a-z ]+|Retry|Check for updates|MCQ|Viva|Practical|Numerical|Easy|Medium|Hard|Class|Subject|Chapter|Topic|Difficulty|Question type|Number of questions)'/g)) keys.add(m[1]);
  keys.forEach(k => ['bn', 'hi'].forEach(l => ok(GC.hasTr(k, l), l + ' missing: ' + k)));
}

function logic() {
  const base = bank.en[0], bad = c => Q.validateQuestion(Object.assign({}, base, c)).length > 0;
  [{ id: '' }, { id: 'a b c' }, { type: 'essay' }, { language: 'fr' }, { difficulty: 'x' }, { question: '  ' }, { explanation: '' }, { options: ['a'] },
    { options: ['a', 'A '] }, { correctAnswer: 9 }, { correctAnswer: '1' }, { correctAnswer: 1.5 }, { chapter: '../x' }].forEach(c => ok(bad(c), 'should reject ' + JSON.stringify(c)));
  [null, 7, [], 'x'].forEach(v => ok(Q.validateQuestion(v).length > 0, 'non-object rejected'));
  let d = Q.dedupe([base, base, Object.assign({}, base, { id: 'other-1', question: '  ' + base.question.toUpperCase() })]);
  ok(d.list.length === 1 && d.duplicates.map(x => x.reason).join() === 'id,content', 'duplicate detection');
  const file = qs => ({ schemaVersion: 1, type: 'mcq', language: 'en', questions: qs });
  d = Q.parseQuestionFile(file([base, { id: 'zz' }, base]), 'mcq', 'en');
  ok(d.rows.length === 1 && d.rejected.length === 1 && d.duplicates.length === 1, 'bad rows skipped, good kept');
  for (const x of [null, {}, file('no'), file([{}]), Object.assign(file([]), { schemaVersion: 2 })]) { let threw = false; try { Q.parseQuestionFile(x, 'mcq', 'en'); } catch (e) { threw = true; } ok(threw, 'unusable file rejected'); }
  for (const p of ['../x.json', 'https://evil.example/a.json', 'en/../a.json', 'en/a.js']) { let threw = false; try { Q.parseManifest({ schemaVersion: 1, bankVersion: '1', files: [{ path: p, type: 'mcq', language: 'en', sha256: 'a'.repeat(64) }] }); } catch (e) { threw = true; } ok(threw, 'manifest path rejected ' + p); }

  const remote = Object.assign({}, base, { question: 'Corrected wording?' });
  const m = Q.merge('en', [remote], bank.en, [], []);
  ok(m.length === bank.en.length && m.find(q => q.id === base.id).question === 'Corrected wording?', 'downloaded copy overrides built-in');
  ok(!Q.merge('en', [], bank.en, [], [base.qid]).some(q => q.qid === base.qid), 'retired question removed');
  ok(Q.merge('bn', [], bank.en.concat(bank.bn), Q.legacy(), []).every(q => q.language === 'bn'), 'language separation');

  const pool = Q.merge('en', [], bank.en, Q.legacy(), []);
  for (const diff of Q.DIFFS) { const f = Q.filter(pool, { difficulty: diff }); ok(f.length > 0 && f.every(q => q.difficulty === diff), 'difficulty ' + diff); }
  const ch = Q.filter(pool, { chapter: 'population', types: Q.OBJECTIVE });
  ok(ch.length > 0 && ch.every(q => q.chapter === 'population' && q.type !== 'viva'), 'chapter filter');
  const items = Q.buildQuiz(ch, { count: 5 });
  ok(items.length === 5 && new Set(items.map(i => i.q.id)).size === 5, 'quiz size, no repeats');
  for (let n = 0; n < 200; n++) Q.buildQuiz(pool.filter(q => q.type !== 'viva'), {}).forEach(it => { if (it.order[it.correct] !== it.q.correctAnswer || new Set(it.order).size !== it.q.options.length) ok(false, 'shuffle broke answer ' + it.q.id); });
  const s = Q.score(items, [items[0].correct, (items[1].correct + 1) % items[1].order.length]);
  ok(s.correct === 1 && s.wrong === 1 && s.skipped === 3 && s.percent === 20, 'score');

  const p = Q.emptyProgress();
  Q.recordAnswer(p, base, false, 1); Q.recordAnswer(p, bank.bn[0], true, 2); Q.recordAnswer(p, bank.en[20], false, 3, true);
  let st = Q.stats(p);
  ok(st.answered === 2 && st.correct === 1 && st.accuracy === 50, 'accuracy ignores viva self-marks');
  ok(!st.mistakes.includes(base.qid) && st.mistakes.length === 1, 'mistakes follow the latest answer across languages');
  for (let i = 0; i < 130; i++) Q.recordSession(p, { percent: i % 101 });
  ok(p.sessions.length === 100, 'session history capped');
  ok(Q.cleanProgress('junk').sessions.length === 0 && Q.cleanProgress(null).v === 1, 'corrupt progress replaced');
}

/* a fake GitHub: serves the real question-bank folder, can be altered or broken */
function world(over) {
  const BASE = 'https://raw.githubusercontent.com/user/repo/main/question-bank/';
  const w = { log: [], opts: [], override: {}, t: 1e12, online: true, mode: 'ok', mem: new Map() };
  w.deps = Object.assign({
    config: { baseUrl: BASE, checkIntervalHours: 12, retryAfterMinutes: 5, timeoutMs: 60 },
    store: { kind: 'memory', get: k => Promise.resolve(w.mem.has(k) ? JSON.parse(w.mem.get(k)) : null), set: (k, v) => { w.mem.set(k, JSON.stringify(v)); return Promise.resolve(); }, clear: () => { w.mem.clear(); return Promise.resolve(); } },
    now: () => w.t, online: () => w.online,
    digest: b => Promise.resolve(sha(Buffer.from(b))),
    fetch: (url, o) => {
      const p = url.slice(BASE.length); w.log.push(p); w.opts.push(o);
      if (w.mode === 'hang') return new Promise(() => {});
      if (w.mode === 'reject') return Promise.reject(new TypeError('Failed to fetch'));
      const body = p in w.override ? w.override[p] : (fs.existsSync(path.join(root, 'question-bank', p)) ? read('question-bank/' + p) : null);
      const buf = Buffer.from(body || '');
      return Promise.resolve({ ok: body !== null && w.mode === 'ok', status: w.mode === 'ok' ? 404 : +w.mode, arrayBuffer: () => Promise.resolve(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length)) });
    }
  }, over);
  w.api = Sync.create(w.deps);
  /* publish a new version of one file: updates the file and its manifest checksum */
  w.publish = (p, change, lie) => {
    const data = json('question-bank/' + p); change(data);
    const text = JSON.stringify(data), man = json('question-bank/manifest.json');
    man.files.find(f => f.path === p).sha256 = lie || sha(text);
    w.override[p] = text; w.override['manifest.json'] = JSON.stringify(man);
  };
  return w;
}

async function download() {
  let w = world({ config: { baseUrl: '' } });
  ok((await w.api.sync('en')).status === 'unconfigured' && w.log.length === 0, 'not configured: no requests');
  w = world();
  let r = await w.api.sync('en');
  ok(r.status === 'updated' && r.updated === 5 && w.log.length === 6, 'first download: manifest + 5 files ' + JSON.stringify(r) + w.log);
  ok(w.log.every(p => p === 'manifest.json' || p.startsWith('en/')), 'only the selected language');
  ok(w.opts.every(o => o.cache === 'no-cache' && o.credentials === 'omit' && !o.headers), 'revalidation by cache mode, no custom headers');
  let c = await w.api.cached('en');
  ok(c.questions.length === bank.en.length && Object.keys(c.explanations).length === bank.en.length, 'cached');
  w.log.length = 0;
  ok((await w.api.sync('en')).status === 'fresh' && w.log.length === 0, 'within interval: no request');
  w.t += 13 * 3600000;
  ok((await w.api.sync('en')).status === 'current' && w.log.join() === 'manifest.json', 'unchanged: manifest only');
  w.log.length = 0;
  w.publish('en/mcq.json', d => { d.questions[0].question = 'New wording?'; });
  r = await w.api.sync('en', { force: true });
  ok(r.updated === 1 && w.log.join() === 'manifest.json,en/mcq.json', 'only the changed file');
  ok((await w.api.cached('en')).questions.some(q => q.question === 'New wording?'), 'new content cached');
  const keeps = async label => ok((await w.api.cached('en')).questions.some(q => q.question === 'New wording?'), label + ': old cache kept');
  w.publish('en/mcq.json', d => { d.questions = []; }, 'b'.repeat(64));
  r = await w.api.sync('en', { force: true });
  ok(r.status === 'error' && /checksum/.test(r.error), 'checksum mismatch'); await keeps('checksum');
  w.override['manifest.json'] = '{not json';
  ok((await w.api.sync('en', { force: true })).status === 'error', 'bad manifest JSON'); await keeps('bad JSON');
  w.override = {};
  for (const mode of ['500', '404', 'reject', 'hang']) { w.mode = mode; ok((await w.api.sync('en', { force: true })).status === 'error', 'failure ' + mode); await keeps(mode); }
  w.log.length = 0; w.t += 13 * 3600000; await w.api.sync('en'); w.log.length = 0;
  ok((await w.api.sync('en')).status === 'error' && w.log.length === 0, 'back-off after failure');
  w.mode = 'ok'; w.online = false;
  ok((await w.api.sync('en', { force: true })).status === 'offline' && w.log.length === 0, 'offline: no request'); await keeps('offline');
  w.online = true; w.log.length = 0;
  const [a, b] = await Promise.all([w.api.sync('hi', { force: true }), w.api.sync('hi', { force: true })]);
  ok(a === b && w.log.filter(p => p === 'manifest.json').length === 1, 'concurrent calls share requests');
  /* a language with no files must not be re-checked on every visit */
  w = world(); const man = json('question-bank/manifest.json'); man.files = man.files.filter(f => f.language !== 'bn'); w.override['manifest.json'] = JSON.stringify(man);
  await w.api.sync('bn'); w.log.length = 0; await w.api.sync('bn');
  ok(w.log.length === 0, 'empty language: no repeat request');
  await w.api.clear(); ok((await w.api.cached('en')).questions.length === 0, 'clear cache');

  ok(Sync.allowedBase('https://raw.githubusercontent.com/u/r/main/question-bank/'), 'raw allowed');
  for (const u of ['https://api.github.com/repos/u/r/contents/', 'http://raw.githubusercontent.com/u/r/main/x/', 'https://raw.githubusercontent.com.evil.example/u/r/x/', 'https://evil.example/']) ok(!Sync.allowedBase(u), 'refused ' + u);
  const code = fs.readdirSync(path.join(root, 'js')).map(f => read('js/' + f)).join('\n') + read('sw.js') + read('index.html');
  ok(!/gh[pousr]_[A-Za-z0-9]{20,}|github_pat_|Authorization\s*['"]?\s*:|Bearer /.test(code), 'no tokens or auth headers in frontend');
  ok(!/https:\/\/api\.github\.com/.test(code), 'GitHub API not used');
}

(async () => {
  content(); logic(); await download();
  console.log(`\nqbank: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
