// Castle tools (megastructures): Castle wall, Castle tower, Infernal wall and Infernal spire grounds.
// Walls stand two levels above their ground and towers three; a wall drawn with Shape gets a tower on every corner;
// a brush click makes a round tower, a Shape tower a keep of any outline. Checks a sample devil castle draws without
// errors, heights and corner towers come out right, the tray shows the castle options, drawing a wall with the UI works,
// and a partial redraw over castle pieces matches a full redraw pixel for pixel.
// Run after `python3 app/build_dustmap.py`. Writes app/tests/output/castle_*.png.
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const {pathToFileURL}=require('url');
const PAGE=pathToFileURL(path.resolve(__dirname,'..','dustmap.html')).href;const OUT=path.join(__dirname,'output');fs.mkdirSync(OUT,{recursive:true});
const G=16,P=(c,r)=>[c*G,r*G];
// a 50 x 34 devil castle on ash: lava moat, a bone-shaped curtain wall with spires on its corners, a hipped keep,
// a skull road in through a gate (road painted over the wall), and a small stone castle for comparison
function sampleMap(){const ops=[],objs=[];let sid=700;
  const poly=(t,pts,x={})=>ops.push({kind:'poly',layer:'ground',t,pts:pts.map(q=>P(...q)),sid:sid++,...x});
  const stroke=(t,r,pts,x={})=>ops.push({kind:'stroke',layer:'ground',t,r,pts:pts.map(q=>P(...q)),sid:sid++,...x});
  stroke(12,40,[[-1,2],[10,1],[22,0.5]]);stroke(12,30,[[46,30],[52,24]]);
  poly(11,[[6,4],[40,3],[44,10],[42,27],[30,31],[10,29],[4,18]]);
  poly(13,[[9,7],[38,6],[40,24],[11,26]]);
  stroke(17,8,[[9,7],[22,5],[38,6],[40,15],[40,24],[11,26],[7,16],[9,7]],{tw:24});
  poly(18,[[20,12],[30,12],[30,19],[20,19]]);
  stroke(18,20,[[34,20]]);stroke(18,14,[[14,20]]);
  stroke(13,20,[[25,34],[25.5,27],[25,22]]);
  stroke(15,8,[[2,31],[2,26],[8,26]],{tw:20});stroke(16,16,[[5,30]]);
  objs.push({k:'brazier',x:P(23,21)[0],y:P(23,21)[1],v:0},{k:'brazier',x:P(28,21)[0],y:P(28,21)[1],v:0});
  return{v:3,cols:50,rows:34,base:10,seed:31,rag:5,ops,objects:objs,tokens:[],skip:[]}}
(async()=>{const b=await chromium.launch();let code=0;
try{const p=await b.newPage({viewport:{width:1500,height:1000}});
const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message));const fail=m=>{throw new Error(m)};
await p.goto(PAGE);await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(1500);
const anim=on=>p.evaluate(on=>{const a=document.getElementById('anim');a.checked=on;a.dispatchEvent(new Event('change'))},on);
await anim(false);
const file=path.join(OUT,'castle_sample.dustmap.json');
fs.writeFileSync(file,JSON.stringify({format:'dustmap',kind:'map',version:1,name:'Devil castle',exported:new Date().toISOString(),map:sampleMap()}));
await p.setInputFiles('#libfile',file);await p.waitForTimeout(2500);await p.keyboard.press('Escape');await p.keyboard.press('0');await p.waitForTimeout(600);
const S=()=>p.evaluate(()=>window.__dustmap());
const st=(await S()).st;if(st.cols!==50||st.ops.length<10)fail('the castle sample should be open, got '+st.cols+' cols with '+st.ops.length+' ops');
// every castle ground is on the map; walls are +2, towers +3, the gate (skull road over the wall) is flat
const at=(c,r)=>p.evaluate(([x,y])=>{const t=window.__terrain();const i=y*t.W+x;return{L:t.L[i],h:t.Hm[i]}},[Math.round(c*G),Math.round(r*G)]);
const counts=await p.evaluate(()=>{const t=window.__terrain(),c={};for(const v of t.L)c[v]=(c[v]||0)+1;return c});
for(const t of [15,16,17,18])if(!counts[t])fail('terrain '+t+' missing from the raster: '+JSON.stringify(counts));
const wall=await at(16,6.1);if(wall.L!==17||wall.h!==2)fail('the infernal wall should be +2: '+JSON.stringify(wall));
const corner=await at(40,15);if(corner.L!==18||corner.h!==3)fail('a corner of the wall should have a +3 spire: '+JSON.stringify(corner));
const keep=await at(25,15.5);if(keep.L!==18||keep.h!==3)fail('the keep should be a +3 spire: '+JSON.stringify(keep));
const gate=await at(25.4,26.6);if(gate.L!==13||gate.h!==0)fail('the road over the wall should cut a flat gate: '+JSON.stringify(gate));
const inside=await at(20,22);if(inside.h!==0)fail('the courtyard should stay at ground level: '+JSON.stringify(inside));
// roofs got finials (bone tips on the infernal spires, gold on the stone tower) and the walls got bone merlons
const px=await p.evaluate(()=>{const t=window.__terrain(),d=t.cv.getContext('2d').getImageData(0,0,t.W,t.H).data;let bone=0,gold=0,mer=0;
  for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2];if(r===248&&g===240&&b===220)bone++;if(r===255&&g===232&&b===150)gold++;if(r===214&&g===204&&b===178)mer++}return{bone,gold,mer}});
if(px.bone<4)fail('the spires should have bone tips: '+JSON.stringify(px));if(px.gold<1)fail('the stone tower should have a gold finial: '+JSON.stringify(px));
if(px.mer<200)fail('the infernal wall should have bone merlons: '+JSON.stringify(px));
const box=await (await p.$('#map')).boundingBox();
await p.screenshot({path:path.join(OUT,'castle_map.png'),clip:box});
// the tray: picking a wall shows thickness (and, in Shape, corner towers and tower size); a tower shows only its size
await p.keyboard.press('b');await p.click('#p-g17');await p.waitForTimeout(150);
let vis=await p.evaluate(()=>['pane-castle','pane-size','wallw','ctow','towd'].map(id=>!document.getElementById(id).hidden&&!document.getElementById(id).closest('[hidden]')));
if(JSON.stringify(vis)!=='[true,false,true,false,false]')fail('brushing a wall should show only the thickness: '+vis);
await p.keyboard.press('d');await p.waitForTimeout(150);
vis=await p.evaluate(()=>['pane-castle','pane-size','wallw','ctow','towd'].map(id=>!document.getElementById(id).closest('[hidden]')));
if(JSON.stringify(vis)!=='[true,false,true,true,true]')fail('drawing a wall should show thickness, corner towers and tower size: '+vis);
await p.screenshot({path:path.join(OUT,'castle_tray.png'),clip:{x:0,y:1000-200,width:1500,height:200}});
// draw a stone wall with Shape: 2 squares thick, closed loop, towers on the corners
await p.click('#p-g15');await p.click('#wallw [data-v="2"]');await p.click('#towd [data-v="4"]');
const dd=await S(),sc=(c,r)=>[box.x+(c*G-dd.cam.x)*dd.Z,box.y+(r*G-dd.cam.y)*dd.Z];
for(const q of [[44,4],[48,4],[48,9],[44,9],[44,4]]){await p.mouse.click(...sc(...q));await p.waitForTimeout(250)}
await p.waitForTimeout(800);
const nw=(await S()).st.ops.at(-1);if(nw.t!==15||nw.kind!=='stroke'||nw.r!==16||nw.tw!==32||nw.pts.length!==5)fail('the new wall should be a closed 2-square stroke with 4-square towers: '+JSON.stringify(nw));
const ct=await at(48,9);if(ct.L!==16||ct.h!==3)fail('the drawn wall should have a stone tower on its corner: '+JSON.stringify(ct));
// a brush click with a tower makes a round tower of the picked size
await p.keyboard.press('b');await p.click('#p-g18');await p.click('#towd [data-v="2"]');await p.mouse.click(...sc(3,12));await p.waitForTimeout(600);
const tw=(await S()).st.ops.at(-1);if(tw.t!==18||tw.r!==16||tw.pts.length!==1)fail('a brush click should make a 2-square spire: '+JSON.stringify(tw));
// the partial redraws above match a full redraw
const sig=()=>p.evaluate(()=>{const t=window.__terrain(),d=t.cv.getContext('2d').getImageData(0,0,t.W,t.H).data;let h=0;for(let i=0;i<d.length;i++)h=(Math.imul(h,31)+d[i])|0;return h});
const part=await sig();
await p.evaluate(()=>{const r=document.getElementById('rag');r.dispatchEvent(new Event('input'))});await p.waitForTimeout(1500);
const full=await sig();
if(part!==full)fail('a partial redraw over castle pieces differs from a full redraw');
await p.screenshot({path:path.join(OUT,'castle_drawn.png'),clip:box});
if(errs.length)fail(errs.join(' | '));
console.log('PASS: castle');
}catch(e){console.error('FAIL',e.message);code=1}
await b.close();process.exit(code)})();
