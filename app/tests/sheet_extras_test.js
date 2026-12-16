// Play sheet extras: spell and feature details, labelled roll buttons, inventory, turn ideas, item and too-high spells kept
// off the list, and initiative (DM calls it, rolls from sheets join the order, the DM rolls for the rest, players see the
// order and whose turn it is, hidden tokens stay hidden).
// Uses tests/mock_claude_runtime.js for the live part. Run `python3 app/build_dustmap.py` first.
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const {pathToFileURL}=require('url');
const PAGE=pathToFileURL(path.resolve(__dirname,'..','dustmap.html')).href;
const OUT=path.join(__dirname,'output');fs.mkdirSync(OUT,{recursive:true});
const SHEET=fs.readFileSync(path.join(__dirname,'fixtures','ddb_caster_full.json'),'utf8');
const install=require('./mock_claude_runtime.js');
const fail=m=>{throw new Error(m)};const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,what,ms=5000){const t0=Date.now();for(;;){const v=await fn();if(v)return v;if(Date.now()-t0>ms)fail('timed out: '+what);await wait(100)}}
const eq=(got,want,what)=>{if(JSON.stringify(got)!==JSON.stringify(want))fail(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`)};
const LINK='https://www.dndbeyond.com/characters/987654321';
(async()=>{const b=await chromium.launch();let code=0;
try{
  const ctx=await b.newContext({viewport:{width:1360,height:900}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await ctx.route('https://character-service.dndbeyond.com/**',r=>r.abort());
  await p.goto(PAGE);await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(1200);
  // ---- parsing ----
  const ps=await p.evaluate(j=>window.__sheet.ddbPlay(JSON.parse(j)),SHEET);const sp=n=>ps.sp.list.find(s=>s.n===n);
  const ls=sp('Longstrider');
  eq([ls.cmp,ls.dur,ls.sch,ls.cast,ls.rg],['V, S, M (a pinch of dirt)','1 hour','Transmutation','1 action','Touch'],'spell card lines');
  if(!/speed increases by 10 feet/.test(ls.ds)||!/\n/.test(ls.ds)||/</.test(ls.ds)||!/target’s/.test(ls.ds))fail('description as text with paragraphs: '+ls.ds);
  eq([sp('Burning Hands').dur,sp('Misty Step').cmp],['Instantaneous','V'],'duration and components');
  eq([sp('Sending').np,sp('Sending').src],[3,'Ring of Whispers'],'Sending from an item that isn’t attuned is set aside and says where it comes from');
  eq(sp('Fireball').np,2,'a 3rd-level spell with only 2nd-level slots is set aside');
  eq(ps.xa,2,'Extra Attack');eq(ps.coins,{pp:2,gp:147,sp:30,cp:12},'coins');
  const it=n=>ps.items.find(i=>i.n===n);
  eq([it('Rations (1 day)').q,it('Rations (1 day)').in,it('Backpack').bag,it('Ring of Whispers').at,it('Dagger').eq],[5,'Backpack',1,1,1],'items, bags, attunement');
  // ---- the sheet ----
  const S=()=>p.evaluate(()=>window.__dustmap());
  const scr=async(x,y)=>{const d=await S(),box=await (await p.$('#map')).boundingBox();return[box.x+(x-d.cam.x)*d.Z,box.y+(y-d.cam.y)*d.Z]};
  const tok=(await S()).st.tokens.find(t=>t.s===3);
  await p.keyboard.press('v');await p.mouse.click(...await scr(tok.x,tok.y-12));await p.waitForTimeout(200);
  await p.click('#selbar button[aria-label="Add a character"]');await p.fill('#chlink',LINK);await p.click('#chgo');
  await until(()=>p.isVisible('#chpaste'),'paste step');await p.fill('#chpaste',SHEET);
  await until(async()=>(await p.textContent('.chtop b').catch(()=>''))==='Elmira Thorn','card');
  await p.click('#chplay');await until(()=>p.isVisible('#sheet'),'sheet');
  // labelled buttons
  const dag='#sheet .shrow[data-k="w0"]';
  eq(await p.$$eval(dag+' .btn.dice .cap',l=>l.map(x=>x.textContent)),['To hit','Damage'],'dagger buttons say what they roll');
  if(!await p.isVisible('#sheet .shideas'))fail('turn ideas on the actions tab');
  const ideas=await p.textContent('#sheet .shideas');if(!/Most damage this turn/.test(ideas)||!/≈ \d+ damage/.test(ideas))fail('turn ideas text: '+ideas);
  if(!/Crossbow \+1 ×2|Dagger ×2/.test(ideas))fail('Extra Attack counted: '+ideas);
  if(!/Hex/.test(ideas))fail('Hex rider suggested: '+ideas);
  if(!/Keep your reaction for Shield/.test(ideas))fail('reaction tip');
  await p.fill('#shac','25');await p.press('#shac','Enter');await p.waitForTimeout(100);
  const hiAc=await p.textContent('#sheet .shideas');if(hiAc===ideas)fail('target AC changes the ideas');
  await p.screenshot({path:path.join(OUT,'extras_actions.png')});
  // support ideas
  await p.click('#shidea-sup');const sup=await p.textContent('#sheet .shideas');
  for(const w of['Healing ready','Cure Wounds','Weaken them','Faerie Fire','Reaction: Shield'])if(!sup.includes(w))fail('support ideas mention '+w+': '+sup);
  if(await p.isVisible('#shac'))fail('AC box only on the damage ideas');
  await p.screenshot({path:path.join(OUT,'extras_support.png')});await p.click('#shidea-dmg');
  // spell details
  await p.click('#shtab-spl');
  // slot pips: empty until spent (the sheet came with one 1st-level slot spent)
  eq(await p.$$eval('#sheet .shslots .slot',l=>l.map(r=>r.querySelectorAll('.pip.used').length)),[1,0,0],'spent slots are the filled ones');
  const bg=await p.$$eval('#sheet .shslots .slot >> nth=1',()=>0).catch(()=>0);
  const fills=await p.evaluate(()=>[...document.querySelectorAll('#sheet .shslots .pip')].map(x=>getComputedStyle(x).backgroundColor));
  if(fills[0]===fills[1])fail('a spent pip looks different from an open one');
  if(await p.isVisible('#sheet .shrow[data-k="ssending"]')||await p.isVisible('#sheet .shrow[data-k="sfireball"]'))fail('Sending and Fireball hidden by default');
  await p.click('#sheet .shrow[data-k="slongstrider"] .t.more');
  const det=await p.textContent('#sheet .shrow[data-k="slongstrider"] .shdet');
  if(!/Duration1 hour/.test(det)||!/speed increases by 10 feet/.test(det)||!/ComponentsV, S, M/.test(det))fail('Longstrider details: '+det);
  await p.locator('#sheet .shrow[data-k="slongstrider"]').scrollIntoViewIfNeeded();await p.screenshot({path:path.join(OUT,'extras_spell_details.png')});
  await p.click('#sheet .shbody label.check input');
  const sendRow=await p.textContent('#sheet .shrow[data-k="ssending"]');if(!/Its item isn’t equipped or attuned/.test(sendRow))fail('Sending says why: '+sendRow);
  await p.click('#sheet .shrow[data-k="ssending"] .t.more');if(!/FromRing of Whispers/.test(await p.textContent('#sheet .shrow[data-k="ssending"]')))fail('Sending source');
  // inventory
  await p.click('#shtab-inv');const inv=await p.textContent('#sheet .shbody');
  for(const w of['147gp','Equipped','Carried','In Backpack','Rations (1 day)','Needs attuning','Potion of Healing'])if(!inv.includes(w))fail('inventory shows '+w+': '+inv);
  await p.click('#sheet .shinv .it button:has-text("Potion of Healing")');if(!/2d4 \+ 2 hit points/.test(await p.textContent('#sheet .shinv')))fail('item description');
  await p.screenshot({path:path.join(OUT,'extras_inventory.png')});
  // ---- initiative, alone ----
  await p.click('#more');await p.click('#inistart');await until(()=>p.isVisible('#initrk'),'tracker');
  if(!await p.isVisible('#shinitgo'))fail('sheet asks for initiative');
  await p.evaluate(()=>{const o=crypto.getRandomValues.bind(crypto);window.__q=[14];crypto.getRandomValues=a=>{if(window.__q.length){a[0]=window.__q.shift();return a}return o(a)}});
  await p.click('#shinitgo');
  await until(()=>p.evaluate(()=>window.__ini.get().ini.list.some(e=>e.nm==='Elmira Thorn'&&e.v===15+5)),'my roll joins the order');
  if(await p.isVisible('#shinitgo'))fail('banner goes once rolled');
  await p.click('#inirest');const L=(await p.evaluate(()=>window.__ini.get().ini.list));const n=(await S()).st.tokens.length;
  if(L.length!==n)fail(`everyone on the map is in the order: ${L.length} of ${n}`);
  if(L.some((e,i)=>i&&e.v>L[i-1].v))fail('sorted high to low');
  await p.click('#ininext');eq((await p.evaluate(()=>window.__ini.get().ini)).turn,0,'first turn');
  for(let i=0;i<n;i++)await p.click('#ininext');eq((await p.evaluate(()=>window.__ini.get().ini)).rd,2,'round 2 after everyone');
  await p.screenshot({path:path.join(OUT,'extras_initiative_solo.png')});
  await p.click('#iniend');if(await p.isVisible('#initrk'))fail('end clears it');
  if(errs.length)fail('page errors: '+errs.join(' | '));await ctx.close();

  // ---- initiative, live ----
  const store=new Map(),pres=new Map(),pages=[];
  const broadcast=m=>Promise.all(pages.map(p=>p.evaluate(m=>window.__hubRecv&&window.__hubRecv(m),m).catch(()=>{})));
  async function open(id,o={}){const cx=await b.newContext({viewport:{width:1360,height:900}});const q=await cx.newPage();q.errs=[];q.on('pageerror',e=>q.errs.push(e.message));
    await cx.route('https://character-service.dndbeyond.com/**',r=>r.abort());
    await cx.exposeBinding('__hubSend',async(src,m)=>{
      if(m.t==='hello')await src.page.evaluate(m=>window.__hubRecv(m),{t:'init',store:[...store],peers:[...pres.values()]});
      if(m.t==='set'){store.set(m.path,m.data);await broadcast(m)}
      if(m.t==='pres'){pres.set(m.peer,{peer:m.peer,by:m.by,kind:'viewer',guest:false,presence:m.presence});await broadcast(m)}});
    await cx.addInitScript(`window.__names={u_dm:'Hunter',u_p1:'Alex'};(${install.toString()})(${JSON.stringify({id,name:id,owner:!!o.owner,admin:!!o.owner})})`);
    await q.goto(PAGE);await q.waitForTimeout(1200);pages.push(q);return q}
  const dm=await open('u_dm',{owner:true}),p1=await open('u_p1');
  await dm.click('#mpbtn');await dm.click('#mpbody button:has-text("Start session")');await dm.click('#mpclose');
  await until(()=>p1.evaluate(()=>window.__dustmap().role==='player'),'player role');
  await until(()=>p1.isVisible('.mppick .tokbtn'),'picker');await p1.locator('.mppick .tokbtn').nth(3).click();await p1.click('#mpplay');
  await until(()=>{const s=store.get('live/session');return s&&s.assign&&s.assign['3']==='u_p1'},'pick lands');
  await until(()=>p1.isVisible('#mychar'),'tray');await p1.click('#mychar');await p1.fill('#chlink',LINK);await p1.click('#chgo');
  await until(()=>p1.isVisible('#chpaste'),'player paste');await p1.fill('#chpaste',SHEET);
  await until(async()=>(await p1.textContent('.chtop b').catch(()=>''))==='Elmira Thorn','player card');await p1.click('#chclose');
  await until(()=>p1.isVisible('#mysheet'),'sheet button');await p1.click('#mysheet');await until(()=>p1.isVisible('#sheet'),'player sheet');
  if(await p1.locator('#inistart').count()&&await p1.isVisible('#inistart'))fail('players can’t start initiative');
  // hide one token, then call for initiative
  await dm.evaluate(()=>{const d=window.__dustmap();const t=d.st.tokens.find(t=>t.s!==3);t.hd=1});
  await dm.click('#more');await dm.click('#inistart');
  await until(()=>p1.isVisible('#initrk'),'player sees the tracker');await until(()=>p1.isVisible('#shinitgo'),'player is asked to roll');
  await p1.click('#shinitgo');
  await until(()=>dm.evaluate(()=>window.__ini.get().ini.list.some(e=>e.nm==='Elmira Thorn'&&e.s===3)),'player roll reaches the DM order');
  await dm.click('#inirest');await dm.click('#ininext');
  const dmL=await dm.evaluate(()=>window.__ini.get().ini.list);
  await until(async()=>{const v=await p1.evaluate(()=>window.__ini.get().iniView);return v&&v.list.length===dmL.filter(e=>!e.hd).length},'player sees the visible order');
  const pv=await p1.evaluate(()=>window.__ini.get().iniView);if(pv.list.some(e=>/hidden/i.test(e.nm))||dmL.filter(e=>e.hd).length!==1)fail('hidden token stays off the player copy');
  if(await p1.locator('#initrk input').count())fail('players can’t edit the order');
  await p1.waitForTimeout(300);await p1.screenshot({path:path.join(OUT,'extras_initiative_player.png')});await dm.screenshot({path:path.join(OUT,'extras_initiative_dm.png')});
  await dm.click('#iniend');await until(()=>p1.evaluate(()=>!window.__ini.get().iniView),'end reaches the player');
  const pe=pages.flatMap(q=>q.errs);if(pe.length)fail('page errors: '+pe.join(' | '));
  console.log('PASS: sheet extras (details, labels, inventory, turn ideas, initiative)')}
catch(e){console.log('FAIL: '+e.message);code=1}
await b.close();process.exit(code)})();
