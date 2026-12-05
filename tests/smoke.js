const GC = require('./load.js');
let bad = 0;
console.log('calculators:', GC.calcs.length);
GC.calcs.forEach(c => {
  const raw = {};
  c.fields.forEach(f => { if (f.def != null) raw[f.k] = f.def; if (f.t === 'sel') raw[f.k] = f.def; if (f.u) raw[f.k + '_u'] = f.ud; });
  Object.assign(raw, c.ex || {});
  try {
    const r = GC.Engine.exec(c, raw);
    if (!r.out.res || !r.out.res.length || !r.out.steps || !r.out.steps.length) throw new Error('no result/steps');
    if (!c.title || !c.desc || !c.formula || !c.vars) throw new Error('missing metadata');
  } catch (e) { bad++; console.log('FAIL', c.id, GC.Engine.errText(e), e.stack.split('\n')[1]); }
});
console.log(bad ? bad + ' failures' : 'all examples OK');
