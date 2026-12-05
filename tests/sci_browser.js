const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:360,height:740}});const p=await ctx.newPage();const errs=[];p.setDefaultTimeout(2500);
p.on('pageerror',e=>errs.push(e.message));
const url='file://'+path.resolve(__dirname,'../index.html');
await p.goto(url+'#/sci');await p.waitForTimeout(200);
const keys=await p.$$eval('.key',a=>a.map(x=>x.dataset.k));console.log('keys',keys.join(' '));
async function press(seq){for(const k of seq){await p.click(`.key[data-k="${k}"]`);}}
const disp=()=>p.evaluate(()=>{const d=document.querySelector('.sci-screen,.lcd,.sci-display');return d?d.innerText.replace(/\s+/g,' '):'?'});
const tests=[[['ac','1','2','add','3','mul','4','eq'],'24'],[['ac','sin','3','0','eq',],'0.5'],[['ac','hyp','sin','0','eq'],'0'],[['ac','2','pow','1','0','eq',],'1024'],[['ac','5','ncr','2','eq',],'10']];
for(const [s,exp] of tests){try{await press(s);console.log(s.join(' '),'=>',await disp(),'(exp',exp+')')}catch(e){console.log('FAIL',s.join(' '),e.message.split('\n')[0])}}
// favorites & history persistence
await p.goto(url+'#/calc/pop_density');await p.waitForTimeout(150);
await p.click('[data-act="example"]');await p.click('button[type=submit]');
const fav=await p.$('.icon-btn.star');if(fav)await fav.click();
await p.reload();await p.goto(url+'#/favorites');await p.waitForTimeout(150);
console.log('fav text',(await p.evaluate(()=>document.getElementById('view').textContent)).slice(0,100));
await p.goto(url+'#/history');await p.waitForTimeout(150);
console.log('hist',(await p.evaluate(()=>document.getElementById('view').textContent)).slice(0,100));
console.log('errs',errs);await b.close();})();
