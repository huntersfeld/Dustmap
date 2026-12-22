// Trigger log (DM only): every trigger, plate or lever that goes off is listed with the time, its map, its name, who set it
// off (or DM) and what changed, on other maps too. Skipped Ask me first cards are listed. Go to opens the map at the trigger;
// Undo puts back what it changed on every map (lights, doors, walls, hidden tokens, killed tokens, revealed fog), re-arms it,
// and names what it can't undo (a blast, the blood).
// Run after `python3 app/build_dustmap.py`.
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const {pathToFileURL}=require('url');
const PAGE=pathToFileURL(path.resolve(__dirname,'..','dustmap.html')).href;const OUT=path.join(__dirname,'output');fs.mkdirSync(OUT,{recursive:true});
const fail=m=>{throw new Error(m)};
(async()=>{const b=await chromium.launch();let code=0;
try{const ctx=await b.newContext({viewport:{width:1280,height:860}});await ctx.addInitScript('window.__starterExample=true');const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(PAGE);await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(1500);
await p.click('#more');await p.uncheck('#anim');await p.keyboard.press('Escape');
const S=()=>p.evaluate(()=>window.__dustmap());
const scr=async(x,y)=>{const d=await S(),box=await (await p.$('#map')).boundingBox();return[box.x+(x-d.cam.x)*d.Z,box.y+(y-d.cam.y)*d.Z]};
const clickMap=async(x,y)=>{const q=await scr(x,y);await p.mouse.click(...q);await p.waitForTimeout(150)};
const dragMap=async(from,to,n=12)=>{const a=await scr(...from),c=await scr(...to);await p.mouse.move(...a);await p.mouse.down();
  for(let k=1;k<=n;k++){await p.mouse.move(a[0]+(c[0]-a[0])*k/n,a[1]+(c[1]-a[1])*k/n);await p.waitForTimeout(20)}await p.mouse.up();await p.waitForTimeout(300)};
const lib=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dustmap-library')));
const idOf=async n=>(await lib()).maps.find(m=>m.name===n).id;
const stored=id=>p.evaluate(id=>JSON.parse(localStorage.getItem('dustmap-map:'+id)),id);
const curName=async()=>{const l=await lib();return l.maps.find(m=>m.id===l.cur).name};
const open=async n=>{await p.click('#libbtn');await p.click(`.libmap:has-text("${n}") button:has-text("Open")`);await p.waitForTimeout(600)};
const newMap=async n=>{await p.keyboard.press('n');await p.waitForTimeout(200);await p.selectOption('#newsize','20x14');await p.fill('#newname',n);await p.press('#newname','Enter');await p.waitForTimeout(900)};
const T=()=>p.evaluate(()=>window.__tlog.get());

if(!await p.isVisible('#tlogbtn'))fail('the DM has a Trigger log button');
await newMap('Cellar');
await p.evaluate(()=>{const st=window.__dustmap().st;st.tokens=[{s:4,x:200,y:120,o:0,id:'kbandit',hd:1},{s:5,x:120,y:184,o:0,id:'kvictim'}];
  st.objects.push({k:'lamp',x:56,y:40,v:0,off:1,id:'olamp'},{k:'door',x:296,y:40,v:0,id:'odoor'},{k:'iwall',x:120,y:104,w:3,h:1,id:'owall',nm:'Barrier'},
    {k:'zone',x:48,y:176,w:2,h:2,id:'ozone',nm:'Cellar alarm',rv:2,ra:[[0,8,3,13]],tg:[],msg:'Bells ring below!'},{k:'dynamite',x:280,y:200,v:0,id:'odyn'});
  st.fog=Array.from({length:20*14},(_,i)=>Math.floor(i/20)>=8&&i%20<=3?'1':'0').join('');window.__rooms.addObj({k:'rock',x:300,y:150,v:0})});
const cellar=await idOf('Cellar');
await newMap('Upstairs');
await p.evaluate(c=>{const st=window.__dustmap().st;st.tokens=[{s:0,x:24,y:104,o:0,id:'kharm'},{s:6,x:200,y:120,o:0,id:'kup'}];
  st.objects.push({k:'zone',x:96,y:96,w:2,h:2,id:'uz',nm:'Pull chain',rv:0,tg:[],kt:['kup'],msg:'A bell rings below.',
    xl:[{m:c,mN:'Cellar',id:'olamp'},{m:c,mN:'Cellar',id:'odoor'},{m:c,mN:'Cellar',id:'owall'},{m:c,mN:'Cellar',t:'kbandit'},{m:c,mN:'Cellar',t:'kvictim',a:'k'},{m:c,mN:'Cellar',id:'ozone'}]},
    {k:'zone',x:200,y:200,w:2,h:2,id:'uask',nm:'Creaky step',rv:0,tg:[],msg:'Creak.',ask:1,rep:1},
    {k:'zone',x:280,y:40,w:2,h:2,id:'udyn',nm:'Fuse wire',rv:0,tg:[],xl:[{m:c,mN:'Cellar',id:'odyn'}]});window.__rooms.addObj({k:'rock',x:300,y:150,v:0})},cellar);

// Harmonica walks into the zone: the log says who, where and what changed on both maps
await p.keyboard.press('v');await p.keyboard.press('Escape');await dragMap([24,94],[96,94]);await p.waitForTimeout(300);
let L=await T();if(L.length!==1)fail('one entry: '+JSON.stringify(L));
let e=L[0];
if(e.nm!=='Pull chain'||e.mN!=='Upstairs'||!/Harmonica/.test(e.by)||e.kind!=='fired')fail('entry names the trigger, map and who: '+JSON.stringify(e));
if(!e.said.some(x=>/on “Cellar”/.test(x))||!e.said.some(x=>/killed 1 token/.test(x)))fail('what changed, here and on the Cellar: '+JSON.stringify(e.said));
if(e.ch.length!==2)fail('changes on both maps: '+JSON.stringify(e.ch));
let c=await stored(cellar);const ob=id=>c.objects.find(o=>o.id===id);
if(ob('olamp').off||!ob('odoor').lock||!ob('owall').off||c.tokens.some(t=>t.id==='kvictim')||c.tokens.find(t=>t.id==='kbandit').hd||!ob('ozone').done)fail('the trigger did its work on the Cellar');
await p.click('#tlogbtn');if(!await p.isVisible('#triglog'))fail('the log opens');
const txt=await p.textContent('#triglog');if(!/Pull chain/.test(txt)||!/Upstairs/.test(txt)||!/Harmonica/.test(txt)||!/Cellar/.test(txt))fail('the panel shows the entry: '+txt);
await p.screenshot({path:path.join(OUT,'trigger_log_panel.png')});

// Undo: everything goes back, on both maps, and the trigger is re-armed
await p.click('#triglog .tl[data-n="'+e.n+'"] .tlundo');await p.waitForTimeout(300);
c=await stored(cellar);
if(!ob('olamp').off)fail('undo puts the Cellar lamp out');if(ob('odoor').lock)fail('undo unlocks the Cellar door');if(ob('owall').off)fail('undo turns the wall back on');
if(!c.tokens.find(t=>t.id==='kbandit').hd)fail('undo hides the bandit again');if(!c.tokens.some(t=>t.id==='kvictim'))fail('undo brings the killed token back');
if(ob('ozone').done)fail('undo re-arms the Cellar trigger');if(!c.fog||c.fog.slice(8*20,8*20+4)!=='1111')fail('undo hides the squares the Cellar trigger revealed');
let st=(await S()).st;if(st.objects.find(o=>o.id==='uz').done)fail('undo re-arms the trigger');if(!st.tokens.some(t=>t.id==='kup'))fail('undo brings back the token killed on this map');
L=await T();if(!L[0].undone)fail('the entry is marked undone');if(!/blood/.test(L[0].cant.join()))fail('what can’t be undone is named: '+JSON.stringify(L[0].cant));
if(!/Couldn’t undo/.test(await p.textContent('#portmsg')))fail('the DM is told what couldn’t be undone');
if(!await p.isDisabled('#triglog .tl[data-n="'+e.n+'"] .tlundo'))fail('an undone entry can’t be undone twice');

// a blast on another map can't be undone, and says so
await p.click('#tlogbtn');await clickMap(280,40);await p.keyboard.press('Enter');await p.click('#ztest');await p.click('#zdone');await p.waitForTimeout(300);
L=await T();e=L[L.length-1];if(e.nm!=='Fuse wire'||e.by!=='DM')fail('Set it off now is by the DM: '+JSON.stringify(e));
if(!e.cant.includes('the dynamite blast'))fail('a blast can’t be undone: '+JSON.stringify(e));
await p.click('#tlogbtn');if(!/Can’t undo the dynamite blast/.test(await p.textContent('#triglog')))fail('the panel says the blast can’t be undone');

// a skipped Ask me first card is logged
await p.click('#tlogbtn');st=(await S()).st;const h=st.tokens.find(t=>t.id==='kharm');await dragMap([h.x,h.y-10],[200,200-10]);
if(await p.isHidden('#zoneask'))fail('the Ask me first card shows');await p.click('#zaskip');
L=await T();e=L[L.length-1];if(e.kind!=='skip'||e.nm!=='Creaky step'||!/Harmonica/.test(e.by))fail('a skipped card is logged: '+JSON.stringify(e));
await p.click('#tlogbtn');if(!/skipped/.test(await p.textContent('#triglog')))fail('the panel shows the skip');

// Go to: from the Cellar, open Upstairs at the trigger
await open('Cellar');await p.click('#tlogbtn').catch(()=>{});if(!await p.isVisible('#triglog'))await p.click('#tlogbtn');
await p.click('#triglog .tl[data-n="'+L[0].n+'"] .tlgo');await p.waitForTimeout(500);
if(await curName()!=='Upstairs')fail('Go to opens the trigger’s map');
const d=await S();if(!d.sel||d.sel.type!=='obj'||d.st.objects[d.sel.i].id!=='uz')fail('Go to selects the trigger: '+JSON.stringify(d.sel));
const o=d.st.objects[d.sel.i],sx=(o.x-d.cam.x)*d.Z,sy=(o.y-d.cam.y)*d.Z;if(sx<100||sy<100||sx>1180||sy>760)fail('Go to brings the trigger into view');
// the log survives a reload (it's the DM's own), and never goes into the saved map
await p.reload();await p.waitForTimeout(1500);if((await T()).length!==L.length)fail('the log survives a reload');
if(JSON.stringify((await S()).st).includes('Pull chain” went'))fail('the log is not part of the map');

if(errs.length)fail('page errors: '+errs.join(' | '));
console.log('PASS: trigger log');
}catch(e){console.log('FAIL: '+e.message);code=1}
await b.close();process.exit(code)})();
