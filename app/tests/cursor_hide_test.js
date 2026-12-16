const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const {pathToFileURL}=require('url');
// Hide my cursor: the DM's button under Ping (and C) stops their mouse position reaching players; pings still do.
// Players don't get the button, and the choice is remembered on the DM's browser.
// Uses tests/mock_claude_runtime.js in place of claude.ai's db / room / user.
const PAGE=pathToFileURL(path.resolve(__dirname,'..','dustmap.html')).href;
const OUT=path.join(__dirname,'output');fs.mkdirSync(OUT,{recursive:true});
const install=require('./mock_claude_runtime.js');
const fail=m=>{throw new Error(m)};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,what,ms=5000){const t0=Date.now();for(;;){const v=await fn();if(v)return v;if(Date.now()-t0>ms)fail('timed out: '+what);await wait(100)}}
const NAMES={u_dm:'Hunter',u_p1:'Alex',u_p2:'Sam'};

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
  const pick=async(p,i)=>{await p.waitForTimeout(500);if(await p.locator('#mpmodal').isHidden())await p.click('#mpbtn');
    await p.locator('.mppick .tokbtn').nth(i).click();await p.click('#mpplay')};   // players choose their own token; no DM step
  const S=p=>p.evaluate(()=>window.__dustmap());
  const scr=async(p,x,y)=>{const d=await S(p),box=await (await p.$('#map')).boundingBox();return[box.x+(x-d.cam.x)*d.Z,box.y+(y-d.cam.y)*d.Z]};
  const dragMap=async(p,from,to)=>{const a=await scr(p,...from),c=await scr(p,...to);await p.mouse.move(...a);await p.mouse.down();
    for(let k=1;k<=8;k++){await p.mouse.move(a[0]+(c[0]-a[0])*k/8,a[1]+(c[1]-a[1])*k/8);await p.waitForTimeout(30)}await p.mouse.up();await p.waitForTimeout(300)};

  const dm=await open('u_dm',{owner:true,admin:true});
  const p1=await open('u_p1');
  await dm.click('#mpbtn');await dm.click('#mpbody button:has-text("Start session")');
  await until(async()=>(await S(dm)).role==='dm','DM role');
  await until(async()=>(await S(p1)).role==='player','player role');
  await dm.click('#mpclose').catch(()=>{});await p1.click('#mpclose').catch(()=>{});
  const dmCur=()=>{for(const v of pres.values())if(v.by==='u_dm')return v.presence&&v.presence.cur;return undefined};
  // the button sits right after Ping, and only the DM has it
  const order=await dm.evaluate(()=>[...document.querySelectorAll('#tools .ib')].filter(b=>!b.hidden).map(b=>b.id));
  if(order[order.indexOf('t-ping')+1]!=='t-curhide')fail('Hide cursor should come right after Ping: '+order.join(','));
  if(await p1.isVisible('#t-curhide'))fail('players should not get the Hide cursor button');
  if((await dm.getAttribute('#t-curhide','aria-pressed'))!=='false')fail('cursor should show by default');
  // moving over the map sends the DM's cursor
  const mv=async(x,y)=>{const c=await scr(dm,x,y);await dm.mouse.move(c[0],c[1]);await dm.waitForTimeout(250)};
  await mv(150,150);await mv(160,155);
  await until(()=>Array.isArray(dmCur()),'DM cursor is shared');
  // hide it with the button: presence drops the cursor at once, and it stays gone while moving
  await dm.click('#t-curhide');
  if((await dm.getAttribute('#t-curhide','aria-pressed'))!=='true')fail('button should show pressed');
  if((await dm.getAttribute('#t-curhide','aria-label'))!=='Show my cursor')fail('label should flip to Show my cursor');
  await until(()=>!Array.isArray(dmCur()),'DM cursor hidden');
  await mv(200,180);await mv(220,190);await wait(300);
  if(Array.isArray(dmCur()))fail('cursor came back while hidden');
  if(!(await dm.evaluate(()=>localStorage.getItem('dustmap-curhide')==='1')))fail('choice not remembered');
  // a ping still goes through
  const before=(await S(p1)).pings.length;
  await dm.keyboard.press('p');{const c=await scr(dm,200,180);await dm.mouse.click(c[0],c[1])}
  await until(async()=>(await S(p1)).pings.length>before,'player sees the DM ping while the cursor is hidden');
  await dm.keyboard.press('v');
  // C turns it back on; players pressing C do nothing
  await p1.keyboard.press('c');await wait(200);if((await p1.evaluate(()=>localStorage.getItem('dustmap-curhide')))==='1')fail('player C should not toggle');
  await dm.keyboard.press('c');await mv(210,185);
  await until(()=>Array.isArray(dmCur()),'C shows the cursor again');
  if((await dm.getAttribute('#t-curhide','aria-pressed'))!=='false')fail('button should be unpressed again');
  await dm.screenshot({path:path.join(OUT,'curhide_rail.png'),clip:{x:0,y:200,width:300,height:460}});
  for(const p of pages)if(p.errs.length)fail(p.id+' page errors: '+p.errs.join('; '));
  console.log('PASS: DM hide cursor');
}catch(e){console.error('FAIL:',e.message);code=1}
finally{await b.close();process.exit(code)}})();
