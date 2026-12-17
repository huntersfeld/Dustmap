const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const {pathToFileURL}=require('url');
// Players' cursors: hidden from everyone by default. The DM's Show players' cursors button in the Play together dialog
// turns them on for the session (live/session pc); the DM's own cursor is unaffected.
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
  const p1=await open('u_p1');const p2=await open('u_p2');
  await dm.click('#mpbtn');await dm.click('#mpbody button:has-text("Start session")');
  await until(async()=>(await S(dm)).role==='dm','DM role');
  await until(async()=>(await S(p1)).role==='player','player role');
  await until(async()=>(await S(p2)).role==='player','player 2 role');
  await dm.click('#mpclose').catch(()=>{});await p1.click('#mpclose').catch(()=>{});await p2.click('#mpclose').catch(()=>{});
  const curOf=id=>{for(const v of pres.values())if(v.by===id)return v.presence&&v.presence.cur;return undefined};
  const mv=async(p,x,y)=>{const c=await scr(p,x,y);await p.mouse.move(c[0],c[1]);await p.waitForTimeout(250)};
  // drawn cursors: count the cursor arrows each page paints, by hooking the label text
  for(const p of pages)await p.evaluate(()=>{const f=CanvasRenderingContext2D.prototype.fillText;window.__labels=new Set();
    CanvasRenderingContext2D.prototype.fillText=function(t,...a){window.__labels.add(String(t));return f.call(this,t,...a)}});
  const sees=async(p,name)=>{await p.evaluate(()=>window.__labels.clear());await p.waitForTimeout(300);return p.evaluate(n=>window.__labels.has(n),name)};
  // default: players' cursors are not sent, the DM's still is
  await mv(p1,150,150);await mv(p1,160,155);await mv(dm,200,150);await mv(dm,210,155);
  await until(()=>Array.isArray(curOf('u_dm')),'DM cursor still shared');
  await wait(300);if(Array.isArray(curOf('u_p1')))fail('player cursor was sent while hidden');
  if(await sees(p2,'Alex'))fail('player 2 sees player 1 cursor');
  if(await sees(dm,'Alex'))fail('DM sees player 1 cursor');
  if(!(await sees(p1,'Hunter')))fail('player should still see the DM cursor');
  // a ping from a player still goes through
  const before=(await S(dm)).pings.length;
  await p1.keyboard.press('p');{const c=await scr(p1,180,170);await p1.mouse.click(c[0],c[1])}
  await until(async()=>(await S(dm)).pings.length>before,'DM sees the player ping');
  await p1.keyboard.press('v');
  // players don't get the button
  await p1.click('#mpbtn');await p1.waitForTimeout(300);if(await p1.isVisible('#mppc'))fail('players should not get the cursor button');await p1.click('#mpclose');
  // DM turns them on
  await dm.click('#mpbtn');
  if((await dm.getAttribute('#mppc','aria-pressed'))!=='false')fail('player cursors should be off by default');
  await dm.screenshot({path:path.join(OUT,'player_cursors_off.png')});
  await dm.click('#mppc');
  await until(async()=>(await dm.getAttribute('#mppc','aria-pressed'))==='true','button flips on');
  await dm.click('#mpclose');
  await mv(p1,170,160);await mv(p1,175,165);
  await until(()=>Array.isArray(curOf('u_p1')),'player cursor shared once on');
  if(!(await sees(p2,'Alex')))fail('player 2 should see player 1 cursor when on');
  if(!(await sees(dm,'Alex')))fail('DM should see player 1 cursor when on');
  // and off again
  await dm.click('#mpbtn');await dm.click('#mppc');await until(async()=>(await dm.getAttribute('#mppc','aria-pressed'))==='false','button flips off');await dm.click('#mpclose');
  await mv(p1,180,160);
  await until(()=>!Array.isArray(curOf('u_p1')),'player cursor withdrawn when turned off');
  if(await sees(p2,'Alex'))fail('player 2 still sees player 1 cursor after off');
  if(!(await S(dm)).role==='dm')fail('DM lost role');
  for(const p of pages)if(p.errs.length)fail(p.id+' page errors: '+p.errs.join('; '));
  console.log('PASS: player cursors hidden');
}catch(e){console.error('FAIL:',e.message);code=1}
finally{await b.close();process.exit(code)}})();
