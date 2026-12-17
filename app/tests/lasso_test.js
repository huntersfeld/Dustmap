const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const {pathToFileURL}=require('url');
// Lasso and thrown objects in a live session: a player ropes an enemy (it stays tied up on every page until the DM
// unties it, and a killable target is tied, not killed), misses with a drag that crosses nobody (the loop lands and is
// reeled in), and throws each of the objects from the picker (th[].o). Saves frame sheets to tests/output/lasso_*.png.
const PAGE=pathToFileURL(path.resolve(__dirname,'..','dustmap.html')).href;
const OUT=path.join(__dirname,'output');fs.mkdirSync(OUT,{recursive:true});
const install=require('./mock_claude_runtime.js');
const fail=m=>{throw new Error(m)};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,what,ms=6000){const t0=Date.now();for(;;){const v=await fn();if(v)return v;if(Date.now()-t0>ms)fail('timed out: '+what);await wait(100)}}
const NAMES={u_dm:'Hunter',u_p1:'Alex'};
const OBJS=['rock','bottle','knife','tomahawk','horseshoe','pan','chair','spittoon'];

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
  const clickMap=async(p,x,y)=>{await p.mouse.click(...await scr(p,x,y));await p.waitForTimeout(120)};
  const dblMap=async(p,x,y)=>{await p.mouse.dblclick(...await scr(p,x,y));await p.waitForTimeout(120)};

  const dm=await open('u_dm',{owner:true,admin:true});
  const kinds=await dm.evaluate(()=>window.dustmapAttack.kinds.map(k=>k.k));if(!kinds.includes('lasso'))fail('lasso should be a kind');
  const p1=await open('u_p1');
  await dm.click('#mpbtn');await dm.click('#mpbody button:has-text("Start session")');
  await until(async()=>(await S(dm)).role==='dm','DM role');
  await until(async()=>(await S(p1)).role==='player','player role');
  await p1.waitForTimeout(500);if(await p1.locator('#mpmodal').isHidden())await p1.click('#mpbtn');
  await p1.locator('.mppick .tokbtn').nth(0).click();await p1.click('#mpplay');   // Harmonica
  await until(async()=>{const s=store.get('live/session');return s&&s.assign&&s.assign['0']==='u_p1'},'assignment saved');
  await dm.click('#mpclose').catch(()=>{});await until(async()=>p1.evaluate(()=>document.getElementById('mpmodal').hidden),'picker closes');
  const mine=(await S(p1)).st.tokens.find(t=>t.s===0);
  const ex=Math.floor(mine.x/16)*16+72,ey=Math.floor(mine.y/16)*16+8;   // four squares right
  await dm.keyboard.press('t');await dm.click('#tg-Townsfolk');await dm.locator('#toks .sw').first().click();
  if(await dm.isVisible('#tokvars'))await dm.keyboard.press('Escape');
  await clickMap(dm,ex,ey);await dm.keyboard.press('Escape');
  const foe=await until(async()=>{const l=(await S(p1)).st.tokens;return l.find(t=>t.s!==0&&Math.abs(t.y-ey)<12&&Math.abs(t.x-ex)<12)},'player gets the enemy');
  // the DM marks it killable: a lasso still only ties it
  await dm.evaluate(id=>{const d=window.__dustmap();d.st.tokens.find(t=>t.id===id).kl='f'},foe.id);

  // zoom both pages on the scene
  for(const p of[p1,dm]){await p.mouse.move(...await scr(p,mine.x+36,mine.y-20));for(let i=0;i<6;i++){await p.mouse.wheel(0,-120);await wait(80)}await p.addStyleTag({content:'#hint{opacity:0}'});await wait(200)}
  const clip=async(p)=>{const a=await scr(p,mine.x-26,mine.y-58),c=await scr(p,foe.x+30,foe.y+12);return p.screenshot({clip:{x:a[0],y:a[1],width:c[0]-a[0],height:c[1]-a[1]}})};
  const last=async()=>{const th=(await S(p1)).th;return th[th.length-1]};

  // the picker has Lasso and the object row
  await p1.click('#t-attack');await until(async()=>p1.isVisible('#atkbtn'),'kind button');
  await p1.click('#atkbtn');await p1.screenshot({path:path.join(OUT,'lasso_picker.png')});
  await p1.click('#atk-lasso');if(!/Lasso/.test(await p1.textContent('#atkbtn')))fail('tray should show Lasso');

  // a hit
  const shots=[];const at=[60,200,330,480,640,800,1000,1500];let t0=Date.now();
  await dblMap(p1,foe.x,foe.y-6);t0=Date.now()-120;
  if((await last()).c!=='lasso'||(await last()).id!==foe.id)fail('should rope the enemy: '+JSON.stringify(await last()));
  for(const ms of at){const w=ms-(Date.now()-t0);if(w>0)await wait(w);shots.push(['hit',ms,await clip(p1)])}
  await until(async()=>{const t=(await S(dm)).st.tokens.find(t=>t.id===foe.id);return t&&t.tb===1},'DM page ties it');
  if(!(await S(dm)).st.tokens.find(t=>t.id===foe.id))fail('a lasso must not kill');
  await until(async()=>{const t=(await S(p1)).st.tokens.find(t=>t.id===foe.id);return t&&t.tb===1},'player sees it tied');
  await wait(600);shots.push(['tied (player)','',await clip(p1)]);shots.push(['tied (DM)','',await clip(dm)]);

  // a miss: double-click up and right, over the enemy's head
  await wait(400);{const z=await scr(p1,mine.x+44,mine.y-44);await p1.mouse.move(...z,{steps:4});await wait(80);
    shots.push(['aim','',await clip(p1)]);await p1.mouse.dblclick(...z);t0=Date.now()}
  if((await last()).id!=='')fail('double-click over its head should miss: '+JSON.stringify(await last()));
  for(const ms of[300,600,900,1200,1600]){const w=ms-(Date.now()-t0);if(w>0)await wait(w);shots.push(['miss',ms,await clip(p1)])}

  // untie: the DM selects it and presses Untie
  await dm.keyboard.press('v');await clickMap(dm,foe.x,foe.y-8);await until(async()=>dm.isVisible('#selbar button[aria-label="Untie"]'),'Untie in the selection bar');
  await dm.screenshot({path:path.join(OUT,'lasso_untie_bar.png')});
  await dm.click('#selbar button[aria-label="Untie"]');
  await until(async()=>{const t=(await S(p1)).st.tokens.find(t=>t.id===foe.id);return t&&!t.tb},'player sees it untied');

  // thrown objects: each one rides on the throw
  const obj=[];await dm.evaluate(id=>{const d=window.__dustmap();delete d.st.tokens.find(t=>t.id===id).kl},foe.id);
  for(const k of OBJS){await p1.click('#atkbtn');await p1.click('#thobj-'+k);
    if(!/Throw/.test(await p1.textContent('#atkbtn')))fail('picking an object picks Throw');
    await wait(380);await clickMap(p1,foe.x,foe.y-6);const e=await last();if(e.c!=='thrown'||e.o!==k)fail('throw should carry '+k+': '+JSON.stringify(e));
    await wait(170);obj.push([k,'',await clip(p1)]);await until(async()=>(await S(dm)).hits>0||(await S(dm)).throws>0,'DM plays it');await wait(500)}
  if(await p1.evaluate(()=>localStorage.getItem('dustmap-throwobj'))!=='spittoon')fail('object pick should be remembered');

  const sheet=await b.newPage({viewport:{width:1400,height:900}});
  const fig=l=>l.map(([k,ms,buf])=>`<figure><img src="data:image/png;base64,${buf.toString('base64')}"><figcaption>${k}${ms!==''?' · '+ms+' ms':''}</figcaption></figure>`).join('');
  await sheet.setContent(`<style>body{background:#1d1b22;color:#ddd;font:13px sans-serif;margin:8px;display:grid;grid-template-columns:repeat(4,1fr);gap:6px}figure{margin:0}img{width:100%;image-rendering:pixelated}</style>${fig(shots)}`);
  await sheet.screenshot({path:path.join(OUT,'lasso_sheet.png'),fullPage:true});
  await sheet.setContent(`<style>body{background:#1d1b22;color:#ddd;font:13px sans-serif;margin:8px;display:grid;grid-template-columns:repeat(4,1fr);gap:6px}figure{margin:0}img{width:100%;image-rendering:pixelated}</style>${fig(obj)}`);
  await sheet.screenshot({path:path.join(OUT,'lasso_objects.png'),fullPage:true});
  for(const p of pages)if(p.errs.length)fail(p.id+' page errors: '+p.errs.join(' | '));
  console.log('PASS: lasso and thrown objects');
}catch(e){console.log('FAIL',e.message);code=1}finally{await b.close();process.exit(code)}})();
