/* Question bank in a real browser, served over http like GitHub Pages; raw.githubusercontent.com is simulated.
   node tests/qbank_browser.js            (screenshots: set SHOTS=<folder>) */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..');
const RAW = 'https://raw.githubusercontent.com/user/repo/main/question-bank/';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

(async () => {
  let swVersion = null;
  const server = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]).slice(1) || 'index.html';
    const f = path.join(root, p);
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    let body = fs.readFileSync(f);
    if (p === 'sw.js' && swVersion) body = String(body).replace(/var VERSION = '.*';/, `var VERSION = '${swVersion}';`);
    r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'text/plain', 'Cache-Control': 'no-cache' }); r.end(body);
  });
  await new Promise(res => server.listen(0, '127.0.0.1', res));
  const APP = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const errors = [];

  /* a context with its own storage; `gh` controls the simulated GitHub */
  async function open({ configured = false, width = 360, sw = false, lang, url = APP } = {}) {
    const ctx = await browser.newContext({ viewport: { width, height: 740 }, serviceWorkers: sw ? 'allow' : 'block' });
    const gh = { log: [], mode: 'ok', override: {} };
    if (configured) await ctx.route('**/js/qbank_config.js', r => r.fulfill({ contentType: 'text/javascript', body: read('js/qbank_config.js').replace("baseUrl: ''", `baseUrl: '${RAW}'`) }));
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => {
      const u = r.request().url(); gh.log.push(u);
      const p = u.slice(RAW.length);
      if (!u.startsWith(RAW) || gh.mode === 'down') return r.abort();
      const body = p in gh.override ? gh.override[p] : read('question-bank/' + p);
      r.fulfill({ status: gh.mode === '500' ? 500 : 200, headers: { 'Access-Control-Allow-Origin': '*' }, contentType: 'text/plain', body });
    });
    if (lang) await ctx.addInitScript(l => { if (!localStorage.getItem('geocalc.settings')) localStorage.setItem('geocalc.settings', JSON.stringify({ lang: l })); }, lang);
    const page = await ctx.newPage();
    page.setDefaultTimeout(5000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('dialog', d => d.accept());
    await page.goto(url + '#/bank');
    return { ctx, page, gh };
  }
  const ready = p => p.waitForSelector('#qbCount');
  const state = async (p, s) => { await p.waitForSelector(`#qbStatus [data-state="${s}"]`); };
  const pool = p => p.$eval('#qbCount', e => +e.dataset.n);
  const pick = (p, key, value) => p.selectOption(`#qb_${key}`, value);
  const overflow = p => p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  /* index (as shown) of the right or a wrong option for the question on screen */
  const optionIndex = (p, right) => p.evaluate(async right => {
    const id = document.querySelector('article[data-qid]').dataset.qid, bank = await GC.QBankUI.load(GC.settings.lang);
    const q = bank.list.find(x => x.id === id), shown = [...document.querySelectorAll('.opt')].map(b => b.textContent);
    const c = shown.indexOf(q.options[q.correctAnswer]);
    return right ? c : (c + 1) % shown.length;
  }, right);
  async function answer(p, right) { await p.click(`.opt[data-pick="${await optionIndex(p, right)}"]`); }
  const shot = async (p, n) => { if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, n + '.png') }); };

  async function step(name, fn) { try { await fn(); } catch (e) { fail++; console.log('FAIL', name, e.message.split('\n').slice(0, 3).join(' | ')); } }

  await step('built-in quizzes', async () => {
    const { ctx, page, gh } = await open();
    await ready(page); await state(page, 'unconfigured'); await shot(page, 'bank');
    ok(await pool(page) >= 60, 'built-in pool ' + await pool(page));
    ok(await page.isDisabled('[data-qb="chapter"]'), 'chapter quiz needs a chapter');
    await pick(page, 'count', '5'); await page.click('[data-qb="random"]');
    for (let i = 0; i < 5; i++) {
      await answer(page, i < 3);
      ok(await page.isVisible('#qbFb .alert'), 'feedback shown');
      if (i === 4) await shot(page, 'quiz');
      await page.click('[data-qb="next"]');
    }
    ok(/3 \/ 5 \(60%\)/.test(await page.textContent('#qbResult')), 'score 3/5');
    await page.click('[data-qb="back"]');
    ok(/Accuracy: 60%/.test(await page.textContent('#qbProgress')), 'accuracy');
    await page.reload(); await ready(page);
    ok(/Quizzes finished: 1 · Best score: 60%/.test(await page.textContent('#qbProgress')), 'progress survives reload');
    ok(/Review mistakes \(2\)/.test(await page.textContent('[data-qb="mistakes"]')), 'two mistakes');
    await page.click('[data-qb="mistakes"]');
    for (let i = 0; i < 2; i++) { await answer(page, true); await page.click('[data-qb="next"]'); }
    await page.click('[data-qb="back"]');
    ok(await page.isDisabled('[data-qb="mistakes"]'), 'mistakes cleared after correct review');

    await pick(page, 'difficulty', 'hard'); const hard = await pool(page);
    await pick(page, 'count', '0'); await page.click('[data-qb="random"]');
    ok((await page.textContent('.qb-top')).includes(`of ${hard}`) && (await page.textContent('article[data-qid] .muted')).endsWith('Hard'), 'difficulty filter');
    await page.click('[data-qb="quit"]'); await pick(page, 'difficulty', '');
    await pick(page, 'chapter', 'population'); await page.click('[data-qb="chapter"]');
    ok((await page.textContent('article[data-qid] .muted')).startsWith('Population'), 'chapter quiz');
    await page.click('[data-qb="quit"]');
    await pick(page, 'class', '11');
    ok(await page.inputValue('#qb_chapter') === '', 'impossible selection dropped');
    await pick(page, 'class', ''); await pick(page, 'kind', 'viva');
    ok(await page.isDisabled('[data-qb="random"]'), 'no option quiz for viva');
    await pick(page, 'count', '5'); await page.click('[data-qb="viva"]');
    for (let i = 0; i < 5; i++) { await page.click('[data-qb="show"]'); await page.click(i ? '[data-qb="knew"]' : '[data-qb="revise"]'); }
    ok(/4 \/ 5/.test(await page.textContent('#qbMain')), 'viva self score');
    await page.click('[data-qb="back"]'); await page.click('[data-qb="reset"]');
    ok(/No practice yet/.test(await page.textContent('#qbProgress')), 'reset progress');
    ok(gh.log.length === 0, 'no outside requests when not configured: ' + gh.log);
    await ctx.close();
  });

  await step('timed quiz', async () => {
    const ctx = await browser.newContext({ serviceWorkers: 'block' }), page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.clock.install(); await page.goto(APP + '#/bank'); await ready(page);
    await pick(page, 'count', '5'); await page.click('[data-qb="timed"]');
    ok(await page.textContent('#qbClock') === '3:45', 'clock 5 × 45 s');
    await answer(page, true);
    ok((await page.textContent('.qb-top')).includes('Question 2 of 5') && !(await page.$('#qbFb .alert')), 'no feedback during timed quiz');
    await page.clock.fastForward(100000);
    await page.clock.runFor(600);
    ok(/^2:0\d$/.test(await page.textContent('#qbClock')), 'counting down ' + await page.textContent('#qbClock'));
    await page.clock.fastForward(130000); await page.clock.runFor(600);
    const t = await page.textContent('#qbResult');
    ok(/Time is up/.test(t) && /1 \/ 5/.test(t) && /Not answered: 4/.test(t), 'time-up result ' + t);
    /* leaving the screen stops the timer without recording anything */
    await page.click('[data-qb="back"]'); await page.click('[data-qb="timed"]'); await page.evaluate(() => { location.hash = '#/'; });
    await page.clock.runFor(600000);
    ok(await page.evaluate(() => GC.Store.get('qbprog', null).sessions.length) === 1, 'abandoned quiz not recorded');
    await ctx.close();
  });

  await step('download, cache, offline, retry', async () => {
    const { ctx, page, gh } = await open({ configured: true });
    await state(page, 'updated');
    ok(gh.log.length === 6, 'manifest + 5 files, got ' + gh.log.length);
    ok(await page.evaluate(async () => (await indexedDB.databases()).some(d => d.name === 'geocalc-qbank')), 'IndexedDB used');
    gh.log.length = 0; await page.reload(); await state(page, 'fresh');
    ok(gh.log.length === 0, 'reload: no requests');
    await page.click('[data-qb="refresh"]'); await state(page, 'current');
    ok(gh.log.length === 1 && gh.log[0].endsWith('manifest.json'), 'manual check fetches only the manifest');

    /* a published change, including hostile text that must stay plain text */
    const data = JSON.parse(read('question-bank/en/mcq.json')), man = JSON.parse(read('question-bank/manifest.json'));
    data.questions.push(Object.assign({}, data.questions[0], { id: 'gc-mcq-9001-en', qid: 'gc-mcq-9001', chapter: 'remote-only', question: '<img src=x onerror="window.pwned=1">Remote question', options: ['<b>a</b>', '<script>window.pwned=2</script>'], correctAnswer: 0 }));
    data.questions.push({ id: 'broken' });
    gh.override['en/mcq.json'] = JSON.stringify(data);
    man.files.find(f => f.path === 'en/mcq.json').sha256 = crypto.createHash('sha256').update(gh.override['en/mcq.json']).digest('hex');
    gh.override['manifest.json'] = JSON.stringify(man);
    gh.log.length = 0; await page.click('[data-qb="refresh"]'); await state(page, 'updated');
    ok(gh.log.length === 2 && /1 invalid/.test(await page.textContent('#qbStatus')), 'one changed file; invalid entry reported');
    await pick(page, 'chapter', 'remote-only'); await page.click('[data-qb="chapter"]');
    ok((await page.textContent('article[data-qid] h4')).includes('<img src=x') && !(await page.$('article[data-qid] img, article[data-qid] .opt b')) && !(await page.evaluate(() => window.pwned)), 'remote text is escaped');
    await page.click('[data-qb="quit"]');

    gh.mode = '500'; await page.click('[data-qb="refresh"]'); await state(page, 'error'); await shot(page, 'error');
    ok(/Using saved questions/.test(await page.textContent('#qbStatus')) && await page.isVisible('#qbStatus [data-qb="refresh"]'), 'error with retry and fallback');
    ok(await pool(page) >= 1, 'practice still possible');
    gh.mode = 'ok'; await page.click('#qbStatus [data-qb="refresh"]'); await state(page, 'current');
    await ctx.setOffline(true); await page.click('[data-qb="refresh"]'); await state(page, 'offline');
    await pick(page, 'chapter', 'remote-only'); await page.click('[data-qb="chapter"]'); await answer(page, true);
    ok(await page.isVisible('#qbFb .alert.ok'), 'offline practice from cache');
    await ctx.setOffline(false); await page.click('[data-qb="quit"]');
    await page.click('[data-qb="clearcache"]'); await state(page, 'cleared');
    ok(!(await page.$('#qb_chapter option[value="remote-only"]')), 'downloads deleted');
    await ctx.close();
  });

  await step('first visit with GitHub down', async () => {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    await ctx.route('**/js/qbank_config.js', r => r.fulfill({ contentType: 'text/javascript', body: read('js/qbank_config.js').replace("baseUrl: ''", `baseUrl: '${RAW}'`) }));
    await ctx.route('https://raw.githubusercontent.com/**', r => r.abort());
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.goto(APP + '#/bank'); await state(page, 'error');
    ok(/Using built-in questions/.test(await page.textContent('#qbStatus')) && await pool(page) >= 60, 'built-in fallback');
    await ctx.close();
  });

  await step('languages and narrow screens', async () => {
    for (const lang of ['bn', 'hi']) {
      const { ctx, page } = await open({ lang, width: 320 });
      await ready(page);
      ok(!(await overflow(page)), lang + ' setup overflow'); await shot(page, 'bank-' + lang);
      const left = await page.evaluate(() => [...document.querySelectorAll('#view label, #view button, #view h2, #view h3, #view option')].map(e => e.textContent).filter(t => /[A-Za-z]{3,}/.test(t) && !/MCQ|GIS/.test(t)));
      ok(!left.length, lang + ' untranslated: ' + left.join(' | '));
      await page.click('[data-qb="random"]');
      ok(/[ঀ-৿ऀ-ॿ]/.test(await page.textContent('article[data-qid] h4')), lang + ' question language');
      await answer(page, true); ok(!(await overflow(page)), lang + ' quiz overflow'); await shot(page, 'quiz-' + lang);
      await ctx.close();
    }
  });

  await step('entry points', async () => {
    const { ctx, page } = await open();
    for (const from of ['#/', '#/c12', '#/c12/revision']) { await page.goto(APP + from); await page.click('[data-go="bank"]'); await ready(page); ok(page.url().endsWith('#/bank'), 'link from ' + from); }
    await ctx.close();
  });

  await step('offline start and update notice (service worker)', async () => {
    const { ctx, page } = await open({ sw: true });
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await ctx.setOffline(true); await page.reload(); await ready(page);
    ok(await pool(page) >= 60, 'question bank starts offline');
    await page.goto(APP + '#/calc/pop_density'); await page.click('[data-act="example"]');
    ok(await page.isVisible('.result-card'), 'calculator works offline');
    await ctx.setOffline(false);
    const criteria = await (await ctx.newCDPSession(page)).send('Page.getInstallabilityErrors');
    const blocking = criteria.installabilityErrors.filter(e => e.errorId !== 'in-incognito');
    ok(blocking.length === 0, 'installable: ' + JSON.stringify(blocking));
    swVersion = 'newversion01';
    await page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update()));
    await page.waitForSelector('#updateBar button');
    await Promise.all([page.waitForNavigation(), page.click('#updateBar button')]);
    await page.waitForFunction(() => caches.keys().then(k => k.join() === 'geocalc-newversion01'));
    ok(true, 'new version activated, old cache removed');
    swVersion = null;
    await ctx.close();
  });

  await step('file:// (Android assets)', async () => {
    const { ctx, page, gh } = await open({ url: 'file://' + path.join(root, 'index.html') });
    await ready(page); await page.click('[data-qb="random"]'); await answer(page, true);
    ok(await page.isVisible('#qbFb .alert.ok') && gh.log.length === 0, 'works from files');
    await ctx.close();
  });

  ok(errors.length === 0, 'page errors: ' + errors.join(' | '));
  await browser.close(); server.close();
  console.log(`\nqbank browser: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
