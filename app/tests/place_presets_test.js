// Placing tokens already set up: in the Tokens tray the DM can turn on "Next hit kills", pick the death (fall / explode)
// and Leave blood before placing, so a whole crowd drops ready to die. Party tokens hide these buttons and never get kl.
// Run after `python3 app/build_dustmap.py`.
const {chromium}=require('playwright');const path=require('path');const {pathToFileURL}=require('url');
const PAGE=pathToFileURL(path.resolve(__dirname,'..','dustmap.html')).href;
const OUT=path.join(__dirname,'output');require('fs').mkdirSync(OUT,{recursive:true});
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:960}});
const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message));const fail=m=>{errs.push(m);console.log('FAIL',m)};
const map={v:3,cols:30,rows:20,seed:5,rag:4,base:0,ops:[],objects:[],tokens:[],skip:[]};
await p.goto(PAGE);await p.evaluate(m=>{localStorage.clear();localStorage.setItem('dustmap-v2',JSON.stringify(m))},map);await p.reload();await p.waitForTimeout(1500);
const S=()=>p.evaluate(()=>window.__dustmap());
const scr=async(x,y)=>{const d=await S(),box=await (await p.$('#map')).boundingBox();return[box.x+(x-d.cam.x)*d.Z,box.y+(y-d.cam.y)*d.Z]};
await p.keyboard.press('t');
// party tokens: no kill presets
await p.click('#tg-Party');await p.locator('#toks .sw').first().click();
if(await p.isVisible('#tnext'))fail('Next hit kills should not show for Party tokens');
// enemies: presets show
await p.click('#tg-Enemies');await p.click('#toks .sw[aria-label="Rattlesnake"]');if(await p.isVisible('#tokvars'))await p.click('#tk-44');
for(const id of['#tnext','#tdeath','#tblood'])if(!(await p.isVisible(id)))fail(id+' should show for enemies');
if(await p.getAttribute('#tnext','aria-pressed')!=='false')fail('Next hit kills should start off');
// a 3x3 crowd, next hit kills + explode + no blood
await p.click('#gridbtn');{const a=await p.locator('#gridpick span').nth(0).boundingBox(),z=await p.locator('#gridpick span').nth(14).boundingBox();
  await p.mouse.move(a.x+5,a.y+5);await p.mouse.down();await p.mouse.move(z.x+5,z.y+5,{steps:4});await p.mouse.up()}await p.click('#gridbtn');
await p.click('#tnext');await p.click('#tdeath');await p.click('#tblood');
const st0=await S();
await p.screenshot({path:path.join(OUT,'place_presets_tray.png')});
await p.mouse.click(...await scr(240,160));await p.waitForTimeout(200);
let s=await S();const placed=s.st.tokens;
console.log('placed',placed.length,placed.map(t=>t.kl).join(','));
if(placed.length!==9)fail('a 3x3 crowd should place 9, got '+placed.length);
if(placed.some(t=>t.kl!=='x'))fail('every placed enemy should be kl x (explode on next hit)');
if(await p.evaluate(()=>localStorage.getItem('dustmap-killblood'))!=='0')fail('Leave blood should be off');
// switch back to fall, place one more: kl f
await p.click('#tdeath');await p.mouse.click(...await scr(400,160));await p.waitForTimeout(200);
s=await S();const nw=s.st.tokens.slice(placed.length);if(!nw.length||nw.some(t=>t.kl!=='f'))fail('after switching to fall, new ones should be kl f, got '+nw.map(t=>t.kl));
// off: plain tokens
await p.click('#tnext');await p.mouse.click(...await scr(240,260));await p.waitForTimeout(200);
s=await S();const n3=s.st.tokens.slice(placed.length+nw.length);if(!n3.length||n3.some(t=>t.kl))fail('with Next hit kills off, tokens should be plain');
// presets + hidden together
await p.click('#tnext');await p.click('#thide');await p.mouse.click(...await scr(400,260));await p.waitForTimeout(200);
s=await S();const n4=s.st.tokens.slice(placed.length+nw.length+n3.length);if(!n4.length||n4.some(t=>!t.hd||t.kl!=='f'))fail('hidden + next hit kills should both apply');
await p.screenshot({path:path.join(OUT,'place_presets_map.png')});
await b.close();
if(errs.length){console.log(errs.join('\n'));process.exit(1)}console.log('OK place presets');})();
