// Cross-map triggers: a zone, plate or lever can link doors, lights, dynamite, invisible walls, hidden tokens and other
// triggers on another map (Link…, open the other map, click the target), and kill tokens (Kill…) on its own map or another.
// The target map works whether it's on screen or only in the library. A lever pushed back up undoes its cross-map lights,
// doors and walls. A linked trigger on another map goes off there (its message and reveal). Importing a library file
// points doors and links at the maps from that import, even renamed “(2)”.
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
const lib=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dustmap-library')));
const idOf=async n=>(await lib()).maps.find(m=>m.name===n).id;
const stored=id=>p.evaluate(id=>JSON.parse(localStorage.getItem('dustmap-map:'+id)),id);
const curName=async()=>{const l=await lib();return l.maps.find(m=>m.id===l.cur).name};
const open=async n=>{await p.click('#libbtn');await p.click(`.libmap:has-text("${n}") button:has-text("Open")`);await p.waitForTimeout(600)};
const newMap=async n=>{await p.keyboard.press('n');await p.waitForTimeout(200);await p.selectOption('#newsize','20x14');await p.fill('#newname',n);await p.press('#newname','Enter');await p.waitForTimeout(900)};

// the Cellar: a dark lamp, an unlocked door, dynamite, an invisible wall, a hidden bandit, a bandit to kill, a lever,
// and a fogged room behind a zone with a message
await newMap('Cellar');
await p.evaluate(()=>{const d=window.__dustmap(),st=d.st;st.tokens=[{s:4,x:200,y:120,o:0,id:'kbandit',hd:1},{s:5,x:120,y:184,o:0,id:'kvictim'}];
  st.objects.push({k:'lamp',x:56,y:40,v:0,off:1,id:'olamp'},{k:'door',x:296,y:40,v:0,id:'odoor'},{k:'dynamite',x:232,y:200,v:0,id:'odyn'},
    {k:'iwall',x:120,y:104,w:3,h:1,id:'owall',nm:'Barrier'},{k:'lever',x:280,y:200,v:0,id:'olever',nm:'Cellar lever',rep:1,rv:0,tg:['olamp']},
    {k:'zone',x:48,y:176,w:2,h:2,id:'ozone',nm:'Cellar alarm',rv:2,ra:[[0,8,3,13]],tg:[],msg:'Bells ring below!'});
  st.fog='0'.repeat(20*14).split('').map((c,i)=>Math.floor(i/20)>=8&&i%20<=3?'1':'0').join('');window.__rooms.addObj({k:'rock',x:300,y:150,v:0})});
const cellar=await idOf('Cellar');
// Upstairs: the trigger
await newMap('Upstairs');
await p.evaluate(()=>{window.__dustmap().st.tokens=[{s:6,x:200,y:120,o:0,id:'kup'}]});
await p.keyboard.press('o');await p.click('#oc-interact');await p.click('#o-zone');await clickMap(90,90);
if(await p.isHidden('#zoneedit'))fail('placing a zone opens its editor');
await p.fill('#zname','Pull chain');await p.fill('#zmsg','A bell rings somewhere below.');

// ---- link on another map: Link…, open the Cellar, click the lamp: back upstairs with the editor open ----
await p.click('#zlink');await open('Cellar');
if(await curName()!=='Cellar')fail('opening another map while linking should go there');
if(!/links to here/.test(await p.textContent('#portmsg')))fail('the DM is told to click the target: '+await p.textContent('#portmsg'));
await clickMap(56,40);await p.waitForTimeout(500);
if(await curName()!=='Upstairs')fail('after the click the DM goes back to the trigger');
if(await p.isHidden('#zoneedit'))fail('the editor reopens');
let z=(await S()).st.objects.find(o=>o.k==='zone');
if(!z.xl||z.xl.length!==1||z.xl[0].m!==cellar||z.xl[0].mN!=='Cellar'||z.xl[0].id!=='olamp')fail('the link stores the map id, name and target: '+JSON.stringify(z.xl));
if(!/On “Cellar”: Signal lamp/.test(await p.textContent('#zxl')))fail('the editor lists the link: '+await p.textContent('#zxl'));
// more links the same way: the door, the dynamite, the wall, the hidden bandit, the Cellar zone
for(const [x,y] of [[296,40],[232,198],[120,104],[200,110],[48,176]]){await p.click('#zlink');await open('Cellar');await clickMap(x,y);await p.waitForTimeout(400)}
// Kill… on another map
await p.click('#zkill');await open('Cellar');await clickMap(120,174);await p.waitForTimeout(400);
// Kill… on this map
await p.click('#zkill');await clickMap(200,110);await p.click('#zkill');
z=(await S()).st.objects.find(o=>o.k==='zone');
const want=['olamp','odoor','odyn','owall','t:kbandit','ozone','t:kvictim'];const got=z.xl.map(e=>e.id||'t:'+e.t);
if(JSON.stringify(got)!==JSON.stringify(want))fail('all the links: '+JSON.stringify(z.xl));
if(z.xl.find(e=>e.t==='kvictim').a!=='k'||z.xl.find(e=>e.t==='kbandit').a)fail('kill vs reveal: '+JSON.stringify(z.xl));
if(!z.kt||z.kt[0]!=='kup')fail('kill on this map: '+JSON.stringify(z.kt));
await p.screenshot({path:path.join(OUT,'cross_map_editor.png')});
// unlinking from the list, then link it again
await p.click('#zxl li:has-text("Signal lamp") .ib');z=(await S()).st.objects.find(o=>o.k==='zone');if(z.xl.some(e=>e.id==='olamp'))fail('× unlinks');
await p.click('#zlink');await open('Cellar');await clickMap(56,40);await p.waitForTimeout(400);
// Esc cancels linking on the other map
await p.click('#zlink');await open('Cellar');await p.keyboard.press('Escape');await clickMap(300,150);await p.waitForTimeout(300);
if(await curName()!=='Cellar')fail('Esc should cancel without going back');await open('Upstairs');
z=(await S()).st.objects.find(o=>o.k==='zone');if(z.xl.length!==7)fail('a cancelled link adds nothing: '+z.xl.length);
let c=await stored(cellar);if(!c.tokens.find(t=>t.id==='kbandit').hd)fail('a linked token stays hidden');

// ---- set it off while the Cellar is only in the library ----
await p.keyboard.press('v');await clickMap(90,90);await p.keyboard.press('Enter');await p.click('#ztest');await p.waitForTimeout(400);
const msg=await p.textContent('#portmsg');if(!/on “Cellar”/.test(msg))fail('the DM is told what happened on the Cellar: '+msg);
c=await stored(cellar);
const ob=id=>c.objects.find(o=>o.id===id);
if(ob('olamp').off)fail('the lamp on the Cellar is lit');
if(!ob('odoor').lock)fail('the door on the Cellar is locked');
if(ob('odyn'))fail('the dynamite on the Cellar went off');if(!c.ops.some(o=>o.blast))fail('the blast left a crater');
if(!ob('owall').off)fail('the invisible wall is off');
const bandit=c.tokens.find(t=>t.id==='kbandit');if(!bandit||bandit.hd)fail('the hidden bandit is revealed');
if(c.tokens.some(t=>t.id==='kvictim'))fail('the linked token on the Cellar is killed');
if(!ob('ozone').done)fail('the Cellar zone went off (once, now spent)');
if(c.fog&&c.fog.slice(8*20,8*20+4)!=='0000')fail('the Cellar zone revealed its marked area');
if((await S()).st.tokens.some(t=>t.id==='kup'))fail('the token on this map is killed');

// ---- a lever pushed back up undoes its cross-map lights, doors and walls; the target map is on screen this time ----
await p.evaluate(()=>{const st=window.__dustmap().st;st.objects.push({k:'lever',x:280,y:200,v:0,id:'uplever',nm:'Upstairs lever',rep:1,rv:0,tg:[],dr:'unlock',xl:[]})});
await p.evaluate(c=>{const o=window.__dustmap().st.objects.find(o=>o.id==='uplever');o.xl=[{m:c,mN:'Cellar',id:'olamp'},{m:c,mN:'Cellar',id:'odoor'},{m:c,mN:'Cellar',id:'owall'},{m:c,mN:'Cellar',id:'olever'}]},cellar);
// reset the Cellar: lamp dark, door locked, wall on
await open('Cellar');await p.evaluate(()=>{const st=window.__dustmap().st;const f=id=>st.objects.find(o=>o.id===id);f('olamp').off=1;f('odoor').lock=1;delete f('owall').off;window.__rooms.addObj({k:'rock',x:300,y:160,v:0})});
await open('Upstairs');
const pull=async()=>{await p.keyboard.press('v');await clickMap(280,200);await p.keyboard.press('Enter');await p.click('#ztest');await p.waitForTimeout(300);await p.click('#zdone')};
await pull();c=await stored(cellar);
if(ob('olamp').off||ob('odoor').lock||!ob('owall').off)fail('pulled down: lamp lit, door unlocked, wall off: '+JSON.stringify([ob('olamp'),ob('odoor'),ob('owall')]));
if(ob('olever').v!==1)fail('the lever on the Cellar was pulled too');
await pull();c=await stored(cellar);
if(!ob('olamp').off||!ob('odoor').lock||ob('owall').off)fail('pushed back up: lamp out, door locked, wall on: '+JSON.stringify([ob('olamp'),ob('odoor'),ob('owall')]));
if(ob('olever').v!==0)fail('the Cellar lever goes back up with it');

// ---- import: doors and links point at the maps from the same file, even renamed ----
await p.evaluate(c=>{const st=window.__dustmap().st;st.objects.push({k:'door',x:24,y:40,v:0,id:'updoor',to:c,toN:'Cellar'})},cellar);
await open('Cellar');await open('Upstairs');
const upId=await idOf('Upstairs');
const file=await p.evaluate(([a,b])=>JSON.stringify({format:'dustmap',kind:'library',version:1,exported:'x',maps:[{name:'Upstairs',id:a,map:JSON.parse(localStorage.getItem('dustmap-map:'+a))},{name:'Cellar',id:b,map:JSON.parse(localStorage.getItem('dustmap-map:'+b))}]}),[upId,cellar]);
// and an older file with no ids: matched by name
const old=JSON.parse(file);old.maps.forEach(m=>delete m.id);
for(const text of [file,JSON.stringify(old)]){
  await p.click('#libbtn');await p.evaluate(()=>{document.getElementById('libtx').open=true});await p.fill('#libtext',text);await p.click('#libpaste');await p.waitForTimeout(400);await p.click('#libclose');
  const L=await lib(),ups=L.maps.filter(m=>/^Upstairs \(\d\)$/.test(m.name)),cels=L.maps.filter(m=>/^Cellar \(\d\)$/.test(m.name));
  const up2=ups[ups.length-1],cel2=cels[cels.length-1];if(!up2||!cel2)fail('import adds renamed copies: '+L.maps.map(m=>m.name));
  const u=await stored(up2.id),d=u.objects.find(o=>o.id==='updoor'),zz=u.objects.find(o=>o.k==='zone');
  if(d.to!==cel2.id||d.toN!==cel2.name)fail('the imported door points at the imported Cellar: '+JSON.stringify(d)+' '+cel2.id);
  if(zz.xl.some(e=>e.m!==cel2.id||e.mN!==cel2.name))fail('the imported links point at the imported Cellar: '+JSON.stringify(zz.xl))}

if(errs.length)fail('page errors: '+errs.join(' | '));
console.log('PASS: cross-map triggers');
}catch(e){console.log('FAIL: '+e.message);code=1}
await b.close();process.exit(code)})();
