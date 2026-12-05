const {chromium}=require('playwright');const path=require('path');
(async()=>{
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:360,height:740},deviceScaleFactor:1});
const p=await ctx.newPage();const errs=[],reqs=[];
p.on('pageerror',e=>errs.push('PAGEERR '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text())});
p.on('request',r=>{if(!r.url().startsWith('file:')&&!r.url().startsWith('data:'))reqs.push(r.url())});
const url='file://'+path.resolve(__dirname,'../index.html');
await p.goto(url);await p.waitForTimeout(300);
const ids=await p.evaluate(()=>GC.calcs.map(c=>c.id));
console.log('ids',ids.length);
const bad=[];
for(const id of ids){
 await p.evaluate(i=>{location.hash='#/calc/'+i},id);await p.waitForTimeout(40);
 const r=await p.evaluate(()=>{const t=[...document.querySelectorAll('button')].find(x=>/example/i.test(x.textContent));if(!t)return 'noexample';t.click();
  const c=[...document.querySelectorAll('button')].find(x=>/^\s*calculate/i.test(x.textContent));if(c)c.click();
  const res=document.querySelector('.result-card .res');return (res&&res.textContent.trim().length>0)?'ok':'nores';});
 if(r!=='ok')bad.push(id+':'+r);
 const ov=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);if(ov)bad.push(id+':overflow');
}
console.log('bad',bad.join(' '));
for(const h of ['#/','#/sci','#/c12','#/formulas','#/glossary','#/history','#/favorites','#/settings','#/c12/mcq','#/c12/viva','#/c12/gis']){
 await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(150);
 const o=await p.evaluate(()=>[document.documentElement.scrollWidth>innerWidth+1,document.getElementById('view').textContent.length]);console.log(h,o.join(' '));}
for(const h of ['#/c12/examples','#/c12/practice','#/c12/notes','#/c12/guide','#/c12/chapters','#/c12/revision']){await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(150);console.log(h,await p.evaluate(()=>document.getElementById('view').textContent.length));}
for(const L of ['bn','hi','en']){await p.evaluate(l=>{GC.Store.setSetting('lang',l)},L);await p.evaluate(()=>{location.hash='#/settings'});await p.evaluate(()=>GC.App&&GC.App.render&&GC.App.render());await p.goto(url+'#/');await p.waitForTimeout(200);console.log(L,(await p.evaluate(()=>document.getElementById('view').textContent)).slice(0,90));}
console.log('errs',errs.slice(0,10),'ext requests',reqs.length);
await p.goto(url+'#/');await p.screenshot({path:'' + require('os').tmpdir() + '/geocalc-home.png'});
await p.goto(url+'#/sci');await p.screenshot({path:'' + require('os').tmpdir() + '/geocalc-sci.png'});
await b.close();})();
