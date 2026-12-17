// Keep buildings in place: painting lava (or any ground) over and next to a town leaves its buildings where they are.
// Paints a town, brushes lava across part of it and checks the surviving buildings are exactly the ones that were there
// (only those under the lava go), that a reload (a fresh full render from the saved map, as a player's page gets it) draws
// the same, that undo brings the covered ones back, and that with the toggle off the town lays itself out again.
// Run after `python3 app/build_dustmap.py`. Writes app/tests/output/keep_buildings.png.
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const {pathToFileURL}=require('url');
const PAGE=pathToFileURL(path.resolve(__dirname,'..','dustmap.html')).href;const OUT=path.join(__dirname,'output');fs.mkdirSync(OUT,{recursive:true});
(async()=>{const b=await chromium.launch();let code=0;
try{const p=await b.newPage({viewport:{width:1400,height:900}});
const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message));const fail=m=>{throw new Error(m)};
await p.goto(PAGE);await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(1500);
await p.evaluate(()=>{const a=document.getElementById('anim');a.checked=false;a.dispatchEvent(new Event('change'))});
await p.evaluate(()=>{const s=window.__dustmap().st;s.ops.length=0;s.objects.length=0;s.tokens.length=0});
await p.keyboard.press('Escape');await p.keyboard.press('0');await p.waitForTimeout(400);
const S=()=>p.evaluate(()=>window.__dustmap().st);
let tsid=null;   // the test town's sid: its buildings' keys start t<sid>: and its props' p<sid>:
const bkeys=()=>p.evaluate(sd=>window.__genKeys().filter(k=>k.startsWith('t'+sd+':')||k.startsWith('p'+sd+':')).sort(),tsid);
const toMap=async(mx,my)=>p.evaluate(([mx,my])=>{const d=window.__dustmap(),c=document.getElementById('map').getBoundingClientRect();return[c.left+(mx-d.cam.x)*d.Z,c.top+(my-d.cam.y)*d.Z]},[mx,my]);
async function stroke(pts){const [sx,sy]=await toMap(...pts[0]);await p.mouse.move(sx,sy);await p.mouse.down();
  for(const q of pts.slice(1)){const [x,y]=await toMap(...q);await p.mouse.move(x,y,{steps:6})}await p.mouse.up();await p.waitForTimeout(600)}
const size=n=>p.evaluate(n=>{const bs=[...document.querySelectorAll('#sizes button')];bs[n<0?bs.length+n:n].click()},n);
// a big town: Extra large brush, a fat zig-zag
await p.keyboard.press('b');await p.click('#p-g6');await size(-1);
const town=[];for(const y of [70,120,170])for(let k=0;k<=12;k++)town.push([y===120?280-k*20:40+k*20,y+(k%2)*25]);await stroke(town);
tsid=(await S()).ops.find(o=>o.t===6).sid;const keep=p.locator('#p-keep');
if(await keep.isHidden())fail('Keep buildings in place should show in the Paint tray');
if(await keep.getAttribute('aria-pressed')!=='true')fail('Keep buildings in place should start on');
const k0=await bkeys();if(k0.length<6)fail('the town should have filled with buildings, got '+k0.length);
// lava, medium brush, across the right half of the town
await p.click('#p-g12');if(await keep.isHidden())fail('the toggle should show for Lava too');
await size(1);await stroke([[170,60],[180,120],[190,190],[200,120],[210,60]]);
let st=await S();const t=st.ops.find(o=>o.t===6);if(!t.lk||!t.lk.b.length)fail('the town should have kept its layout (op.lk)');
const k1=await bkeys();const gone=k0.filter(k=>!k1.includes(k)),added=k1.filter(k=>!k0.includes(k));
if(added.length)fail('painting lava moved or added buildings: '+added.join(', '));
if(!gone.length)fail('the lava should have covered at least one building or prop');
if(k1.length<k0.length/3)fail('most of the town should still stand: '+k1.length+' of '+k0.length);
console.log(`lava over the town: ${k0.length} items before, ${gone.length} under the lava, the rest unmoved`);
await p.screenshot({path:path.join(OUT,'keep_buildings.png')});
// more lava beside the town (not touching it) changes nothing
await stroke([[60,260],[200,270]]);if(JSON.stringify(await bkeys())!==JSON.stringify(k1))fail('lava beside the town changed its buildings');
// a fresh full render from the saved map (what a reload, or a player in a live session, draws) matches
await p.reload();await p.waitForTimeout(1500);
{const r=await bkeys();if(JSON.stringify(r)!==JSON.stringify(k1)){const s2=await S();fail('after a reload the town draws different buildings: '+JSON.stringify({r,k1,lk:s2.ops.map(o=>[o.t,!!o.lk])}))}}
// one more lava stroke over the town, then undo it: the buildings it covered come back
await p.keyboard.press('b');await p.click('#p-g12');await size(1);await stroke([[100,60],[110,130]]);
const k2=await bkeys();if(k2.some(k=>!k0.includes(k)))fail('second lava stroke moved buildings');
await p.keyboard.press('Control+z');await p.waitForTimeout(500);
if(JSON.stringify(await bkeys())!==JSON.stringify(k1))fail('undo should bring back the buildings that stroke covered');
// remove the first lava: the buildings under it come back where they were
await p.keyboard.press('v');const [lx,ly]=await toMap(186,150);await p.mouse.click(lx,ly);await p.waitForTimeout(300);
await p.keyboard.press('Delete');await p.waitForTimeout(600);
st=await S();if(st.ops.filter(o=>o.t===12).length!==1)fail('the lava across the town should be deleted');
if(JSON.stringify(await bkeys())!==JSON.stringify(k0))fail('with the lava gone the town should look exactly as it did');
// toggle off: the next edit drops the kept layout and the town lays out again around new paint
await p.keyboard.press('b');await p.click('#p-g12');
await keep.click();if(await keep.getAttribute('aria-pressed')!=='false')fail('toggle should read off');
await stroke([[170,60],[180,95],[190,130],[200,95],[210,60]]);
st=await S();if(st.ops.some(o=>o.lk))fail('with the toggle off kept layouts should be cleared');
const k3=await bkeys();console.log(`toggle off: ${k3.filter(k=>!k0.includes(k)).length} of ${k3.length} items in new spots`);
await p.reload();await p.waitForTimeout(1500);await p.keyboard.press('b');
if(await p.locator('#p-keep').getAttribute('aria-pressed')!=='false')fail('the toggle should be remembered after a reload');
if(errs.length)fail(errs.join('\n'));
console.log('keep buildings test passed');
}catch(e){console.error('FAIL',e.message);code=1}
await b.close();process.exit(code)})();
