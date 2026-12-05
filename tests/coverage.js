/* Translation coverage report: node tests/coverage.js [group] */
const path = require('path');
const g = require('./extract.js');
const GC = globalThis.GC;
for (const f of ['translations', 'trans_ui', 'trans_calc', 'trans_res', 'trans_qbank']) require(path.join('..', 'js', f + '.js'));
for (const k of Object.keys(g)) {
  const all = [...g[k]].filter(s => /[A-Za-z]{3,}/.test(s));
  for (const lang of ['bn', 'hi']) {
    const miss = all.filter(s => !GC.hasTr(s, lang));
    console.log(k.padEnd(7), lang, 'translated', (all.length - miss.length) + '/' + all.length);
    if (process.argv[2] === k && lang === 'bn') console.log(miss.join('\n'));
  }
}
