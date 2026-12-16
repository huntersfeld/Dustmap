const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const {pathToFileURL}=require('url');
// A player who has picked a token can swap to another sprite: "Change token" in their tray opens the picker, and a look
// that isn't on the map re-skins their token where it stands (same token, same spot, still theirs). Picking a token
// that already stands on the map still takes that one over, as before.
const PAGE=pathToFileURL(path.resolve(__dirname,'..','dustmap.html')).href;
const OUT=path.join(__dirname,'output');fs.mkdirSync(OUT,{recursive:true});
const install=require('./mock_claude_runtime.js');
const fail=m=>{throw new Error(m)};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,what,ms=5000){const t0=Date.now();for(;;){const v=await fn();if(v)return v;if(Date.now()-t0>ms)fail('timed out: '+what);await wait(100)}}
const NAMES={u_dm:'Hunter',u_p1:'Alex'};

(async()=>{const b=await chromium.launch(process.env.PW_CHROMIUM?{executablePath:process.env.PW_CHROMIUM}:{});let code=0;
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
  const assign=()=>(store.get('live/session')||{}).assign||{};
  const tokOf=async(p,id)=>(await S(p)).st.tokens.find(t=>t.id===id);

  const dm=await open('u_dm',{owner:true,admin:true});const p1=await open('u_p1');
  await dm.click('#mpbtn');await dm.click('#mpbody button:has-text("Start session")');
  await until(async()=>(await S(p1)).role==='player','player role');await dm.click('#mpclose').catch(()=>{});
  // Alex picks the Wizard (sheet 3), which stands on the starter map
  await p1.waitForTimeout(500);if(await p1.locator('#mpmodal').isHidden())await p1.click('#mpbtn');
  await p1.locator('.mppick .tokbtn').nth(3).click();await p1.click('#mpplay');
  await until(()=>assign()['3']==='u_p1','Alex plays the Wizard');
  await until(async()=>p1.evaluate(()=>document.getElementById('mpmodal').hidden),'picker closes');
  const wiz=(await S(dm)).st.tokens.find(t=>t.s===3),n0=(await S(dm)).st.tokens.length;

  // the tray offers Change token, which opens the picker with a swap prompt
  await until(()=>p1.isVisible('#myswap'),'Change token button in the player tray');
  await p1.click('#myswap');if(await p1.locator('#mpmodal').isHidden())fail('Change token should open the picker');
  if(!(await p1.textContent('#mppickmsg')).includes('swap'))fail('picker should say a pick swaps the sprite');
  // pick a look that isn't on the map (sheet 6)
  await p1.locator('.mppick .tokbtn').nth(6).click();
  if(!(await p1.textContent('#mpplay')).startsWith('Swap to'))fail('button should read Swap to …, got '+await p1.textContent('#mpplay'));
  await p1.screenshot({path:path.join(OUT,'token_swap_picker.png')});
  await p1.click('#mpplay');
  await until(()=>assign()['6']==='u_p1'&&!assign()['3'],'assignment moves to the new sprite');
  await until(async()=>{const t=await tokOf(dm,wiz.id);return t&&t.s===6},'the same token now shows sheet 6');
  {const d=await S(dm),t=d.st.tokens.find(t=>t.id===wiz.id);
   if(t.x!==wiz.x||t.y!==wiz.y)fail('swapped token moved');if(d.st.tokens.length!==n0)fail('swap should not add or remove tokens');
   if(d.st.tokens.some(t=>t.s===3))fail('old Wizard sprite should be gone')}
  await until(async()=>{const t=await tokOf(p1,wiz.id);return t&&t.s===6},'player sees the new sprite');
  await until(async()=>(await p1.locator('#me-6').count())>0,'tray shows the new token');
  await until(async()=>p1.evaluate(()=>document.getElementById('mpmodal').hidden),'picker closes after a swap');
  await p1.screenshot({path:path.join(OUT,'token_swap_after.png')});

  // the player can still move it
  {const d=await S(p1),t=d.st.tokens.find(t=>t.id===wiz.id),box=await (await p1.$('#map')).boundingBox();
   const sc=(x,y)=>[box.x+(x-d.cam.x)*d.Z,box.y+(y-d.cam.y)*d.Z],a=sc(t.x,t.y-10),c=sc(t.x+32,t.y-10);
   await p1.mouse.move(...a);await p1.mouse.down();for(let k=1;k<=8;k++){await p1.mouse.move(a[0]+(c[0]-a[0])*k/8,a[1]);await wait(30)}await p1.mouse.up();
   await until(async()=>{const q=await tokOf(dm,wiz.id);return q.x!==wiz.x},'player moves the swapped token')}

  // swapping back to the Wizard (now off the map) re-skins again
  await p1.click('#myswap');await p1.locator('.mppick .tokbtn').nth(3).click();await p1.click('#mpplay');
  await until(async()=>{const t=await tokOf(dm,wiz.id);return t&&t.s===3},'swap back to the Wizard in place');
  if((await S(dm)).st.tokens.length!==n0)fail('swap back should not add tokens');

  // picking a token that already stands on the map (Harmonica, sheet 0) takes that one over instead
  const har=(await S(dm)).st.tokens.find(t=>t.s===0);
  await p1.click('#myswap');await p1.locator('.mppick .tokbtn').nth(0).click();await p1.click('#mpplay');
  await until(()=>assign()['0']==='u_p1','Alex plays Harmonica');
  {const d=await S(dm);if(d.st.tokens.find(t=>t.id===wiz.id).s!==3)fail('Wizard token should stay a Wizard when taking over another token');
   if(d.st.tokens.find(t=>t.id===har.id).s!==0)fail('Harmonica should keep its sprite')}

  for(const p of pages)if(p.errs.length)fail(p.id+' page errors: '+p.errs.join(' | '));
  console.log('token swap test passed');
}catch(e){console.error(e);code=1}
await b.close();process.exit(code)})();
