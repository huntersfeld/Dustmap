// Auto-buildings toggle: Town and Infernal citadel paint with their buildings on or off.
// Paints a town with it on (buildings appear), one with it off (just ground, op.nb), then flips the off one on from Select
// (buildings appear, one undo takes it back), and checks the choice is remembered after a reload.
// Run after `python3 app/build_dustmap.py`. Writes app/tests/output/auto_buildings.png.
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const {pathToFileURL}=require('url');
const PAGE=pathToFileURL(path.resolve(__dirname,'..','dustmap.html')).href;const OUT=path.join(__dirname,'output');fs.mkdirSync(OUT,{recursive:true});
(async()=>{const b=await chromium.launch();let code=0;
try{const p=await b.newPage({viewport:{width:1400,height:900}});
const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message));const fail=m=>{throw new Error(m)};
await p.goto(PAGE);await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(1500);
await p.evaluate(()=>{const a=document.getElementById('anim');a.checked=false;a.dispatchEvent(new Event('change'))});
// a fresh 40 x 28 sand map
await p.evaluate(()=>{const s=window.__dustmap().st;s.ops.length=0;s.objects.length=0;s.tokens.length=0});
await p.keyboard.press('Escape');await p.keyboard.press('0');await p.waitForTimeout(400);
const S=()=>p.evaluate(()=>window.__dustmap().st);
// count auto-placed buildings per shape: town keys start t<sid>:, citadel keys h<sid>:
const built=()=>p.evaluate(()=>{const n={};for(const k of window.__genKeys()){const m=/^([th])(\d+):/.exec(k);if(m)n[m[2]]=(n[m[2]]||0)+1}return n});
const toMap=async(mx,my)=>p.evaluate(([mx,my])=>{const d=window.__dustmap(),c=document.getElementById('map').getBoundingClientRect();return[c.left+(mx-d.cam.x)*d.Z,c.top+(my-d.cam.y)*d.Z]},[mx,my]);
async function paintStroke(y0){await p.keyboard.press('b');await p.click('#p-g6');
  // Extra large brush, a fat zig-zag so the town is wide enough for buildings
  const pts=[];for(let k=0;k<=12;k++)pts.push([40+k*20,y0+(k%2)*30]);
  const [sx,sy]=await toMap(...pts[0]);await p.mouse.move(sx,sy);await p.mouse.down();
  for(const q of pts.slice(1)){const [x,y]=await toMap(...q);await p.mouse.move(x,y,{steps:4})}
  await p.mouse.up();await p.waitForTimeout(500)}
await p.keyboard.press('b');await p.click('#p-g6');
const bld=p.locator('#p-bld');
if(await bld.isHidden())fail('the Auto-buildings toggle should show when Town is picked');
if(await bld.getAttribute('aria-pressed')!=='true')fail('Auto-buildings should start on');
// Sizes: Extra large
await p.evaluate(()=>{const b=[...document.querySelectorAll('#sizes button')].pop();b&&b.click()});
await paintStroke(70);
let st=await S();const a=st.ops[st.ops.length-1];if(a.t!==6||a.nb)fail('first town should have buildings on: '+JSON.stringify({t:a.t,nb:a.nb}));
let n=await built();if(!n[a.sid])fail('the town painted with Auto-buildings on should fill with buildings: '+JSON.stringify(n));
// turn it off and paint a second town
await bld.click();if(await bld.getAttribute('aria-pressed')!=='false')fail('toggle should read off');
await paintStroke(260);
st=await S();const o=st.ops[st.ops.length-1];if(o.t!==6||o.nb!==1)fail('second town should be painted with nb:1');
n=await built();if(n[o.sid])fail('a town painted with Auto-buildings off has '+n[o.sid]+' buildings');if(!n[a.sid])fail('the first town lost its buildings');
const L=await p.evaluate(()=>{let c=0;for(const v of window.__terrain().L)if(v===6)c++;return c});if(L<4000)fail('town ground should still be painted, only '+L+' px');
await p.screenshot({path:path.join(OUT,'auto_buildings.png')});
// other terrains don't show the toggle
await p.click('#p-g7');if(!(await bld.isHidden()))fail('the toggle should hide for Stone');
await p.click('#p-g14');if(await bld.isHidden())fail('the toggle should show for Infernal citadel');
// Select the empty town and turn its buildings on
await p.keyboard.press('v');const [cx,cy]=await toMap(140,275);await p.mouse.click(cx,cy);await p.waitForTimeout(300);
if(await bld.isHidden())fail('the toggle should show for a selected town shape');
if(await bld.getAttribute('aria-pressed')!=='false')fail('the selected empty town should read off');
await bld.click();await p.waitForTimeout(500);
st=await S();if(st.ops.some(q=>q.sid===o.sid&&q.nb))fail('the selected town should have Auto-buildings back on');
n=await built();if(!n[o.sid])fail('the selected town should fill with buildings once turned on');
await p.keyboard.press('Control+z');await p.waitForTimeout(500);
st=await S();if(!st.ops.some(q=>q.sid===o.sid&&q.nb===1))fail('undo should turn its buildings off again');
n=await built();if(n[o.sid])fail('after undo the town should be empty again');
// the brush choice (off) is remembered per browser
await p.reload();await p.waitForTimeout(1500);await p.keyboard.press('b');await p.click('#p-g6');
if(await p.locator('#p-bld').getAttribute('aria-pressed')!=='false')fail('Auto-buildings off should be remembered after a reload');
if(errs.length)fail(errs.join('\n'));
console.log('auto buildings test passed');
}catch(e){console.error('FAIL',e.message);code=1}
await b.close();process.exit(code)})();
