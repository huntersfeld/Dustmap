// Writing on props: gravestones, scrolls, papers, books, coffins, statues, banners and sigils carry a message like a signpost.
// Placing one doesn't open the editor; double-click (or the selection bar, or the right-click menu) does. A blank prop shows no
// card. Once written, hovering shows the message on a card in the prop's material (stone, parchment...) and the prop twinkles.
// In a live session the player hovers to read it, and sees only the script unless the DM lets them read the translation.
// Uses tests/mock_claude_runtime.js in place of claude.ai's db / room / user. Run after `python3 app/build_dustmap.py`.
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const {pathToFileURL}=require('url');
const PAGE=pathToFileURL(path.resolve(__dirname,'..','dustmap.html')).href;const OUT=path.join(__dirname,'output');fs.mkdirSync(OUT,{recursive:true});
const install=require('./mock_claude_runtime.js');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const errs=[];const fail=m=>{errs.push(m);console.log('FAIL',m)};
async function until(fn,what,ms=6000){const t0=Date.now();for(;;){const v=await fn();if(v)return v;if(Date.now()-t0>ms)throw new Error('timed out: '+what);await wait(100)}}
const NAMES={u_dm:'Hunter',u_p1:'Alex'};

(async()=>{const b=await chromium.launch();
try{
  const store=new Map(),pres=new Map(),pages=[];
  const broadcast=m=>Promise.all(pages.map(p=>p.evaluate(m=>window.__hubRecv&&window.__hubRecv(m),m).catch(()=>{})));
  async function open(id,{owner=false,admin=false}={}){
    const ctx=await b.newContext({viewport:{width:1280,height:860}});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(id+' PAGEERR '+e.message));
    await ctx.exposeBinding('__hubSend',async(src,m)=>{
      if(m.t==='hello'){await src.page.evaluate(m=>window.__hubRecv(m),{t:'init',store:[...store],peers:[...pres.values()]})}
      if(m.t==='set'){store.set(m.path,m.data);await broadcast(m)}
      if(m.t==='pres'){pres.set(m.peer,{peer:m.peer,by:m.by,kind:'viewer',guest:false,presence:m.presence});await broadcast(m)}});
    await ctx.addInitScript(`window.__names=${JSON.stringify(NAMES)};(${install.toString()})(${JSON.stringify({id,name:NAMES[id],owner,admin})})`);
    await p.goto(PAGE);await p.waitForTimeout(1200);pages.push(p);return p}
  const S=p=>p.evaluate(()=>window.__dustmap());
  const scr=async(p,x,y)=>{const d=await S(p),box=await (await p.$('#map')).boundingBox();return[box.x+(x-d.cam.x)*d.Z,box.y+(y-d.cam.y)*d.Z]};
  const objs=async p=>(await S(p)).st.objects;
  const card=p=>p.evaluate(()=>{const c=document.getElementById('signcard');return c.hidden?null:{cls:document.getElementById('sgplank').className,text:document.getElementById('sgplank').textContent,
    canvas:!!document.querySelector('#sgplank canvas'),tr:document.getElementById('sgtrn').hidden?'':document.getElementById('sgtrn').textContent}});

  const dm=await open('u_dm',{owner:true,admin:true});
  await dm.click('#more');await dm.uncheck('#anim');await dm.click('#clear');await dm.click('#clear');await dm.waitForTimeout(400);
  const G=[200,150],SC=[260,150],BK=[320,150];
  // place a gravestone, a scroll and a book from the Objects tray: none of them opens the editor
  await dm.keyboard.press('o');await dm.click('#oc-decor');await dm.click('#os-grim');
  const sub=await dm.getAttribute('#o-grave','data-sub')||await dm.getAttribute('#o-grave','title')||'';
  await dm.click('#o-grave');await dm.mouse.click(...await scr(dm,...G));await dm.waitForTimeout(200);
  if(await dm.isVisible('#signedit'))fail('placing a gravestone should not open the editor');
  await dm.click('#os-interior');await dm.click('#o-scroll');await dm.mouse.click(...await scr(dm,...SC));await dm.click('#o-books');await dm.mouse.click(...await scr(dm,...BK));await dm.waitForTimeout(200);
  const gi=(await objs(dm)).findIndex(o=>o.k==='grave');if(gi<0)fail('gravestone not placed');
  // the tray's description mentions writing
  const trayTip=await dm.evaluate(()=>{const b=document.getElementById('o-grave');return b?[b.dataset.sub,b.title,b.getAttribute('aria-label')].join(' '):''});
  if(!/write on it/i.test(trayTip+sub))console.log('note: tray tip for gravestone is',trayTip);
  // a blank gravestone shows no card, even to the DM
  await dm.keyboard.press('v');await dm.mouse.click(...await scr(dm,G[0]+150,G[1]+120));await dm.keyboard.press('m');
  await dm.mouse.move(...await scr(dm,...G));await dm.waitForTimeout(200);if(await card(dm))fail('a blank gravestone should show no card');
  const gv=(await objs(dm))[gi].v;
  // double-click writes on it; the editor asks about the headstone and hides the signpost's board shapes
  await dm.keyboard.press('v');await dm.mouse.dblclick(...await scr(dm,...G));await dm.waitForTimeout(200);
  if(await dm.isHidden('#signedit'))fail('double-click on a gravestone should open the editor');
  if(!/headstone/i.test(await dm.getAttribute('#sgtext','placeholder')))fail('editor should ask what the headstone says');
  if(await dm.isVisible('#sgstyle'))fail('board shapes are only for signposts');
  await dm.keyboard.type('Here lies Black Bart. He drew second.');await dm.click('#sgdone');
  let g=(await objs(dm)).find(o=>o.k==='grave');if(!g||g.txt!=='Here lies Black Bart. He drew second.')fail('gravestone text should save: '+JSON.stringify(g));
  if(g&&g.v!==gv)fail('writing should not change the gravestone’s look: '+JSON.stringify(g));
  // hover shows a stone card
  await dm.mouse.click(...await scr(dm,G[0]+150,G[1]+120));await dm.keyboard.press('m');await dm.mouse.move(...await scr(dm,...G));await dm.waitForTimeout(200);
  let c=await card(dm);if(!c||!/m-stone/.test(c.cls)||!/Black Bart/.test(c.text))fail('hovering should show a stone card: '+JSON.stringify(c));
  const at=await scr(dm,...G);await dm.screenshot({path:path.join(OUT,'readable_grave_dm.png'),clip:{x:at[0]-220,y:at[1]-200,width:440,height:280}});
  // undo takes the writing off in one step
  await dm.click('#undo');g=(await objs(dm)).find(o=>o.k==='grave');if(!g||g.txt)fail('undo should clear the writing: '+JSON.stringify(g));
  await dm.click('#redo').catch(()=>{});
  g=(await objs(dm)).find(o=>o.k==='grave');
  if(!g||!g.txt){await dm.keyboard.press('v');await dm.mouse.dblclick(...await scr(dm,...G));await dm.fill('#sgtext','Here lies Black Bart. He drew second.');await dm.click('#sgdone')}
  // the selection bar writes on a scroll, in Infernal, with a long letter
  await dm.keyboard.press('v');await dm.mouse.click(...await scr(dm,...SC));await dm.waitForTimeout(200);
  const btn=dm.locator('#selbar button[aria-label="Write on it"]');if(!await btn.count())fail('selection bar should offer Write on it');else await btn.click();
  if(await dm.isHidden('#signedit'))fail('Write on it should open the editor');
  const letter='Boss, the gold is under the third grave from the chapel. Dig at midnight, or the preacher will see. '.repeat(4).trim();
  await dm.fill('#sgtext',letter);await dm.selectOption('#sglang','infernal');await dm.click('#sgdone');
  const s=(await objs(dm)).find(o=>o.k==='scroll');if(!s||s.txt!==letter||s.lang!=='infernal')fail('scroll should keep a long letter in Infernal: '+JSON.stringify(s&&{n:(s.txt||'').length,lang:s.lang}));
  // the right-click menu writes on the book
  await dm.mouse.click(...await scr(dm,...BK),{button:'right'});await dm.waitForTimeout(150);
  const qi=dm.locator('#qmenu button:has-text("Write on books")');if(!await qi.count())fail('right-click menu should offer Write on books');else await qi.click();
  await dm.waitForTimeout(150);if(await dm.isHidden('#signedit'))fail('menu item should open the editor');
  await dm.fill('#sgtext','Day 41. The water is rising again.');await dm.click('#sgdone');
  await dm.keyboard.press('m');await dm.mouse.move(...await scr(dm,...BK));await dm.waitForTimeout(200);
  c=await card(dm);if(!c||!/m-parch/.test(c.cls)||!/water is rising/.test(c.text))fail('book should show a parchment card: '+JSON.stringify(c));

  // live session: the player reads the gravestone and the book, and sees only the script on the scroll
  const p1=await open('u_p1');
  await dm.click('#mpbtn');await dm.click('#mpbody button:has-text("Start session")');
  await until(async()=>(await S(dm)).role==='dm','DM role');await until(async()=>(await S(p1)).role==='player','player role');
  await p1.waitForTimeout(400);await p1.keyboard.press('Escape');await dm.click('#mpclose').catch(()=>{});
  await until(async()=>(await objs(p1)).some(o=>o.k==='scroll'&&o.lang==='infernal'),'player gets the written props');
  await p1.evaluate(()=>{const m=document.getElementById('mpmodal');if(!m.hidden){const x=document.getElementById('mpclose');if(x)x.click()}});
  // line the player's camera up with the DM's
  await p1.mouse.move(...await scr(p1,...G));await p1.waitForTimeout(250);
  c=await card(p1);if(!c||!/Black Bart/.test(c.text))fail('player should read the gravestone: '+JSON.stringify(c));
  const pa=await scr(p1,...G);await p1.screenshot({path:path.join(OUT,'readable_grave_player.png'),clip:{x:pa[0]-220,y:pa[1]-200,width:440,height:280}});
  await p1.mouse.move(...await scr(p1,...SC));await p1.waitForTimeout(250);
  c=await card(p1);if(!c||!c.canvas||!/can’t read this script/.test(c.tr)||/gold is under/.test(c.tr))fail('player should see Infernal script without the translation: '+JSON.stringify(c));
  const ps=await scr(p1,...SC);await p1.screenshot({path:path.join(OUT,'readable_scroll_player.png'),clip:{x:ps[0]-220,y:ps[1]-330,width:440,height:400}});
  // the DM lets players read the translation
  await dm.keyboard.press('v');await dm.mouse.dblclick(...await scr(dm,...SC));await dm.check('#sgtr');await dm.click('#sgdone');
  await until(async()=>(await objs(p1)).some(o=>o.k==='scroll'&&o.tr===1),'translation flag reaches the player');
  await p1.mouse.move(...await scr(p1,SC[0]+80,SC[1]+80));await p1.mouse.move(...await scr(p1,...SC));await p1.waitForTimeout(250);
  c=await card(p1);if(!c||!/gold is under/.test(c.tr))fail('player should read the translation once allowed: '+JSON.stringify(c));
  // a blank prop shows players nothing: the DM adds a blank coffin
  await dm.evaluate(()=>{window.__dustmap().st.objects.push({k:'coffin',x:400,y:150,v:0});window.__walk.save()});
  await until(async()=>(await objs(p1)).some(o=>o.k==='coffin'),'coffin reaches the player');
  await p1.mouse.move(...await scr(p1,400,150));await p1.waitForTimeout(200);if(await card(p1))fail('a blank coffin should show players nothing');
  // fog hides the writing
  await dm.keyboard.press('f');await dm.click('#fog-all');await dm.waitForTimeout(600);
  await p1.mouse.move(...await scr(p1,G[0]+60,G[1]+60));await p1.mouse.move(...await scr(p1,...G));await p1.waitForTimeout(300);
  if(await card(p1))fail('a gravestone in fog should not show its writing');
}catch(e){errs.push(String(e&&e.stack||e))}
await b.close();
console.log(errs.length?'FAIL: '+JSON.stringify(errs):'PASS: readable items');if(errs.length)process.exit(1)})();
