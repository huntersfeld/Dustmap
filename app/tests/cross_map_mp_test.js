const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const {pathToFileURL}=require('url');
// Cross-map triggers in a live session: a lever on the DM's map links a lamp, a trigger and a hidden token in the Cellar,
// where Alex is (an open room the DM isn't looking at). Pulling it lights the lamp, the Cellar trigger goes off in its own
// room (Alex sees its message, Sam at home doesn't), and the token springs up for Alex. Pushing the lever back up puts the
// lamp out again. A Kill… link to a token in the Cellar kills it there.
// Uses tests/mock_claude_runtime.js in place of claude.ai's db / room / user.
const PAGE=pathToFileURL(path.resolve(__dirname,'..','dustmap.html')).href;
const OUT=path.join(__dirname,'output');fs.mkdirSync(OUT,{recursive:true});
const install=require('./mock_claude_runtime.js');
const fail=m=>{throw new Error(m)};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,what,ms=6000){const t0=Date.now();for(;;){const v=await fn();if(v)return v;if(Date.now()-t0>ms)fail('timed out: '+what);await wait(100)}}
const NAMES={u_dm:'Hunter',u_p1:'Alex',u_p2:'Sam'};

(async()=>{const b=await chromium.launch();let code=0;const pages=[];
try{
  const store=new Map(),pres=new Map();
  const broadcast=m=>Promise.all(pages.map(p=>p.evaluate(m=>window.__hubRecv&&window.__hubRecv(m),m).catch(()=>{})));
  async function open(id,{owner=false,admin=false}={}){
    const ctx=await b.newContext({viewport:{width:1280,height:860}});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
    await ctx.exposeBinding('__hubSend',async(src,m)=>{
      if(m.t==='hello'){await src.page.evaluate(m=>window.__hubRecv(m),{t:'init',store:[...store],peers:[...pres.values()]})}
      if(m.t==='set'){store.set(m.path,m.data);await broadcast(m)}
      if(m.t==='pres'){pres.set(m.peer,{peer:m.peer,by:m.by,kind:'viewer',guest:false,presence:m.presence});await broadcast(m)}});
    await ctx.addInitScript(`window.__starterExample=true;window.__names=${JSON.stringify(NAMES)};(${install.toString()})(${JSON.stringify({id,name:NAMES[id],owner,admin})})`);
    await p.goto(PAGE);await p.waitForTimeout(1200);pages.push(p);p.id=id;return p}
  const S=p=>p.evaluate(()=>window.__dustmap());
  const scr=async(p,x,y)=>{const d=await S(p),box=await (await p.$('#map')).boundingBox();return[box.x+(x-d.cam.x)*d.Z,box.y+(y-d.cam.y)*d.Z]};
  const clickMap=async(p,x,y)=>{await p.mouse.click(...await scr(p,x,y));await p.waitForTimeout(200)};
  const dragMap=async(p,from,to)=>{const a=await scr(p,...from),c=await scr(p,...to);await p.mouse.move(...a);await p.mouse.down();
    for(let k=1;k<=8;k++){await p.mouse.move(a[0]+(c[0]-a[0])*k/8,a[1]+(c[1]-a[1])*k/8);await p.waitForTimeout(30)}await p.mouse.up();await p.waitForTimeout(300)};
  const lib=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('dustmap-library')));
  const curName=async p=>{const l=await lib(p);return l.maps.find(m=>m.id===l.cur).name};
  const idOf=async(p,n)=>(await lib(p)).maps.find(m=>m.name===n).id;
  const rolls=p=>p.evaluate(()=>window.__rooms.rolls());
  const dm=await open('u_dm',{owner:true,admin:true});
  await dm.click('#more');await dm.uncheck('#anim');await dm.click('#more');
  const home=await curName(dm);
  await dm.keyboard.press('n');await dm.waitForTimeout(200);await dm.selectOption('#newsize','20x14');await dm.fill('#newname','Cellar');await dm.press('#newname','Enter');await dm.waitForTimeout(900);
  await dm.evaluate(()=>{window.__rooms.clearTokens();const st=window.__dustmap().st;
    st.tokens.push({s:4,x:200,y:120,o:0,id:'kbandit',hd:1},{s:5,x:120,y:184,o:0,id:'kvictim'});
    st.objects.push({k:'lamp',x:56,y:40,v:0,off:1,id:'olamp'},{k:'zone',x:48,y:184,w:2,h:2,id:'ozone',nm:'Cellar alarm',rv:0,tg:[],msg:'Bells ring below!',rep:1});
    window.__rooms.addObj({k:'rock',x:300,y:150,v:0})});
  await dm.keyboard.press('o');await dm.click('#oc-interact');await dm.click('#o-door');await clickMap(dm,296,40);await dm.selectOption('#ptto',{label:home});await dm.click('#ptdone');
  await dm.click('#libbtn');await dm.click('.libmap:has-text("'+home+'") button:has-text("Open")');await dm.waitForTimeout(700);
  let st=(await S(dm)).st;const W=st.cols*16,H=st.rows*16,dx=Math.floor((W-24)/16)*16+8,dy=Math.floor((H-24)/16)*16+8;
  await dm.click('#oc-interact');await dm.click('#o-door');await clickMap(dm,dx,dy);await dm.selectOption('#ptto',{label:'Cellar'});await dm.click('#ptdone');await dm.keyboard.press('v');
  const homeId=await idOf(dm,home),cellarId=await idOf(dm,'Cellar');
  // the lever at home, linked to the Cellar's lamp, trigger, hidden bandit, and a bandit it kills
  await dm.evaluate(c=>{window.__dustmap().st.objects.push({k:'lever',x:56,y:56,v:0,id:'hlever',nm:'Big lever',rep:1,rv:0,tg:[],
    xl:[{m:c,mN:'Cellar',id:'olamp'},{m:c,mN:'Cellar',id:'ozone'},{m:c,mN:'Cellar',t:'kbandit'},{m:c,mN:'Cellar',t:'kvictim',a:'k'}]});window.__rooms.addObj({k:'rock',x:300,y:160,v:0})},cellarId);

  const p1=await open('u_p1'),p2=await open('u_p2');
  await dm.click('#mpbtn');await dm.click('#mpbody button:has-text("Start session")');await dm.click('#mpclose').catch(()=>{});
  for(const[p,i]of[[p1,0],[p2,1]]){
    await until(async()=>(await S(p)).role==='player','player role');
    await until(async()=>(await S(p)).st.objects.some(o=>o.k==='door'),'player gets the map');
    await p.waitForTimeout(400);if(await p.locator('#mpmodal').isHidden())await p.click('#mpbtn');await p.locator('.mppick .tokbtn').nth(i).click();await p.click('#mpplay');
    await until(async()=>{const s=store.get('live/session');return s&&s.assign&&s.assign[String(i)]===p.id},'pick '+i);
    await until(async()=>p.evaluate(()=>document.getElementById('mpmodal').hidden),'picker closes')}
  // Alex walks into the Cellar; Sam and the DM stay home
  const a0=(await S(p1)).st.tokens.find(t=>t.s===0);
  await dragMap(p1,[a0.x,a0.y-10],[dx,dy-10]);
  await until(async()=>(await S(p1)).myRoom===cellarId&&(await S(p1)).st.cols===20,'Alex gets the Cellar');
  if(await curName(dm)!==home)fail('the DM stays home');
  if((await S(p1)).st.tokens.some(t=>t.id==='kbandit'))fail('Alex can’t see the hidden bandit yet');
  if(!(await S(p1)).st.objects.find(o=>o.id==='olamp').off)fail('the Cellar lamp starts dark');

  // the DM pulls the lever at home
  await clickMap(dm,56,56);await dm.keyboard.press('Enter');await dm.click('#ztest');await dm.click('#zdone');
  const dmMsg=await dm.textContent('#portmsg');if(!/on “Cellar”/.test(dmMsg))fail('the DM is told what happened in the Cellar: '+dmMsg);
  await until(async()=>!(await S(p1)).st.objects.find(o=>o.id==='olamp').off,'Alex sees the Cellar lamp light');
  await until(async()=>/Bells ring below/.test(await p1.textContent('#portmsg')),'the Cellar trigger’s message plays for Alex');
  await until(async()=>(await S(p1)).st.tokens.some(t=>t.id==='kbandit'),'the hidden bandit comes in for Alex');
  await until(async()=>!(await S(p1)).st.tokens.some(t=>t.id==='kvictim'),'the linked bandit dies in the Cellar');
  await p1.screenshot({path:path.join(OUT,'cross_map_player_cellar.png')});
  await wait(600);if(/Bells ring below/.test(await p2.textContent('#portmsg')))fail('Sam, at home, must not see the Cellar message');
  if((await S(p2)).st.objects.some(o=>o.id==='olamp'))fail('Sam never gets the Cellar map');
  // pushed back up: the lamp goes out again
  await clickMap(dm,56,56);await dm.keyboard.press('Enter');await dm.click('#ztest');await dm.click('#zdone');
  await until(async()=>(await S(p1)).st.objects.find(o=>o.id==='olamp').off,'the lamp goes out when the lever goes back up');

  // the DM's trigger log has the lever (pulled and pushed back up), with what it did in the Cellar
  let TL=await dm.evaluate(()=>window.__tlog.get());
  if(TL.length!==2||TL[0].nm!=='Big lever'||TL[0].kind!=='pulled'||TL[1].kind!=='pushed up'||!TL[0].said.some(x=>/on “Cellar”/.test(x)))fail('the DM’s log has the lever: '+JSON.stringify(TL));
  // Sam pulls a jammed lever at home: it does nothing, and the DM's log says so
  const sam=(await S(p2)).st.tokens.find(t=>t.s===1),jc=Math.floor(sam.x/16),jr=Math.floor((sam.y-1)/16),JL=[(jc+1)*16+8,jr*16+8];
  await dm.evaluate(([x,y])=>{window.__dustmap().st.objects.push({k:'lever',x,y,v:0,id:'jam',nm:'Rusty lever',rep:1,rv:0,tg:[],off:1});window.__rooms.addObj({k:'rock',x:300,y:170,v:0})},JL);
  await until(async()=>(await S(p2)).st.objects.some(o=>o.id==='jam'),'Sam sees the rusty lever');
  await clickMap(p2,...JL);
  await until(async()=>(await dm.evaluate(()=>window.__tlog.get())).some(e=>e.kind==='jam'&&e.nm==='Rusty lever'&&/Sam/.test(e.by)),'the jammed pull is logged with who pulled it');
  // players never get the log: no panel, no button, nothing in presence or the shared documents
  for(const q of [p1,p2]){if(await q.isVisible('#tlogbtn')||await q.isVisible('#triglog'))fail('players don’t see the trigger log');
    if((await q.evaluate(()=>window.__tlog.get())).some(e=>e.nm==='Big lever'||e.nm==='Rusty lever'))fail('a player page has log entries')}
  const shared=JSON.stringify([...store.values()])+JSON.stringify([...pres.values()]);if(/pushed up|"said"|Rusty lever” is jammed|"kind":"jam"/.test(shared))fail('the log must not reach shared documents or presence');

  const pe=pages.flatMap(q=>q.errs);if(pe.length)fail('page errors: '+pe.join(' | '));
  console.log('PASS: cross-map triggers in a live session');
}catch(e){console.log('FAIL',e.message);code=1}
await b.close();process.exit(code)})();
