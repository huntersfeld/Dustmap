const {chromium}=require('playwright');const path=require('path');const {pathToFileURL}=require('url');
// The DM's ⋯ menu no longer opens built-in maps or the example; the Maps dialog still has every built-in map.
const PAGE=pathToFileURL(path.resolve(__dirname,'..','dustmap.html')).href;
const fail=m=>{throw new Error(m)};
(async()=>{const b=await chromium.launch();let code=0;
try{const p=await b.newPage({viewport:{width:1280,height:860}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(PAGE);await p.waitForTimeout(1200);
await p.click('#more');
const items=await p.$$eval('#menu .mi',els=>els.filter(e=>e.offsetParent).map(e=>e.textContent.trim()));
for(const gone of ['Load example map','Open the tour map','Open the cave dungeon','Open Hunter’s canyon maze','Open Outlaw Gorge'])if(items.some(t=>t.includes(gone)))fail('menu still has '+gone);
for(const id of ['example','tour','cave','canyon','gorge'])if(await p.$('#'+id))fail('#'+id+' should be gone');
for(const keep of ['Reroll details','Snapshot','Clear map'])if(!items.some(t=>t.includes(keep)))fail('menu lost '+keep+': '+items.join(' | '));
await p.click('#more');await p.click('#libbtn');
for(const [id,name] of [['libtour','Dustmap tour'],['libcave','Rattlesnake Deep'],['libcanyon','Hunter’s canyon maze'],['libgorge','Outlaw Gorge']]){
  if(!await p.isVisible('#libmodal'))await p.click('#libbtn');
  await p.click('#'+id);await p.waitForTimeout(1500);
  const t=await p.title();if(!t.includes(name))fail(id+' should open '+name+', title is '+t)}
if(errs.length)fail('page errors: '+errs.join('; '));
console.log('dm menu test passed');
}catch(e){console.error('FAIL:',e.message);code=1}finally{await b.close();process.exit(code)}})();
