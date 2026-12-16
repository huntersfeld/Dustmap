// Brimstone (hell) set: ash, brimstone, lava, skull road and infernal citadel ground; pits in hell ground glow red;
// hell decor, lights and traps in the Objects tray; the Hell tab of demon tokens, including Large (2×2) ones (horned devil, pit fiend, lava golem) and the Huge (3×3) abyssal tyrant.
// Checks a sample hell map draws without errors, citadels fill with buildings, Large tokens pick and die at their size,
// and a partial redraw over lava, skull road and a citadel matches a full redraw pixel for pixel.
// Run after `python3 app/build_dustmap.py`. Writes app/tests/output/hell_*.png.
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const {pathToFileURL}=require('url');
const PAGE=pathToFileURL(path.resolve(__dirname,'..','dustmap.html')).href;const OUT=path.join(__dirname,'output');fs.mkdirSync(OUT,{recursive:true});
const MAN=JSON.parse(fs.readFileSync(path.resolve(__dirname,'..','token_manifest.json'),'utf8'));
const HELL=MAN.map((id,i)=>[id,i]).filter(([id])=>id.startsWith('hell_'));
const G=16,P=(c,r)=>[c*G,r*G];
const HELL_OBJS=['spire','forge','hcage','bonepile','spike','hchains','gibbet','obsidian','vent','dstatue','throne','anvil','sigil','brazier','fissure','soullamp','hellgate','geyser','scircle','keg'];
// a 40 x 28 sample: ash ground, a raised brimstone shelf, a lava river under a skull road, a glowing pit and a citadel
function sampleMap(){const ops=[],objs=[],toks=[];let sid=900;
  const poly=(t,pts)=>ops.push({kind:'poly',layer:'ground',t,pts:pts.map(q=>P(...q)),sid:sid++});
  const stroke=(t,r,pts)=>ops.push({kind:'stroke',layer:'ground',t,r,pts:pts.map(q=>P(...q)),sid:sid++});
  const height=(h,pts)=>ops.push({kind:'poly',layer:'height',h,s:1,pts:pts.map(q=>P(...q)),sid:sid++});
  const shelf=[[14,-1],[41,-1],[41,8],[33,9.5],[26,8.5],[20,5],[14,4]];height(1,shelf);poly(11,shelf);
  stroke(12,30,[[-1,9],[6,10],[11,13],[15,17],[18,22],[20,29]]);
  stroke(13,14,[[-1,22],[7,23],[13,21],[20,19],[27,19.5],[31,19]]);
  height(-2,[[2,13],[7,12.5],[8.5,15],[6.5,17.5],[2.5,17],[1.5,15]]);
  poly(14,[[27,12],[41,11.5],[41,29],[26,29],[25.5,18]]);
  HELL_OBJS.forEach((k,i)=>objs.push({k,x:G*(1.5+2*(i%10)),y:G*(i<10?2.5:6.5)+(['spire','forge','hcage'].includes(k)?0:0),v:0}));
  HELL.filter(([id])=>!/_[bc]_idle$/.test(id)).forEach(([id,s],i)=>toks.push({s,x:G*(3+i*2+(id==='hell_tyrant_idle'?3:id==='hell_golem_idle'?6:0)),y:G*25,o:i}));
  return{v:3,cols:40,rows:28,base:10,seed:66,rag:5,ops,objects:objs,tokens:toks,skip:[]}}
(async()=>{const b=await chromium.launch();let code=0;
try{const p=await b.newPage({viewport:{width:1500,height:1000}});
const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message));const fail=m=>{throw new Error(m)};
await p.goto(PAGE);await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(1500);
const anim=on=>p.evaluate(on=>{const a=document.getElementById('anim');a.checked=on;a.dispatchEvent(new Event('change'))},on);
await anim(false);
const file=path.join(OUT,'hell_sample.dustmap.json');
fs.writeFileSync(file,JSON.stringify({format:'dustmap',kind:'map',version:1,name:'Brimstone sample',exported:new Date().toISOString(),map:sampleMap()}));
await p.setInputFiles('#libfile',file);await p.waitForTimeout(2500);await p.keyboard.press('Escape');await p.keyboard.press('0');await p.waitForTimeout(600);
const S=()=>p.evaluate(()=>window.__dustmap());
let st=(await S()).st;if(st.base!==10||st.ops.length<6)fail('the hell sample should be open, got base '+st.base+' with '+st.ops.length+' ops');
// every hell ground is on the map, and the pit sits in ash
const counts=await p.evaluate(()=>{const t=window.__terrain(),c={};for(const v of t.L)c[v]=(c[v]||0)+1;return c});
for(const t of [10,11,12,13,14])if(!counts[t])fail('terrain '+t+' missing from the raster: '+JSON.stringify(counts));
// the citadel filled itself: count dark obsidian roof pixels inside it, and a glowing lava core exists
const px=await p.evaluate(()=>{const t=window.__terrain(),g=t.cv.getContext('2d'),d=g.getImageData(0,0,t.W,t.H).data;let roof=0,core=0,pit=0;
  for(let y=0;y<t.H;y++)for(let x=0;x<t.W;x++){const i=(y*t.W+x)*4,r=d[i],gg=d[i+1],b=d[i+2];
    if(x>27*16&&y>12*16&&r===104&&gg===90&&b===124)roof++;if(r===255&&gg===190&&b===80)core++;
    if(x>2*16&&x<7*16&&y>13*16&&y<17*16&&r>100&&gg<70)pit++}return{roof,core,pit}});
if(px.roof<20)fail('the citadel should grow spires (ridge pixels: '+px.roof+')');
if(px.core<20)fail('the lava should have a hot core (pixels: '+px.core+')');
if(px.pit<200)fail('the pit dug into ash should glow red (pixels: '+px.pit+')');
const box=await (await p.$('#map')).boundingBox();
await p.screenshot({path:path.join(OUT,'hell_map.png'),clip:box});
// trays: Hell tokens, Hell decor, hell lights and traps
await p.keyboard.press('t').catch(()=>{});
const trays=await p.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return{hellTab:ids.includes('tg-Hell'),hellDecor:ids.includes('os-hell')}});
if(!trays.hellTab)fail('the Tokens tray should have a Hell tab');if(!trays.hellDecor)fail('Decor should have a Hell subcategory');
for(const k of HELL_OBJS)if(!(await p.$('#o-'+k)))fail('the Objects tray should offer '+k);
await p.keyboard.press('o');await p.click('#oc-decor');await p.click('#os-hell');await p.waitForTimeout(200);
await p.screenshot({path:path.join(OUT,'hell_decor_tray.png'),clip:{x:0,y:1000-240,width:1500,height:240}});
await p.click('#tg-Hell').catch(async()=>{await p.keyboard.press('Escape')});
// a Large token picks from high on its body (a 32 px token's box would miss), and dies at its own size
const big=HELL.find(([id])=>id==='hell_pitfiend_idle')[1];
const ti=st.tokens.findIndex(t=>t.s===big);const T=st.tokens[ti];
await p.keyboard.press('v');await p.waitForTimeout(100);
const d=await S();const sx=box.x+(T.x-d.cam.x)*d.Z,sy=box.y+(T.y-40-d.cam.y)*d.Z;
await p.mouse.click(sx,sy);await p.waitForTimeout(200);
const sel=(await S()).sel;if(!sel||sel.type!=='token'||sel.i!==ti)fail('clicking a pit fiend 40 px above its feet should select it: '+JSON.stringify(sel));
await p.keyboard.press('k');await p.waitForTimeout(300);
if((await S()).kills<1)fail('K should kill the selected pit fiend');
await anim(true);await p.waitForTimeout(900);
await p.screenshot({path:path.join(OUT,'hell_kill_large.png'),clip:{x:sx-160,y:sy-160,width:320,height:260}});
await anim(false);
// a Huge (3x3) token picks from its horns, 80 px above its feet, and dies too
{const hu=HELL.find(([id])=>id==='hell_tyrant_idle');if(!hu)fail('the manifest should list the Huge abyssal tyrant');
  const hi=st.tokens.findIndex(t=>t.s===hu[1]);if(hi<0)fail('the sample should hold a tyrant');const H=st.tokens[hi];
  const ATL=JSON.parse(fs.readFileSync(path.resolve(__dirname,'..','..','sprites','game_ready','hell','hell_idle_atlas.json'),'utf8')).animations;
  if(ATL.hell_tyrant_idle.size!==96)fail('the tyrant should be a 96 px (Huge) token');
  await p.keyboard.press('Escape');const d2=await S();const hx=box.x+(H.x-d2.cam.x)*d2.Z,hy=box.y+(H.y-80-d2.cam.y)*d2.Z;
  await p.mouse.click(hx,hy);await p.waitForTimeout(200);
  const D2=await S(),s2=D2.sel;if(!s2||s2.type!=='token'||D2.st.tokens[s2.i].s!==hu[1])fail('clicking a tyrant 80 px above its feet should select it: '+JSON.stringify(s2));
  await p.screenshot({path:path.join(OUT,'hell_huge_token.png'),clip:{x:hx-200,y:hy-120,width:400,height:260}});
  const k0=(await S()).kills;await p.keyboard.press('k');await p.waitForTimeout(300);
  if((await S()).kills<=k0)fail('K should kill the selected tyrant')}
// the lava golem is Large too: listed in the Hell tab, picks from its head 40 px above its feet, and dies
{const go=HELL.find(([id])=>id==='hell_golem_idle');if(!go)fail('the manifest should list the lava golem');
  const ATL=JSON.parse(fs.readFileSync(path.resolve(__dirname,'..','..','sprites','game_ready','hell','hell_idle_atlas.json'),'utf8')).animations;
  for(const v of ['','_b','_c'])if(ATL['hell_golem'+v+'_idle'].size!==64)fail('every lava golem colour should be a 64 px (Large) token');
  const gi=st.tokens.findIndex(t=>t.s===go[1]);if(gi<0)fail('the sample should hold a lava golem');const Gt=st.tokens[gi];
  await p.keyboard.press('Escape');const d3=await S();const gx=box.x+(Gt.x-d3.cam.x)*d3.Z,gy=box.y+(Gt.y-40-d3.cam.y)*d3.Z;
  await p.mouse.click(gx,gy);await p.waitForTimeout(200);
  const D3=await S(),s3=D3.sel;if(!s3||s3.type!=='token'||D3.st.tokens[s3.i].s!==go[1])fail('clicking a lava golem 40 px above its feet should select it: '+JSON.stringify(s3));
  await anim(true);await p.waitForTimeout(400);
  await p.screenshot({path:path.join(OUT,'hell_golem_token.png'),clip:{x:gx-160,y:gy-110,width:320,height:200}});
  await anim(false);
  const n0=(await S()).st.tokens.length;await p.keyboard.press('k');await p.waitForTimeout(300);
  const D4=await S();if(D4.st.tokens.length!==n0-1||D4.st.tokens.some(t=>t.s===go[1]))fail('K should kill the selected lava golem')}
// partial redraws over hell ground match a full redraw
const shape=async(t,pts)=>{await p.keyboard.press('d');await p.click('#p-g'+t);const dd=await S();
  for(const [x,y] of pts){await p.mouse.click(box.x+(x-dd.cam.x)*dd.Z,box.y+(y-dd.cam.y)*dd.Z);await p.waitForTimeout(250)}await p.keyboard.press('Enter');await p.waitForTimeout(700)};
await p.keyboard.press('b');await p.waitForTimeout(100);
await shape(12,[P(20,12),P(24,11),P(25,15),P(21,16)]);
await shape(13,[P(8,4),P(12,4),P(12,6),P(8,6)]);
await shape(14,[P(30,13),P(36,13),P(36,18),P(30,18)]);
await shape(10,[P(14,20),P(19,20),P(19,24),P(14,24)]);
const sig=()=>p.evaluate(()=>{const t=window.__terrain(),d=t.cv.getContext('2d').getImageData(0,0,t.W,t.H).data;let h=0;for(let i=0;i<d.length;i++)h=(Math.imul(h,31)+d[i])|0;return h});
const part=await sig();
await p.evaluate(()=>{const r=document.getElementById('rag');r.dispatchEvent(new Event('input'))});await p.waitForTimeout(1500);
const full=await sig();
if(part!==full)fail('a partial redraw over hell ground differs from a full redraw');
if(errs.length)fail(errs.join(' | '));
console.log('PASS: hell biome');
}catch(e){console.error('FAIL',e.message);code=1}
await b.close();process.exit(code)})();
