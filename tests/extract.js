/* Lists every translatable English string, grouped. Usage: node tests/extract.js [group] */
const fs = require('fs'), path = require('path');
const GC = require('./load.js');
const root = path.join(__dirname, '..', 'js');
const groups = { ui: new Set(), title: new Set(), label: new Set(), option: new Set(), result: new Set(), msg: new Set(), desc: new Set(), vars: new Set(), note: new Set(), learn: new Set(), alias: new Set() };
// UI literals in T('...') calls
['ui.js', 'app.js', 'scientific.js', 'engine.js', 'qbank_ui.js'].forEach(f => {
  const s = fs.readFileSync(path.join(root, f), 'utf8'), re = /\bT\('((?:[^'\\]|\\.)*)'/g; let m;
  while ((m = re.exec(s))) groups.ui.add(m[1].replace(/\\'/g, "'"));
  const re2 = /GC\.t\('((?:[^'\\]|\\.)*)'/g; while ((m = re2.exec(s))) groups.ui.add(m[1].replace(/\\'/g, "'"));
});
['Home','Scientific','Class 12','History','Settings','Degree','Radian','Gradian'].forEach(x => groups.ui.add(x));
GC.CATS.concat(GC.C12CATS).forEach(c => groups.title.add(c.title));
GC.calcs.forEach(c => {
  groups.title.add(c.title); groups.desc.add(c.desc); groups.vars.add(c.vars); if (c.approx) groups.note.add(c.approx); if (c.kind) groups.ui.add(c.kind);
  (c.aliases || []).forEach(a => groups.alias.add(a));
  c.fields.forEach(f => { groups.label.add(f.l); if (f.opts) f.opts.forEach(o => groups.option.add(o[1])); });
  // run example to collect result labels / notes / warnings / table heads
  const raw = {}; c.fields.forEach(f => { if (f.def != null) raw[f.k] = f.def; if (f.t === 'sel') raw[f.k] = f.def; if (f.u) raw[f.k + '_u'] = f.ud; }); Object.assign(raw, c.ex || {});
  try { const o = GC.Engine.exec(c, raw).out; o.res.forEach(r => { groups.result.add(r[0]); if (r[2]) groups.result.add(r[2]); if (typeof r[1] === 'string' && !/\d/.test(r[1])) groups.result.add(r[1]); }); if (o.note) groups.note.add(o.note); if (o.warn) groups.note.add(o.warn); if (o.table) o.table.head.forEach(h => groups.result.add(h)); } catch (e) {}
});
// extra result labels found in source (all branches): quoted strings in res rows are hard to catch statically, grab ['Label', ...] first elements
['geography.js','geography2.js','class12.js'].forEach(f => {
  const s = fs.readFileSync(path.join(root, f), 'utf8'); let m;
  const re = /\[\s*'((?:[^'\\]|\\.)+)'\s*,\s*[^\]]/g; while ((m = re.exec(s))) { const t = m[1].replace(/\\'/g, "'"); if (/^[A-Z]/.test(t) && t.length < 70 && !/^[A-Z]{1,3}$/.test(t)) groups.result.add(t); }
  const re2 = /throw fail\('((?:[^'\\]|\\.)*)'/g; while ((m = re2.exec(s))) groups.msg.add(m[1].replace(/\\'/g, "'"));
  const re3 = /(?:warn|note): '((?:[^'\\]|\\.)*)'/g; while ((m = re3.exec(s))) groups.note.add(m[1].replace(/\\'/g, "'"));
  const re4 = /warn: [^'\n]*\? '((?:[^'\\]|\\.)*)'/g; while ((m = re4.exec(s))) groups.note.add(m[1].replace(/\\'/g, "'"));
});
['Please enter a value','Please enter a valid number','Must be a whole number','Must be greater than zero','Cannot be negative','Must be greater than {0}','Must be between {0} and {1}','Must be at least {0}','Must be at most {0}','Enter a valid date and time','Enter a valid date','Result is not a finite number – check your inputs','The chart could not be drawn from these values','Unexpected error – please check your input','Invalid expression','Domain error','Cannot divide by zero','Overflow','Math error','Empty expression','Undefined (tan of 90°)','Factorial needs a non-negative whole number','Not a fraction'].forEach(x => groups.msg.add(x));
['SYLLABUS'].forEach(() => groups.learn.add(GC.Learn.SYLLABUS));
GC.Learn.formulas.forEach(f => { groups.learn.add(f[0]); groups.learn.add(f[1]); groups.learn.add(f[3]); });
GC.Learn.mcq.forEach(m => groups.learn.add(m[0])); GC.Learn.viva.forEach(v => groups.learn.add(v[0])); GC.Learn.notes.forEach(n => groups.learn.add(n[0])); GC.Learn.guide.forEach(n => groups.learn.add(n[0]));
GC.Learn.chapters.forEach(c => { groups.learn.add(c[0]); groups.learn.add(c[1]); }); GC.Learn.gens.forEach(g => groups.learn.add(g.title)); GC.Learn.glossary.forEach(g => groups.learn.add(g.t));
GC.Learn.gis.forEach(g => { groups.learn.add(g[0]); groups.learn.add(g[1]); groups.learn.add(g[2]); });
const which = process.argv[2];
if (which) { console.log(JSON.stringify([...groups[which]], null, 1)); }
else for (const k in groups) console.log(k.padEnd(8), groups[k].size);
module.exports = groups;
