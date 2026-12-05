const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const {pathToFileURL}=require('url');
// Lamps and levers in a live session: the DM places a signal lamp (it starts dark), a lever linked to it and a pressure plate
// linked to a second lamp. The player pulls the lever from the next square and the lamp lights for everyone; pushed back up it
// goes out. Stepping on the plate lights the other lamp. A lamp only answers a player's click once the DM lets players
// switch it. Uses tests/mock_claude_runtime.js in place of claude.ai's db / room / user.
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
  const cell=(x,y)=>[Math.floor(x/16),Math.floor(y/16)];

  const dm=await open('u_dm',{owner:true,admin:true});
  const p1=await open('u_p1');
  await dm.click('#mpbtn');await dm.click('#mpbody button:has-text("Start session")');
  await until(async()=>(await S(dm)).role==='dm','DM role');
  await until(async()=>(await S(p1)).role==='player','player role');
  await p1.waitForTimeout(500);if(await p1.locator('#mpmodal').isHidden())await p1.click('#mpbtn');await p1.locator('.mppick .tokbtn').nth(0).click();await p1.click('#mpplay');
  await until(async()=>{const s=store.get('live/session');return s&&s.assign&&s.assign['0']==='u_p1'},'assignment saved');
  await dm.click('#mpclose').catch(()=>{});await until(async()=>p1.evaluate(()=>document.getElementById('mpmodal').hidden),'picker closes');
  const mine=(await S(p1)).st.tokens.find(t=>t.s===0);
  const zx=Math.floor(mine.x/16)*16+56,zy=Math.floor(mine.y/16)*16-8;   // two squares right of the token's square

  const c=Math.floor(mine.x/16),r=Math.floor((mine.y-1)/16),at=(cc,rr)=>[cc*16+8,rr*16+8];
  const LAMP=at(c+1,r+1),LEVER=at(c+1,r),PLATE=at(c-3,r),LAMP2=at(c-3,r-2);
  const obj=async(p,k,[x,y])=>(await S(p)).st.objects.find(o=>o.k===k&&Math.abs(o.x-x)<6&&Math.abs(o.y-y)<6);

  // the DM places two signal lamps: they start dark and get an id
  await dm.keyboard.press('o');await dm.click('#oc-light');
  if(!(await dm.isVisible('#o-lamp')))fail('the Lights tab should have the signal lamp');
  await dm.click('#o-lamp');await clickMap(dm,...LAMP);await clickMap(dm,...LAMP2);
  let lamp=await obj(dm,'lamp',LAMP);if(!lamp||lamp.off!==1||!lamp.id)fail('a new lamp should start dark with an id: '+JSON.stringify(lamp));
  // a lever beside the token: it opens the trigger editor as a lever and links the lamp
  await dm.click('#oc-interact');if(!(await dm.isVisible('#o-lever')))fail('the Interact tab should have the lever');
  await dm.click('#o-lever');await clickMap(dm,...LEVER);
  if(await dm.isHidden('#zoneedit'))fail('placing a lever should open its editor');
  if(await dm.isVisible('#zonrow'))fail('a lever has no "Goes off when" row');
  if(await dm.isVisible('#zoneedit .zsize'))fail('a lever has no size row');
  if(!/pulls it/.test(await dm.textContent('#zhead')))fail('the editor should talk about pulling: '+await dm.textContent('#zhead'));
  if(await dm.inputValue('#zrep')!=='1')fail('a new lever works every time');
  await dm.click('#zlink');await clickMap(dm,LAMP[0],LAMP[1]-2);await dm.click('#zlink');
  if(!/1 lamp/.test(await dm.textContent('#zlinked')))fail('the lamp should be linked: '+await dm.textContent('#zlinked'));
  await dm.click('#zdone');
  let lever=await obj(dm,'lever',LEVER);if(!lever||lever.v!==0||!lever.id||lever.x!==LEVER[0]||lever.y!==LEVER[1]||(lever.tg||[]).length!==1)fail('lever: '+JSON.stringify(lever));
  // a pressure plate that lights the second lamp
  await dm.click('#o-plate');await clickMap(dm,...PLATE);await dm.click('#zlink');await clickMap(dm,LAMP2[0],LAMP2[1]-2);await dm.click('#zlink');await dm.click('#zdone');
  await dm.keyboard.press('v');await dm.keyboard.press('Escape');
  await until(async()=>await obj(p1,'lever',LEVER)&&await obj(p1,'lamp',LAMP2),'player gets the map with the lamps and the lever');

  // the lamp's glass, read off a page's canvas: lit amber or dark
  const glass=async(p,[x,y])=>p.evaluate(([x,y])=>{const d=window.__dustmap(),cv=document.getElementById('map'),k=cv.width/cv.clientWidth;
    const q=cv.getContext('2d').getImageData(Math.round((x-4+3.5-d.cam.x)*d.Z*k),Math.round((y-8+3.5-d.cam.y)*d.Z*k),1,1).data;return q[0]+q[1]+q[2]>500},[x,y]);
  await wait(300);if(await glass(p1,LAMP))fail('the lamp should start dark for the player');

  // the player pulls the lever: the lamp lights on both pages
  await clickMap(p1,...LEVER);
  await until(async()=>{const l=await obj(dm,'lever',LEVER),m=await obj(dm,'lamp',LAMP);return l.v===1&&!m.off},'the DM page pulls the lever and lights the lamp');
  await until(async()=>{const l=await obj(p1,'lever',LEVER),m=await obj(p1,'lamp',LAMP);return l.v===1&&!m.off},'player sees the lever down and the lamp lit');
  await wait(300);if(!(await glass(p1,LAMP)))fail('the player should see the lamp glow');
  if(!(await glass(dm,LAMP)))fail('the DM should see the lamp glow');
  await p1.screenshot({path:path.join(OUT,'lights_player_lit.png')});
  await dm.screenshot({path:path.join(OUT,'lights_dm_lit.png')});
  // pushed back up, the lamp goes out
  await wait(400);await clickMap(p1,...LEVER);
  await until(async()=>{const l=await obj(p1,'lever',LEVER),m=await obj(p1,'lamp',LAMP);return l.v===0&&m.off===1},'pushing the lever back up puts the lamp out');

  // a lamp ignores a player's click until the DM lets players switch it
  await wait(400);await clickMap(p1,LAMP[0],LAMP[1]);await wait(800);
  if(!(await obj(dm,'lamp',LAMP)).off)fail('players should not switch a lamp the DM did not open to them');
  await dm.keyboard.press('v');await clickMap(dm,LAMP[0],LAMP[1]);
  if(!(await dm.isVisible('#selbar [aria-label="Let players switch it"]')))fail('a selected lamp should offer Let players switch it');
  await dm.click('#selbar [aria-label="Let players switch it"]');await dm.keyboard.press('Escape');
  await until(async()=>(await obj(p1,'lamp',LAMP)).ps===1,'player gets the switchable lamp');
  await clickMap(p1,LAMP[0],LAMP[1]);
  await until(async()=>!(await obj(p1,'lamp',LAMP)).off,'the player lights the lamp themselves');

  // stepping on the plate lights the second lamp
  await dragMap(p1,[mine.x,mine.y-10],[PLATE[0],mine.y-10]);
  await until(async()=>!(await obj(p1,'lamp',LAMP2)).off,'the plate lights the second lamp');

  for(const p of pages)if(p.errs.length)fail(p.id+' page errors: '+p.errs.join(' | '));
  console.log('PASS: lamps and levers in a live session');
}catch(e){console.log('FAIL',e.message);code=1}finally{await b.close();process.exit(code)}})();
