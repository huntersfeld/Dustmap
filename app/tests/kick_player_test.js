const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const http=require('http');
// The DM removes a player from a live Firebase session, against the local Realtime Database emulator with the repo's rules.
// Needs: the database emulator on 127.0.0.1:9000, and FIREBASE_SDK pointing at firebase@10.12.2 (see firebase_multiplayer_test.js).
const SDK=process.env.FIREBASE_SDK||path.resolve(__dirname,'..','..','node_modules','firebase');
const NS='demo-dustmap',HOST='127.0.0.1',PORT=9000,OUT=path.join(__dirname,'output');fs.mkdirSync(OUT,{recursive:true});
const fail=m=>{throw new Error(m)};const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,what,ms=10000){const t0=Date.now();for(;;){const v=await fn();if(v)return v;if(Date.now()-t0>ms)fail('timed out: '+what);await wait(150)}}
function rest(method,p,body,auth='owner'){return new Promise((res,rej)=>{const r=http.request({host:HOST,port:PORT,method,path:`/${p}.json?ns=${NS}`,headers:{Authorization:'Bearer '+auth}},x=>{let d='';x.on('data',c=>d+=c);x.on('end',()=>res({status:x.statusCode,body:d}))});r.on('error',rej);if(body!==undefined)r.write(JSON.stringify(body));r.end()})}

(async()=>{const b=await chromium.launch();let code=0;
try{
  if((await rest('PUT','.settings/rules',JSON.parse(fs.readFileSync(path.resolve(__dirname,'..','..','firebase','database.rules.json'),'utf8')))).status!==200)fail('could not load rules');
  await rest('DELETE','rooms');
  const html=fs.readFileSync(path.resolve(__dirname,'..','dustmap.html'),'utf8').replace(/const FIREBASE=.*?;\n/,`const FIREBASE=${JSON.stringify({apiKey:'demo',projectId:NS,databaseURL:`http://${HOST}:${PORT}?ns=${NS}`})};\n`);
  const srv=http.createServer((q,r)=>{r.writeHead(200,{'content-type':'text/html; charset=utf-8'});r.end(html)});await new Promise(r=>srv.listen(0,'127.0.0.1',r));
  const page=`http://127.0.0.1:${srv.address().port}/dustmap`;const pages=[];
  async function open(uid,name,hash=''){const ctx=await b.newContext({viewport:{width:1280,height:860}});
    await ctx.route(/cdn\.jsdelivr\.net\/npm\/firebase@[^/]+\/(.+)$/,r=>{const f=r.request().url().match(/firebase@[^/]+\/(.+)$/)[1];r.fulfill({path:path.join(SDK,f),contentType:'text/javascript'})});
    await ctx.addInitScript(`window.__starterExample=true;window.__fbTest={host:'${HOST}',port:${PORT},uid:'${uid}'};localStorage.setItem('dustmap-name','${name}')`);
    const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message+' @ '+(e.stack||'').split('\n').slice(1,4).join(' | ')));p.uid=uid;await p.goto(page+hash);await p.waitForTimeout(1500);pages.push(p);return p}
  const S=p=>p.evaluate(()=>window.__dustmap());
  const openMp=async p=>{if(await p.locator('#mpmodal').isHidden())await p.click('#mpbtn')};
  const pick=async(p,i)=>{await p.waitForTimeout(500);if(await p.locator('#mpmodal').isHidden())await p.click('#mpbtn');await p.locator('.mppick .tokbtn').nth(i).click();await p.click('#mpplay')};
  const tryWrite=(p,pth,v)=>p.evaluate(([pth,v])=>window.firebase.database().ref(pth).set(v).then(()=>'ok',e=>'denied'),[pth,v]);
  const tryRead=(p,pth)=>p.evaluate(pth=>window.firebase.database().ref(pth).get().then(()=>'ok',e=>'denied'),pth);

  const dm=await open('u_dm','Hunter');await until(()=>dm.isVisible('#mpbtn'),'Play together button');
  const hash=await dm.evaluate(()=>location.hash),room=hash.slice(6);
  await dm.click('#mpbtn');await dm.click('#mpbody button:has-text("Start session")');await until(async()=>(await S(dm)).role==='dm','DM role');await dm.click('#mpclose');
  const bv=await open('u_bv','BEaver2',hash);await until(async()=>(await S(bv)).role==='player','BEaver2 joins');
  const sam=await open('u_sam','Sam',hash);await until(async()=>(await S(sam)).role==='player','Sam joins');
  // BEaver2 picks a look that isn't on the map, so the DM's page puts a token down for them
  await pick(bv,9);await until(async()=>(await S(dm)).st.tokens.some(t=>t.s===9&&t.auto==='u_bv'),'BEaver2 has a token on the map');
  await pick(sam,3);await until(async()=>(await sam.textContent('#hint')).includes('Wizard'),'Sam plays the Wizard');

  // rules before anyone is removed: a player can't remove anyone, and nobody can remove the owner
  if(await tryWrite(sam,`rooms/${room}/banned/u_bv`,true)!=='denied')fail('a player removed someone');
  if(await tryWrite(dm,`rooms/${room}/banned/u_bv`,'yes')!=='denied')fail('banned entries must be true');

  // Remove (no ban): one click arms it, the second takes BEaver2 out of the session and frees their token; they can rejoin
  await openMp(dm);const row=dm.locator('.mpp',{hasText:'BEaver2'});
  if(await dm.locator('.mpp',{hasText:'(you)'}).locator('.mprm, .mpban').count())fail('the DM can remove themselves');
  await row.locator('.mprm').click();await until(async()=>(await row.locator('.mprm').textContent()).includes('Click again'),'remove asks to confirm');
  const sessOf=async()=>JSON.parse(JSON.parse((await rest('GET',`rooms/${room}/d/live/session`)).body).j);
  if(Object.values((await sessOf()).assign).indexOf('u_bv')<0)fail('one click already removed them');
  await dm.screenshot({path:path.join(OUT,'kick_confirm.png')});
  await row.locator('.mprm').click();
  await until(async()=>(await S(bv)).role==='off','BEaver2 out of the session');
  await until(async()=>bv.isVisible('#mprejoin'),'BEaver2 offered Rejoin');
  await bv.screenshot({path:path.join(OUT,'kick_removed_player.png')});
  if(Object.values((await sessOf()).assign).includes('u_bv'))fail('Remove left their token taken');
  if((await rest('GET',`rooms/${room}/banned`)).body!=='null')fail('Remove should not ban');
  await until(async()=>!(await S(dm)).st.tokens.some(t=>t.auto==='u_bv'),'the token their pick placed goes');
  await until(async()=>(await dm.locator('.mpp',{hasText:'BEaver2'}).count())===0,'BEaver2 drops off the DM list');
  await until(async()=>(await dm.locator('.mprmnote').textContent()).includes('rejoin'),'the DM is told they can rejoin');
  await dm.screenshot({path:path.join(OUT,'kick_dm_removed.png')});
  if((await S(sam)).role!=='player')fail('Sam was affected by Remove');
  await bv.click('#mprejoin');await until(async()=>{try{return (await S(bv)).role==='player'}catch(e){return false}},'BEaver2 rejoins',15000);
  await pick(bv,9);await until(async()=>(await S(dm)).st.tokens.some(t=>t.s===9&&t.auto==='u_bv'),'BEaver2 picks again after rejoining');
  const tk0=(await S(dm)).st.tokens,tokBefore=tk0.length,autoBefore=tk0.filter(t=>t.auto==='u_bv').length;

  // Ban: the same, and the rules keep them out of the room
  await openMp(dm);await row.locator('.mpban').click();await until(async()=>(await row.locator('.mpban').textContent()).includes('Click again'),'ban asks to confirm');
  await row.locator('.mpban').click();

  // BEaver2 is out: told why, back on their own maps, no longer reading or writing the room
  await until(async()=>(await S(bv)).role==='off','BEaver2 back to solo');
  await until(async()=>(await bv.textContent('#mpbody')).includes('removed you'),'BEaver2 told they were removed');
  await bv.screenshot({path:path.join(OUT,'kick_player_view.png')});
  if(await tryRead(bv,`rooms/${room}/d`)!=='denied')fail('a removed player still reads the room');
  if(await tryWrite(bv,`rooms/${room}/presence/u_bv_x`,{by:'u_bv',p:'{}'})!=='denied')fail('a removed player still writes presence');
  if(await tryWrite(bv,`rooms/${room}/people/u_bv`,{name:'Back again'})!=='denied')fail('a removed player still sets a name');
  await until(async()=>!JSON.parse((await rest('GET',`rooms/${room}/presence`)).body||'{}')||!Object.keys(JSON.parse((await rest('GET',`rooms/${room}/presence`)).body)).some(k=>k.startsWith('u_bv_')),'their presence goes');
  // the DM: Wheat is free again, the token their pick placed is gone, BEaver2 is listed under Removed
  await until(async()=>{const s=(await S(dm)).sess||(await dm.evaluate(()=>null));return true},'');
  const sess=JSON.parse(JSON.parse((await rest('GET',`rooms/${room}/d/live/session`)).body).j);
  if(Object.values(sess.assign).includes('u_bv'))fail('BEaver2 still has a token: '+JSON.stringify(sess.assign));
  if(!Object.values(sess.assign).includes('u_sam'))fail('Sam lost his token');
  await until(async()=>{const t=(await S(dm)).st.tokens;return t.length===tokBefore-autoBefore&&!t.some(x=>x.auto==='u_bv')},'a token their pick placed leaves the map; ones the DM placed stay');
  await until(async()=>(await dm.locator('.mppeople .mpp:not(.away)',{hasText:'BEaver2'}).count())===0&&(await dm.locator('.mpunban').count())===1,'BEaver2 listed as removed');
  await dm.screenshot({path:path.join(OUT,'kick_dm_view.png')});
  // Sam carries on: still a player, still gets the DM's edits
  if((await S(sam)).role!=='player')fail('Sam was affected');
  await dm.click('#mpclose');await dm.keyboard.press('d');{const box=await (await dm.$('#map')).boundingBox();const c=[box.x+box.width/2,box.y+box.height/2];
    for(const[dx,dy]of[[-40,-30],[40,-30],[40,30]])await dm.mouse.click(c[0]+dx,c[1]+dy);await dm.keyboard.press('Enter')}
  const n=(await S(dm)).st.ops.length;await until(async()=>(await S(sam)).st.ops.length===n,'Sam still gets the map');
  // reopening the link doesn't get them back in
  await bv.reload();await bv.waitForTimeout(2500);
  await until(async()=>(await S(bv)).role==='off'&&(await bv.textContent('#mpbody')).includes('removed you'),'a reload stays out');
  // the DM lets them back in; the link works again
  await openMp(dm);await dm.click('.mpunban');await until(async()=>(await rest('GET',`rooms/${room}/banned`)).body==='null','ban lifted');
  await bv.reload();await until(async()=>(await S(bv)).role==='player','BEaver2 back as a player after Let back in',15000);
  // a database still on the rules from before removing players: the ban is refused, but they still leave the session
  // and the DM is told, right under the list, why they could come back
  {const R=JSON.parse(fs.readFileSync(path.resolve(__dirname,'..','..','firebase','database.rules.json'),'utf8')),r=R.rules.rooms.$room;
    delete r.banned;r['.read']='auth != null';if((await rest('PUT','.settings/rules',R)).status!==200)fail('could not load the old rules');
    await openMp(dm);const srow=dm.locator('.mpp',{hasText:'Sam'});await srow.locator('.mpban').click();await srow.locator('.mpban').click();
    await until(async()=>(await dm.locator('.mprmnote.bad').count())===1,'the DM is told the rules are out of date');
    if(!(await dm.textContent('.mprmnote.bad')).includes('database.rules.json'))fail('the note should say which rules to publish');
    await until(async()=>!Object.values(JSON.parse(JSON.parse((await rest('GET',`rooms/${room}/d/live/session`)).body).j).assign).includes('u_sam'),'Sam leaves the session anyway');
    if((await rest('GET',`rooms/${room}/banned/u_sam`)).body!=='null')fail('old rules should refuse the ban');
    await dm.screenshot({path:path.join(OUT,'kick_old_rules.png')});
    await rest('PUT','.settings/rules',JSON.parse(fs.readFileSync(path.resolve(__dirname,'..','..','firebase','database.rules.json'),'utf8')))}
  // last, since the SDK shows its own write locally before the server refuses it: nobody can remove the owner
  if(await tryWrite(dm,`rooms/${room}/banned/u_dm`,true)!=='denied')fail('the owner could be removed');
  for(const p of pages)if(p.errs.length)fail(p.uid+' page errors: '+p.errs.join('; '));
  console.log('PASS: DM removes a player (confirm, lockout by rules, token freed, others unaffected), reload stays out, Let back in, out-of-date rules explained');
}catch(e){console.error('FAIL:',e.message.split('\n')[0],(e.stack.match(/kick_player_test.js:(\d+)/g)||[]).join(' '));code=1}
finally{await b.close();process.exit(code)}})();
