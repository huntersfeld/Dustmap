// Select: Ctrl-click (Cmd on a Mac) adds objects to the selection or takes them out without touching terrain,
// and Ctrl+C / Ctrl+V copy and paste the selection (objects, a token or a terrain shape) under the pointer.
// Run after `python3 app/build_dustmap.py`.
const {chromium}=require('playwright');const path=require('path');const {pathToFileURL}=require('url');
const PAGE=pathToFileURL(path.resolve(__dirname,'..','dustmap.html')).href;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:960}});
const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message));const fail=m=>{errs.push(m);console.log('FAIL',m)};
await p.goto(PAGE);await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(2000);
await p.click('#more');await p.uncheck('#anim');await p.click('#clear');await p.click('#clear');await p.waitForTimeout(500);
const D=()=>p.evaluate(()=>{const d=window.__dustmap();return{objs:d.st.objects.map(o=>({k:o.k,x:o.x,y:o.y})),toks:d.st.tokens.length,ops:d.st.ops.length,sel:d.sel,cam:d.cam,Z:d.Z}});
const box=await (await p.$('#map')).boundingBox();
const scr=async(x,y)=>{const d=await D();return[box.x+(x-d.cam.x)*d.Z,box.y+(y-d.cam.y)*d.Z]};
// three barrels in a row, placed one at a time
await p.keyboard.press('o');await p.click('#oc-decor');await p.click('#os-interior');await p.click('#o-barrels');
const d0=await D();const cx=d0.cam.x+box.width/2/d0.Z,cy=d0.cam.y+box.height/2/d0.Z;
for(const dx of[-96,0,96]){await p.mouse.click(...await scr(cx+dx,cy));await p.waitForTimeout(80)}
const objs=(await D()).objs;if(objs.length!==3)fail('setup: expected 3 barrels, got '+objs.length);
await p.keyboard.press('v');
const click=async(o,mod)=>{if(mod)await p.keyboard.down(mod);await p.mouse.click(...await scr(o.x,o.y));if(mod)await p.keyboard.up(mod);await p.waitForTimeout(80)};
const selL=async()=>{const s=(await D()).sel;return!s?[]:s.type==='obj'?[s.i]:s.type==='objs'?[...s.list].sort():['other:'+s.type]};
await click(objs[0]);await click(objs[2],'Control');
if(JSON.stringify(await selL())!=='[0,2]')fail('Ctrl-click should add to the selection: '+JSON.stringify(await selL()));
await click(objs[1],'Control');if(JSON.stringify(await selL())!=='[0,1,2]')fail('Ctrl-click should add a third: '+JSON.stringify(await selL()));
await click(objs[0],'Control');if(JSON.stringify(await selL())!=='[1,2]')fail('Ctrl-click on a selected object takes it out: '+JSON.stringify(await selL()));
await click(objs[0],'Meta');if(JSON.stringify(await selL())!=='[0,1,2]')fail('Cmd-click should work too: '+JSON.stringify(await selL()));
// Ctrl-click on empty ground keeps the selection and adds no terrain; a Ctrl-drag there pans rather than selecting ground
const ops0=(await D()).ops;await click({x:cx,y:cy+160},'Control');
if(JSON.stringify(await selL())!=='[0,1,2]')fail('Ctrl-click on ground should keep the selection: '+JSON.stringify(await selL()));
if((await D()).ops!==ops0)fail('Ctrl-click should not touch terrain');
// copy, move the pointer, paste: three new barrels, same spacing, on whole squares from the originals, selected
await p.keyboard.press('Control+c');
await p.mouse.move(...await scr(cx+5,cy+200));await p.waitForTimeout(50);
await p.keyboard.press('Control+v');await p.waitForTimeout(150);
let d=await D();if(d.objs.length!==6)fail('paste should add 3 barrels: '+d.objs.length);
const srt=l=>[...l].sort((a,b)=>a.x-b.x),pasted=srt(d.objs.slice(3)),orig=srt(objs);const ddx=pasted.map((o,k)=>o.x-orig[k].x),ddy=pasted.map((o,k)=>o.y-orig[k].y);
if(new Set(ddx).size!==1||new Set(ddy).size!==1)fail('pasted group should keep its layout: '+JSON.stringify(pasted));
if(ddx[0]%16||ddy[0]%16||ddy[0]<160)fail('paste should land under the pointer on whole squares: '+ddx[0]+','+ddy[0]);
if(JSON.stringify(await selL())!=='[3,4,5]')fail('the pasted barrels should be selected: '+JSON.stringify(await selL()));
// paste again with the pointer off the map: one square over from the originals each time
await p.mouse.move(5,5);await p.keyboard.press('Control+v');await p.waitForTimeout(100);
d=await D();{const a=srt(d.objs.slice(6)),o=srt(objs);if(d.objs.length!==9||a[0].x-o[0].x!==16||a[0].y-o[0].y!==16)fail('off-map paste should go one square over: '+JSON.stringify(a[0]))}
// one undo takes back one paste
await p.keyboard.press('Control+z');await p.waitForTimeout(100);if((await D()).objs.length!==6)fail('undo should take back the last paste');
// a token copies and pastes too
const t0=await p.evaluate(()=>{const d=window.__dustmap();d.st.tokens.push({s:0,x:200,y:200,o:0});return d.st.tokens.length});
await click({x:200,y:190});const ts=(await D()).sel;if(!ts||ts.type!=='token')fail('setup: token should be selected: '+JSON.stringify(ts));
await p.keyboard.press('Control+c');await p.mouse.move(...await scr(400,300));await p.keyboard.press('Control+v');await p.waitForTimeout(100);
d=await D();if(d.toks!==t0+1||d.sel.type!=='token'||d.sel.i!==t0)fail('token paste: '+JSON.stringify({toks:d.toks,sel:d.sel}));
await b.close();
console.log(errs.length?'FAIL: '+JSON.stringify(errs):'PASS: multi-select and copy/paste');if(errs.length)process.exit(1)})().catch(e=>{console.error(e);process.exit(1)});
