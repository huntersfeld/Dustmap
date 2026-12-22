const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const {pathToFileURL}=require('url');
// Invisible walls: in a live session on Rattlesnake Deep an invisible wall stops a player's token (drag and arrow keys,
// with no message), the DM's page refuses a move through it, the DM turns it off and on from the selection bar, and a
// trigger zone linked to it turns it off when the party steps in. Players never see it. Uses tests/mock_claude_runtime.js in place of claude.ai's db / room / user.
// Run after `python3 app/build_dustmap.py`.
const PAGE=pathToFileURL(path.resolve(__dirname,'..','dustmap.html')).href;
const OUT=path.join(__dirname,'output');fs.mkdirSync(OUT,{recursive:true});
const install=require('./mock_claude_runtime.js');
const fail=m=>{throw new Error(m)};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,what,ms=6000){const t0=Date.now();for(;;){const v=await fn();if(v)return v;if(Date.now()-t0>ms)fail('timed out: '+what);await wait(100)}}
const NAMES={u_dm:'Hunter',u_p1:'Alex'};
const ctr=(c,r)=>[c*16+8,r*16+8];

(async()=>{const b=await chromium.launch();let code=0;
try{
  const store=new Map(),pres=new Map(),pages=[];
  const broadcast=m=>Promise.all(pages.map(p=>p.evaluate(m=>window.__hubRecv&&window.__hubRecv(m),m).catch(()=>{})));
  async function open(id,{owner=false,admin=false}={}){
    const ctx=await b.newContext({viewport:{width:1400,height:950}});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
    await ctx.exposeBinding('__hubSend',async(src,m)=>{
      if(m.t==='hello'){await src.page.evaluate(m=>window.__hubRecv(m),{t:'init',store:[...store],peers:[...pres.values()]})}
      if(m.t==='set'){store.set(m.path,m.data);await broadcast(m)}
      if(m.t==='pres'){pres.set(m.peer,{peer:m.peer,by:m.by,kind:'viewer',guest:false,presence:m.presence});await broadcast(m)}});
    await ctx.addInitScript(`window.__starterExample=true;window.__names=${JSON.stringify(NAMES)};(${install.toString()})(${JSON.stringify({id,name:NAMES[id],owner,admin})})`);
    await p.goto(PAGE);await p.waitForTimeout(1200);pages.push(p);p.id=id;return p}
  const S=p=>p.evaluate(()=>window.__dustmap());
  const scr=async(p,x,y)=>{const d=await S(p),box=await (await p.$('#map')).boundingBox();return[box.x+(x-d.cam.x)*d.Z,box.y+(y-d.cam.y)*d.Z]};
  const dragMap=async(p,from,to)=>{const a=await scr(p,...from),c=await scr(p,...to);await p.mouse.move(...a);await p.mouse.down();
    for(let k=1;k<=16;k++){await p.mouse.move(a[0]+(c[0]-a[0])*k/16,a[1]+(c[1]-a[1])*k/16);await p.waitForTimeout(25)}await p.mouse.up();await p.waitForTimeout(300)};
  const tok=async p=>(await S(p)).st.tokens.find(t=>t.s===0);
  const level=(p,x,y)=>p.evaluate(([x,y])=>window.__walk.level(x,y),[x,y]);
  const msg=p=>p.evaluate(()=>{const m=document.getElementById('portmsg');return m.hidden?'':m.textContent});
  const dmSave=dm=>dm.evaluate(()=>window.__walk.save());
  const same=async(dm,p1)=>until(async()=>{const a=await tok(dm),c=await tok(p1);return a&&c&&a.x===c.x&&a.y===c.y},'the DM’s page takes the move');

  const dm=await open('u_dm',{owner:true,admin:true});
  await dm.click('#more');await dm.uncheck('#anim');await dm.click('#more');await dm.click('#libbtn');await dm.click('#libcave');await dm.waitForTimeout(2500);
  const p1=await open('u_p1');
  await dm.click('#mpbtn');await dm.click('#mpbody button:has-text("Start session")');
  await until(async()=>(await S(dm)).role==='dm','DM role');
  await until(async()=>(await S(p1)).role==='player','player role');
  await p1.waitForTimeout(500);if(await p1.locator('#mpmodal').isHidden())await p1.click('#mpbtn');await p1.locator('.mppick .tokbtn').nth(0).click();await p1.click('#mpplay');
  await until(async()=>{const s=store.get('live/session');return s&&s.assign&&s.assign['0']==='u_p1'},'assignment saved');
  await dm.click('#mpclose').catch(()=>{});await until(async()=>p1.evaluate(()=>document.getElementById('mpmodal').hidden),'picker closes');
  if(await dm.evaluate(()=>window.__walk.rule()))fail('the DM is never held back');
  if(!await p1.evaluate(()=>window.__walk.rule()))fail('players are held back');


  // Alex's token in the old adit (room A), facing east along row 34
  await dm.evaluate(([x,y])=>{const s=window.__dustmap().st;s.tokens=s.tokens.filter(t=>t.s===0||t.s>3);const t=s.tokens.find(t=>t.s===0);t.x=x;t.y=y},ctr(8,34));await dmSave(dm);
  await until(async()=>{const t=await tok(p1);return t&&t.x===136&&t.y===552},'the player sees the token in the adit');
  await p1.keyboard.press('0');await p1.waitForTimeout(300);
  const home=[136,552];

  // the DM places an invisible wall with the Objects tool: it snaps to squares, gets an id and its editor opens (3 wide, 1 tall)
  await dm.keyboard.press('0');await dm.waitForTimeout(300);
  await dm.keyboard.press('o');await dm.click('#oc-interact');await dm.click('#o-iwall');
  let a=await scr(dm,...ctr(16,33));await dm.mouse.click(...a);await dm.waitForTimeout(300);
  if(await dm.locator('#walledit').isHidden())fail('placing a wall opens its editor');
  let w=(await S(dm)).st.objects.find(o=>o.k==='iwall');
  if(!w||!w.id||w.w!==3||w.h!==1)fail('a new wall is 3×1 with an id: '+JSON.stringify(w));
  // make it 1 wide, 3 tall, across the tunnel east out of the adit
  await dm.click('#wwm');await dm.click('#wwm');await dm.click('#whp');await dm.click('#whp');
  await dm.fill('#wname','Secret wall');await dm.click('#wdone');
  w=(await S(dm)).st.objects.find(o=>o.k==='iwall');
  if(w.w!==1||w.h!==3||w.nm!=='Secret wall')fail('the editor sizes and names it: '+JSON.stringify(w));
  const wx0=w.x-8;
  await dm.keyboard.press('v');
  await dm.screenshot({path:path.join(OUT,'iwall_dm.png'),clip:{x:200,y:560,width:420,height:260}});
  await until(async()=>(await S(p1)).st.objects.some(o=>o.k==='iwall'),'the player’s page gets the wall');
  await p1.screenshot({path:path.join(OUT,'iwall_player.png'),clip:{x:200,y:560,width:420,height:260}});

  // 1. a drag east stops at the wall, and nothing is said
  let t=await tok(p1);await dragMap(p1,[t.x,t.y-6],[ctr(18,34)[0],t.y-6]);
  t=await tok(p1);if(t.x>=wx0||t.x<=home[0])fail('the wall should stop the token before x '+wx0+', it is at '+t.x);
  if(await msg(p1))fail('an invisible wall says nothing, got: '+await msg(p1));
  await same(dm,p1);
  // the arrow keys can't step into it either
  for(let k=0;k<3;k++){await p1.keyboard.press('ArrowRight');await p1.waitForTimeout(250)}
  t=await tok(p1);if(t.x>=wx0)fail('ArrowRight through the wall should stop, x is '+t.x);
  await same(dm,p1);const stop=[t.x,t.y];
  // a move through it sent by hand: the DM's page sends the token back
  await p1.evaluate(([x,y])=>{const t=window.__dustmap().st.tokens.find(t=>t.s===0);t.x=x;t.y=y;window.__walk.moved()},ctr(18,34));
  await until(async()=>{const t=await tok(p1);return t&&t.x===stop[0]&&t.y===stop[1]},'the token goes back',8000);
  // the DM still drags anything through it
  if(await dm.evaluate(([a,b])=>window.__walk.reach(a,b),[stop,ctr(18,34)]))fail('the far side is out of reach while the wall is on');

  // 2. the DM turns it off from the selection bar: players walk through; on again: blocked
  a=await scr(dm,w.x,w.y);await dm.mouse.click(...a);await dm.waitForTimeout(200);
  await dm.click('#selbar button[aria-label="Turn it off"]');
  await until(async()=>(await S(p1)).st.objects.some(o=>o.k==='iwall'&&o.off),'the player gets the wall turned off');
  t=await tok(p1);await dragMap(p1,[t.x,t.y-6],[ctr(18,34)[0],t.y-6]);
  t=await tok(p1);if(Math.abs(t.x-ctr(18,34)[0])>8)fail('a wall that is off lets the token by, it is at '+t.x);
  await same(dm,p1);
  await dm.click('#selbar button[aria-label="Turn it on"]');
  await until(async()=>(await S(p1)).st.objects.some(o=>o.k==='iwall'&&!o.off),'the player gets the wall back on');
  t=await tok(p1);await dragMap(p1,[t.x,t.y-6],[ctr(8,34)[0],t.y-6]);
  t=await tok(p1);if(t.x<wx0+16)fail('back on, the wall blocks the way back west too, token at '+t.x);
  await same(dm,p1);
  // back to the west side (the DM moves anything anywhere)
  await dm.evaluate(([x,y])=>{const t=window.__dustmap().st.tokens.find(t=>t.s===0);t.x=x;t.y=y},home);await dmSave(dm);
  await until(async()=>{const t=await tok(p1);return t&&t.x===home[0]&&t.y===home[1]},'the token is back home');
  await dm.keyboard.press('Escape');

  // 3. a trigger zone linked to the wall turns it off when the party steps in
  await dm.evaluate(([x,y,id])=>{window.__dustmap().st.objects.push({k:'zone',x,y,v:0,w:1,h:3,id:'iw-zone',nm:'Lever',rv:0,tg:[id]})},[ctr(12,34)[0],ctr(12,34)[1],w.id]);await dmSave(dm);
  await until(async()=>(await S(p1)).st.objects.some(o=>o.id==='iw-zone'),'the player gets the zone');
  t=await tok(p1);await dragMap(p1,[t.x,t.y-6],[ctr(12,34)[0],t.y-6]);
  await until(async()=>(await S(dm)).st.objects.some(o=>o.k==='iwall'&&o.off),'the zone turns the wall off');
  if(!/turned off 1 invisible wall/.test(await msg(dm)))fail('the DM is told the zone turned the wall off, got: '+await msg(dm));
  await until(async()=>(await S(p1)).st.objects.some(o=>o.k==='iwall'&&o.off),'the player gets it');
  t=await tok(p1);await dragMap(p1,[t.x,t.y-6],[ctr(18,34)[0],t.y-6]);
  t=await tok(p1);if(Math.abs(t.x-ctr(18,34)[0])>8)fail('after the trigger the token walks through, it is at '+t.x);
  await same(dm,p1);

  for(const p of pages)if(p.errs.length)fail(p.id+' page errors: '+p.errs.join(' | '));
  console.log('invisible_walls_test: all checks passed');
}catch(e){console.error('FAIL',e.message);code=1}
await b.close();process.exit(code)})();
