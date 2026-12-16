// Blast hurts tokens: a dynamite bundle or brimstone keg that goes off blows up the townsfolk and enemies it reaches
// that are marked "next hit kills" (explode death), leaves unmarked ones as they are, never touches party tokens or ones outside the blast, and the DM can
// switch it off per bundle ("Hurts tokens" in the selection bar). One undo takes back the blast and what it did to tokens.
// Run after `python3 app/build_dustmap.py`.
const {chromium}=require('playwright');const path=require('path');const {pathToFileURL}=require('url');
const PAGE=pathToFileURL(path.resolve(__dirname,'..','dustmap.html')).href;
const OUT=path.join(__dirname,'output');require('fs').mkdirSync(OUT,{recursive:true});
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:960}});
const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message));const fail=m=>{errs.push(m);console.log('FAIL',m)};
// sheet 0 party cowboy, 44 rattlesnake (enemy), 8 desperado (townsfolk). Dynamite at 160,160 (radius 2 squares = 32 px).
const map={v:3,cols:30,rows:20,seed:9,rag:4,base:0,ops:[],
  objects:[{k:'dynamite',x:160,y:160,v:0,bd:0},{k:'keg',x:380,y:160,v:0,bd:0,nh:1}],
  tokens:[{s:0,x:136,y:184,o:0,id:'pc'},{s:44,x:184,y:168,o:0,id:'snake'},{s:8,x:136,y:152,o:0,id:'desp',kl:'f'},{s:44,x:260,y:160,o:0,id:'far'},{s:44,x:392,y:168,o:0,id:'kegsnake',kl:'f'}],skip:[]};
await p.goto(PAGE);await p.evaluate(m=>{localStorage.clear();localStorage.setItem('dustmap-v2',JSON.stringify(m))},map);await p.reload();await p.waitForTimeout(1500);
const S=()=>p.evaluate(()=>window.__dustmap());
const scr=async(x,y)=>{const d=await S(),box=await (await p.$('#map')).boundingBox();return[box.x+(x-d.cam.x)*d.Z,box.y+(y-d.cam.y)*d.Z]};
const tok=async id=>(await S()).st.tokens.find(t=>t.id===id);
await p.keyboard.press('v');
await p.mouse.click(...await scr(160,156));await p.waitForTimeout(200);
const hb=p.locator('#selbar button[aria-label^="Hurts tokens"]');
if(!(await hb.count()))fail('the dynamite selection bar should offer Hurts tokens');
else if((await hb.getAttribute('aria-label'))!=='Hurts tokens: on')fail('Hurts tokens should default to on');
await p.screenshot({path:path.join(OUT,'blast_hurt_selected.png')});
const h0=(await S()).hist;
await p.keyboard.press('Enter');await p.waitForTimeout(1600);await p.screenshot({path:path.join(OUT,'blast_hurt_boom.png')});
await p.waitForTimeout(400);
let s=await S();
if(!(await tok('pc')))fail('the party token should survive');else if((await tok('pc')).kl)fail('the party token should not be marked');
const sn=await tok('snake');if(!sn)fail('the unmarked snake should survive the blast');else if(sn.kl)fail('the blast should not mark the unmarked snake');
if(await tok('desp'))fail('the desperado was already marked, so the blast should kill it');
if(s.kills<1)fail('the death should be playing');
if((await tok('far')).kl)fail('a token outside the blast should not be marked');
if(s.hist!==h0+1)fail('the blast and its hurt should be one undo step, got '+(s.hist-h0));
await p.waitForTimeout(300);await p.screenshot({path:path.join(OUT,'blast_hurt_after.png')});
if(!(await S()).st.objects.some(o=>o.k==='gore'))fail('the marked desperado should explode (leaving gore), even though its mark was fall');
// undo puts it back: bundle, desperado alive and marked, snake unmarked
await p.keyboard.press('Control+z');await p.waitForTimeout(400);
if(!(await tok('desp')))fail('undo should bring the desperado back');
if((await tok('desp')||{}).kl!=='f')fail('undo should bring the desperado back still marked');
if(!(await S()).st.objects.some(o=>o.k==='dynamite'))fail('undo should bring the dynamite back');
// the keg has Hurts tokens off: its snake is untouched
await p.mouse.click(...await scr(380,158));await p.waitForTimeout(200);
if((await hb.getAttribute('aria-label'))!=='Hurts tokens: off')fail('the keg should read Hurts tokens: off');
await p.keyboard.press('Enter');await p.waitForTimeout(2000);
if((await S()).st.objects.some(o=>o.k==='keg'))fail('the keg should have gone off');
if(!(await tok('kegsnake')))fail('a blast with Hurts tokens off should not kill anyone');
// toggling it back on saves on the bundle
await p.keyboard.press('Control+z');await p.waitForTimeout(400);
await p.mouse.click(...await scr(380,158));await p.waitForTimeout(200);await hb.click();await p.waitForTimeout(150);
if((await S()).st.objects.find(o=>o.k==='keg').nh)fail('clicking Hurts tokens should turn it on');
await p.keyboard.press('Enter');await p.waitForTimeout(2000);
if(await tok('kegsnake'))fail('the keg, with Hurts tokens on, should blow up its marked snake');
await b.close();
if(errs.length){console.log(errs.join('\n'));process.exit(1)}console.log('blast hurt test passed')})();
