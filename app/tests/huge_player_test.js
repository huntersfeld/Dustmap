const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const {pathToFileURL}=require('url');
// Playing a Huge token (the Abyssal Tyrant) in a live session: once the DM's page puts it on the map, the player's tray shows it
// (with Add your character), and clicking an enemy standing right next to it throws at it, instead of grabbing the Tyrant's wide pick box.
// Uses tests/mock_claude_runtime.js in place of claude.ai's db / room / user.
const PAGE=pathToFileURL(path.resolve(__dirname,'..','dustmap.html')).href;
const OUT=path.join(__dirname,'output');fs.mkdirSync(OUT,{recursive:true});
const install=require('./mock_claude_runtime.js');
const fail=m=>{throw new Error(m)};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,what,ms=6000){const t0=Date.now();for(;;){const v=await fn();if(v)return v;if(Date.now()-t0>ms)fail('timed out: '+what);await wait(100)}}
const NAMES={u_dm:'Hunter',u_p1:'Alex'};

(async()=>{const b=await chromium.launch();let code=0;
try{
  const store=new Map(),pres=new Map(),pages=[];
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
  const GRIDPX=16;const cell=(x,y)=>[Math.floor(x/16),Math.floor(y/16)];

  const dm=await open('u_dm',{owner:true,admin:true});
  const p1=await open('u_p1');
  await dm.click('#mpbtn');await dm.click('#mpbody button:has-text("Start session")');
  await until(async()=>(await S(dm)).role==='dm','DM role');
  await until(async()=>(await S(p1)).role==='player','player role');
  await dm.click('#mpclose').catch(()=>{});await wait(300);
  // the DM drops a rattlesnake first, so the Tyrant (added when the player picks it) ends up after it in the token list
  await dm.keyboard.press('t');await dm.click('#tg-Enemies');await dm.click('#toks .sw[aria-label="Rattlesnake"]');
  if(await dm.isVisible('#tokvars'))await dm.click('#tk-44');
  {const c=(await S(dm)).st.tokens[0];await clickMap(dm,c.x+120,c.y-40)}await dm.keyboard.press('Escape');await dm.keyboard.press('v');
  const snake=await until(async()=>(await S(p1)).st.tokens.find(t=>t.s===44),'player gets the rattlesnake');

  // the player picks the Abyssal Tyrant, which isn't on the map yet: the DM's page adds it
  const TY=226;
  await p1.waitForTimeout(500);if(await p1.locator('#mpmodal').isHidden())await p1.click('#mpbtn');
  await p1.locator('.mppick .tokbtn').nth(TY).click();await p1.click('#mpplay');
  await until(async()=>{const s=store.get('live/session');return s&&s.assign&&s.assign[String(TY)]==='u_p1'},'assignment saved');
  await until(async()=>(await S(p1)).st.tokens.some(t=>t.s===TY),'player gets the Tyrant');
  await until(async()=>p1.evaluate(()=>document.getElementById('mpmodal').hidden),'picker closes');
  await until(async()=>p1.evaluate(()=>!!document.querySelector('#pane-mine #mychar')),'tray shows the Tyrant and Add your character (not Pick a token)');
  if(await p1.locator('#pane-mine button:has-text("Pick a token")').count())fail('tray still says Pick a token');
  if(!await p1.locator('#pane-mine .tok').count())fail('tray should show the Tyrant');

  // walk it right up to the snake, then click the snake: it throws (the click lands inside the Tyrant's pick box too)
  const ty=(await S(p1)).st.tokens.find(t=>t.s===TY);
  await p1.keyboard.press('v');await dragMap(p1,[ty.x,ty.y-10],[snake.x-24,snake.y-10]);await wait(600);
  const me=(await S(p1)).st.tokens.find(t=>t.s===TY);if(Math.abs(me.x-snake.x)>GRIDPX*2)fail('the Tyrant should stand next to the snake');
  const n0=(await S(p1)).th.length;await clickMap(p1,snake.x,snake.y-6);
  await until(async()=>(await S(p1)).th.length>n0,'clicking the enemy beside the Tyrant throws at it');
  const moved=(await S(p1)).st.tokens.find(t=>t.s===TY);if(moved.x!==me.x||moved.y!==me.y)fail('the click should not move the Tyrant');
  await until(async()=>{const d=await S(dm);return d.throws>0||d.hits>0},'the DM sees the throw');
  // clicking the Tyrant itself (away from the snake) still drags it
  await dragMap(p1,[me.x-20,me.y-40],[me.x-52,me.y-40]);await wait(400);
  if((await S(p1)).st.tokens.find(t=>t.s===TY).x===me.x)fail('the Tyrant should still drag from its own body');
  await p1.screenshot({path:path.join(OUT,'huge_player.png')});
  for(const p of [dm,p1])if(p.errs.length)fail('page errors on '+p.id+': '+p.errs.join('; '));
  console.log('huge player test passed');
}catch(e){console.error(e);code=1}finally{await b.close();process.exit(code)}})();
