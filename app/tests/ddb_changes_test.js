// Changes for D&D Beyond: after an import the play sheet remembers what D&D Beyond showed; HP lost, temp HP, spell slots,
// pact slots and limited uses changed in Dustmap are listed as the edits to make on D&D Beyond, can be copied as text,
// survive a reload, and clear when the player says D&D Beyond is up to date.
// Run `python3 app/build_dustmap.py` first. Writes output/ddb_changes.png.
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const {pathToFileURL}=require('url');
const PAGE=pathToFileURL(path.resolve(__dirname,'..','dustmap.html')).href;
const OUT=path.join(__dirname,'output');fs.mkdirSync(OUT,{recursive:true});
const SHEET=fs.readFileSync(path.join(__dirname,'fixtures','ddb_caster.json'),'utf8');
const fail=m=>{throw new Error(m)};const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,what,ms=5000){const t0=Date.now();for(;;){const v=await fn();if(v)return v;if(Date.now()-t0>ms)fail('timed out: '+what);await wait(100)}}
(async()=>{const b=await chromium.launch();let code=0;
try{
  const ctx=await b.newContext({viewport:{width:1360,height:900},deviceScaleFactor:2});await ctx.grantPermissions(['clipboard-read','clipboard-write'],{origin:'null'}).catch(()=>{});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await ctx.route('https://character-service.dndbeyond.com/**',r=>r.abort());
  await p.goto(PAGE);await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(1200);
  const S=()=>p.evaluate(()=>window.__dustmap());
  const scr=async(x,y)=>{const d=await S(),box=await (await p.$('#map')).boundingBox();return[box.x+(x-d.cam.x)*d.Z,box.y+(y-d.cam.y)*d.Z]};
  const tok=(await S()).st.tokens.find(t=>t.s===3);
  await p.keyboard.press('v');await p.mouse.click(...await scr(tok.x,tok.y-12));await p.waitForTimeout(200);
  await p.click('#selbar button[aria-label="Add a character"]');await p.fill('#chlink','https://www.dndbeyond.com/characters/987654321');await p.click('#chgo');
  await until(()=>p.isVisible('#chpaste'),'paste step');await p.fill('#chpaste',SHEET);
  await until(async()=>(await p.textContent('.chtop b').catch(()=>''))==='Elmira Thorn','card');
  await p.click('#chplay');await until(()=>p.isVisible('#sheet'),'sheet');
  if((await p.textContent('#shddb')).trim()!=='D&D Beyond changes')fail('no count right after import: '+await p.textContent('#shddb'));
  await p.click('#shddb');if(!/Nothing to change/.test(await p.textContent('#sheet')))fail('nothing to change right after import');
  // play a bit: two more 1st-level slots, the pact slot, two Fey Steps, 7 damage, 5 temp HP
  await p.click('#shtab-spl');
  await p.click('#sheet .shslots .slot:nth-child(1) .pip:nth-child(3)');
  await p.click('#sheet .shslots .slot:last-child .pip:nth-child(1)');
  await p.click('#shtab-act');
  const fey=await p.$('#sheet .shrow:has(b:text-is("Fey Step")) .pips');if(!fey)fail('Fey Step row');
  await (await fey.$('.pip:nth-child(3)')).click();
  await p.click('#shhp');await until(()=>p.isVisible('#chhp'),'hp input');const cur=+(await p.inputValue('#chhp'));
  await p.fill('#chhp',String(cur-7));await p.press('#chhp','Enter');await p.waitForTimeout(100);
  await p.fill('#chtmp','5');await p.press('#chtmp','Enter');await p.waitForTimeout(100);
  await p.click('#chplay');await until(()=>p.isVisible('#sheet'),'sheet again');
  if(!/\(5\)/.test(await p.textContent('#shddb')))fail('button counts 5 changes: '+await p.textContent('#shddb'));
  await p.click('#shddb');
  const items=await p.$$eval('#shddblist li b',l=>l.map(x=>x.textContent));
  const want=[`Hit points: take 7 damage (${cur} → ${cur-7})`,'Temporary hit points: set to 5 (D&D Beyond shows 0)',
    '1st level spell slots: tick 3 of 4 as used (2 slots spent)','Pact magic slots (1st level): tick 1 of 1 as used (1 slot spent)','Fey Step: tick 3 of 3 as used (2 uses used)'];
  if(JSON.stringify(items)!==JSON.stringify(want))fail('list:\n'+items.join('\n'));
  await p.click('#shddblist li:first-child input');
  await p.screenshot({path:path.join(OUT,'ddb_changes.png'),clip:{x:1360-420,y:0,width:420,height:900}});
  await p.evaluate(()=>{window.__copied='';navigator.clipboard.writeText=t=>{window.__copied=t;return Promise.resolve()}});
  await p.click('#shddbcopy');await p.waitForTimeout(200);
  const copied=await p.evaluate(()=>window.__copied);if(!/Copied/.test(await p.textContent('.shddb')))fail('says copied');
  if(!/^Elmira Thorn: changes to make on D&D Beyond\n1\. Hit points: take 7 damage/.test(copied)||!/5\. Fey Step/.test(copied))fail('copied text:\n'+copied);
  // it's kept with the sheet: a reload still lists them
  await p.reload();await p.waitForTimeout(1200);
  await p.evaluate(()=>window.__sheet.open(3));await until(()=>p.isVisible('#shddb'),'sheet after reload');
  if(!/\(5\)/.test(await p.textContent('#shddb')))fail('changes survive a reload');
  // a long rest in Dustmap: slots and uses come back, so the list says to clear them
  await p.click('#shtab-spl');await p.click('#sheet .shrest button:last-child');await p.click('#shddb');
  const after=await p.$$eval('#shddblist li b',l=>l.map(x=>x.textContent));
  if(!after.includes('1st level spell slots: clear all 4 (1 slot back)')||!after.includes('Fey Step: clear all 3 (1 use back)'))fail('after long rest:\n'+after.join('\n'));
  if(!/Long Rest/.test(await p.textContent('.shddb')))fail('rest hint');
  // done: two clicks clear it
  await p.click('#shddbdone');if(!/Click again/.test(await p.textContent('#shddbdone')))fail('asks to confirm');
  await p.click('#shddbdone');if(!/Nothing to change/.test(await p.textContent('#sheet')))fail('cleared');
  if((await p.textContent('#shddb')).trim()!=='D&D Beyond changes')fail('count gone');
  if(errs.length)fail('page errors: '+errs.join('; '));
  console.log('PASS: D&D Beyond changes (HP, temp HP, slots, pact, uses, copy, reload, rest, clear)');
}catch(e){console.error('FAIL:',e.message);code=1}
await b.close();process.exit(code)})();
