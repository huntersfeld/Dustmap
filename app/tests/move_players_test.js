const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const {pathToFileURL}=require('url');
// The DM moves players between maps without a door: right-click > Move players to another map, tick who goes,
// pick the map and the spot. The moved player's screen follows their token, the other player stays, the DM gets room
// tabs. Take it back undoes it; Move players… on the room tabs brings them home again; a single NPC moves from its
// selection bar without touching the bandit twins on the other map.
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
  const home=await curName(dm);
  // a 20 x 14 Cellar with nobody in it and a landing spot at square (5, 9)
  await dm.keyboard.press('n');await dm.waitForTimeout(200);await dm.selectOption('#newsize','20x14');await dm.fill('#newname','Cellar');await dm.press('#newname','Enter');await dm.waitForTimeout(900);
  await dm.evaluate(()=>window.__rooms.clearTokens());
  await dm.keyboard.press('o');await dm.click('#oc-interact');await dm.click('#o-landing');await clickMap(dm,72,136);await dm.keyboard.press('v');await dm.keyboard.press('Escape');
  await dm.click('#libbtn');await dm.click('.libmap:has-text("'+home+'") button:has-text("Open")');await dm.waitForTimeout(700);
  const homeId=await idOf(dm,home),cellarId=await idOf(dm,'Cellar');
  const ld=(await dm.evaluate(id=>JSON.parse(localStorage.getItem('dustmap-map:'+id)),cellarId)).objects.find(o=>o.k==='landing');
  if(!ld)fail('no landing spot in the Cellar');

  const p1=await open('u_p1'),p2=await open('u_p2');
  await dm.click('#mpbtn');await dm.click('#mpbody button:has-text("Start session")');await dm.click('#mpclose').catch(()=>{});
  for(const[p,i]of[[p1,0],[p2,1]]){
    await until(async()=>(await S(p)).role==='player','player role');
    await until(async()=>(await S(p)).st.tokens.length>0,'player gets the map');
    await p.waitForTimeout(400);if(await p.locator('#mpmodal').isHidden())await p.click('#mpbtn');await p.locator('.mppick .tokbtn').nth(i).click();await p.click('#mpplay');
    await until(async()=>{const s=store.get('live/session');return s&&s.assign&&s.assign[String(i)]===p.id},'pick '+i);
    await until(async()=>p.evaluate(()=>document.getElementById('mpmodal').hidden),'picker closes')}

  // players can't move anyone
  await p1.mouse.click(...await scr(p1,200,200),{button:'right'});await p1.waitForTimeout(200);
  if(await p1.locator('#qmenu button:has-text("Move")').count())fail('players must not get Move');await p1.keyboard.press('Escape');

  // the DM right-clicks empty ground: Move players to another map…, both players are ticked, untick Sam, pick the Cellar
  await dm.mouse.click(...await scr(dm,40,40),{button:'right'});await dm.waitForTimeout(200);
  await dm.click('#qmenu button:has-text("Move players to another map")');
  if(await dm.locator('#moveedit').isHidden())fail('the Move dialog should open');
  if(await dm.locator('#mvwho input:checked').count()!==2)fail('both players should start ticked');
  await dm.locator('#mvwho input[data-s="1"]').uncheck();
  await dm.selectOption('#mvto',cellarId);
  if(!(await dm.locator('#mvat option').allTextContents()).some(t=>t.startsWith('Landing spot 1')))fail('the landing spot should be offered');
  await dm.screenshot({path:path.join(OUT,'move_players_dialog.png')});
  await dm.click('#mvgo');
  await until(async()=>(await S(p1)).myRoom===cellarId&&(await S(p1)).st.cols===20,'Alex follows to the Cellar');
  await until(async()=>{const t=(await S(p1)).st.tokens.find(t=>t.s===0);return t&&Math.hypot(t.x-ld.x,t.y-ld.y)<40},'Alex lands at the landing spot');
  if((await S(p2)).myRoom!==homeId)fail('Sam should stay home');
  await until(async()=>!(await S(p2)).st.tokens.some(t=>t.s===0),'Sam sees Alex go');
  if(await curName(dm)!==home)fail('the DM should stay home');
  await until(async()=>(await dm.locator('#roomtabs .roomtab').count())===2,'the DM gets a tab per room');
  await dm.screenshot({path:path.join(OUT,'move_players_tabs.png')});

  // Take it back: Alex is home again where they stood
  await dm.click('#portmsg button:has-text("Take it back")');
  await until(async()=>(await S(p1)).myRoom===homeId&&(await S(p1)).st.tokens.some(t=>t.s===1),'Take it back brings Alex home');
  if((await S(dm)).st.tokens.filter(t=>t.s===0).length!==1)fail('Alex should be home exactly once');

  // send both, then bring Alex back home from the room tabs' Move players…
  await dm.mouse.click(...await scr(dm,40,40),{button:'right'});await dm.click('#qmenu button:has-text("Move players to another map")');
  await dm.selectOption('#mvto',cellarId);await dm.click('#mvgo');
  await until(async()=>(await S(p1)).myRoom===cellarId&&(await S(p2)).myRoom===cellarId,'both in the Cellar');
  await until(async()=>(await S(p1)).st.tokens.some(t=>t.s===1)&&(await S(p2)).st.tokens.some(t=>t.s===0),'they see each other in the Cellar');
  await until(async()=>(await dm.locator('#roomtabs .rtmove').count())===1,'Move players… on the room tabs');
  await dm.click('#roomtabs .rtmove');
  if(await dm.locator('#mvto').inputValue()!==homeId)fail('from the tabs it should offer the DM\'s map: '+await dm.locator('#mvto').inputValue());
  await dm.locator('#mvwho input[data-s="1"]').uncheck();
  await dm.click('#mvgo');
  await until(async()=>(await S(p1)).myRoom===homeId,'Alex comes home');
  await until(async()=>(await S(dm)).st.tokens.some(t=>t.s===0),'the DM sees Alex home');
  if((await S(p2)).myRoom!==cellarId)fail('Sam should stay in the Cellar');

  // a lone NPC from its selection bar: twins of it already on the Cellar stay
  const npc=(await S(dm)).st.tokens.findIndex(t=>t.s!==0&&t.s!==1);
  if(npc<0)fail('the home map should have an NPC');{const t=(await S(dm)).st.tokens[npc];
    await dm.keyboard.press('v');await clickMap(dm,t.x,t.y-8);
    if(await dm.locator('#selbar button[aria-label="Move to another map"]').count()){await dm.click('#selbar button[aria-label="Move to another map"]');
      if(await dm.locator('#mvwho input:checked').count()!==1)fail('only the selected token should be ticked');
      await dm.selectOption('#mvto',cellarId);await dm.click('#mvgo');
      await until(async()=>(await S(p2)).st.tokens.some(q=>q.id===t.id),'Sam sees the NPC arrive');
      if((await S(dm)).st.tokens.some(q=>q.id===t.id))fail('the NPC should leave home')}
    else fail('no Move to another map on the selection bar')}

  for(const p of pages)if(p.errs.length)fail(p.id+' page errors: '+p.errs.join(' | '));
  console.log('PASS: the DM moves players between maps');
}catch(e){console.log('FAIL',e.message);for(const p of pages){try{console.log(p.id,p.errs.join(' | '),JSON.stringify(await p.evaluate(()=>{const d=window.__dustmap();return{rooms:d.rooms,my:d.myRoom,toks:d.st.tokens.map(t=>[t.s,t.x,t.y]),cols:d.st.cols}})))}catch(_){}}code=1}finally{await b.close();process.exit(code)}})();
