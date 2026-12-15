// Castles (megastructures): the Castle and Infernal castle grounds. The outline you draw becomes one closed castle seen
// from the front at an angle: front wall with a gate, battlements and roof, towers on the corners and spires inside.
// Checks a sample devil castle draws without errors, the castle is solid to walk (+3) while the picture has no cliff
// face, towers reach up over the ground behind it, drawing one with the UI works, and partial redraws (including an
// edit just behind a castle, where its spires are) match a full redraw pixel for pixel.
// Run after `python3 app/build_dustmap.py`. Writes app/tests/output/castle_*.png.
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const {pathToFileURL}=require('url');
const PAGE=pathToFileURL(path.resolve(__dirname,'..','dustmap.html')).href;const OUT=path.join(__dirname,'output');fs.mkdirSync(OUT,{recursive:true});
const G=16,P=(c,r)=>[c*G,r*G];
// a 50 x 34 hell map: lava, a brimstone shelf, a big infernal castle with a skull road up to its gate, and a small stone castle
function sampleMap(){const ops=[];let sid=700;
  const poly=(t,pts)=>ops.push({kind:'poly',layer:'ground',t,pts:pts.map(q=>P(...q)),sid:sid++});
  const stroke=(t,r,pts)=>ops.push({kind:'stroke',layer:'ground',t,r,pts:pts.map(q=>P(...q)),sid:sid++});
  stroke(12,40,[[-1,2],[10,1],[22,0.5]]);stroke(12,30,[[46,32],[52,26]]);
  poly(11,[[6,8],[40,7],[44,14],[42,29],[30,32],[10,31],[4,20]]);
  stroke(13,20,[[25,34],[25.5,28],[25,24]]);
  poly(16,[[10,12],[18,10],[33,10],[39,13],[38,25],[28,24],[22,24],[12,25],[9,18]]);
  poly(15,[[42,24],[49,24],[49,31],[42,31]]);
  return{v:3,cols:50,rows:34,base:10,seed:31,rag:5,ops,objects:[],tokens:[],skip:[]}}
(async()=>{const b=await chromium.launch();let code=0;
try{const p=await b.newPage({viewport:{width:1500,height:1000}});
const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message));const fail=m=>{throw new Error(m)};
await p.goto(PAGE);await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(1500);
await p.evaluate(()=>{const a=document.getElementById('anim');a.checked=false;a.dispatchEvent(new Event('change'))});
const file=path.join(OUT,'castle_sample.dustmap.json');
fs.writeFileSync(file,JSON.stringify({format:'dustmap',kind:'map',version:1,name:'Devil castle',exported:new Date().toISOString(),map:sampleMap()}));
await p.setInputFiles('#libfile',file);await p.waitForTimeout(2500);await p.keyboard.press('Escape');await p.keyboard.press('0');await p.waitForTimeout(600);
const S=()=>p.evaluate(()=>window.__dustmap());
const st=(await S()).st;if(st.cols!==50||st.ops.length<6)fail('the castle sample should be open, got '+st.cols+' cols with '+st.ops.length+' ops');
const at=(c,r)=>p.evaluate(([x,y])=>{const t=window.__terrain(),i=y*t.W+x,d=t.cv.getContext('2d').getImageData(x,y,1,1).data;return{L:t.L[i],h:t.Hm[i],c:[d[0],d[1],d[2]]}},[Math.round(c*G),Math.round(r*G)]);
const inside=await at(24,18);if(inside.L!==16||inside.h<3)fail('the castle should be solid (+3) to walk: '+JSON.stringify(inside));
const road=await at(25,30);if(road.L!==13||road.h!==0)fail('the road up to the gate should stay flat: '+JSON.stringify(road));
// the gate glows; the keep and towers reach over the ground behind the castle (above its north edge)
const px=await p.evaluate(()=>{const t=window.__terrain(),d=t.cv.getContext('2d').getImageData(0,0,t.W,t.H).data;let gate=0,above=0,stone=0;
  for(let y=0;y<t.H;y++)for(let x=0;x<t.W;x++){const i=(y*t.W+x)*4,r=d[i],g=d[i+1],b=d[i+2];
    if(r===255&&g===206&&b===100)gate++;if(y<10*16&&x>10*16&&x<39*16&&t.L[y*t.W+x]!==16&&r<90&&g<70&&b<100&&b>r)above++;
    if(r===236&&g===196&&b===92)stone++}return{gate,above,stone}});
if(px.gate<20)fail('the infernal gate should glow: '+JSON.stringify(px));
if(px.above<200)fail('spires should rise over the ground behind the castle: '+JSON.stringify(px));
if(px.stone<3)fail('the stone castle should have gold finials on its spires: '+JSON.stringify(px));
const box=await (await p.$('#map')).boundingBox();
await p.screenshot({path:path.join(OUT,'castle_map.png'),clip:box});
// Select picks up a spire and drags it; the move is kept on the castle (op.mv) and undoes
await p.keyboard.press('v');await p.waitForTimeout(100);
const parts=await p.evaluate(()=>window.__cparts());const big=parts.find(c=>c.parts.length>4);if(!big)fail('the castle should list its towers and spires: '+JSON.stringify(parts));
const sp=big.parts.reduce((a,q)=>(q.b[3]-q.b[1])>(a.b[3]-a.b[1])?q:a);   // the tallest: the keep
let d0=await S();const scr=(x,y)=>[box.x+(x-d0.cam.x)*d0.Z,box.y+(y-d0.cam.y)*d0.Z];
const gx=(sp.b[0]+sp.b[2])/2,gy=sp.b[1]+(sp.b[3]-sp.b[1])*.6,before=await p.evaluate(()=>{const t=window.__terrain();return t.cv.getContext('2d').getImageData(0,0,t.W,t.H).data.join()});
await p.mouse.move(...scr(gx,gy));await p.mouse.down();for(let k=1;k<=8;k++){await p.mouse.move(...scr(gx+k*5,gy+k*2));await p.waitForTimeout(30)}await p.mouse.up();await p.waitForTimeout(900);
let cop=(await S()).st.ops[big.i];const mv=cop.mv&&cop.mv[sp.n];if(!mv||mv[0]!==40||mv[1]!==16)fail('dragging the keep should move it 40, 16: '+JSON.stringify(cop.mv));
const moved=await p.evaluate(()=>{const t=window.__terrain();return t.cv.getContext('2d').getImageData(0,0,t.W,t.H).data.join()});if(moved===before)fail('the castle should redraw with the keep moved');
const ps=await p.evaluate(()=>window.__cparts());const np=ps.find(c=>c.i===big.i).parts.find(q=>q.n===sp.n);if(Math.round(np.b[0]-sp.b[0])!==40)fail('the keep should be listed where it was dropped: '+JSON.stringify(np));
await p.screenshot({path:path.join(OUT,'castle_spire_moved.png'),clip:box});
await p.keyboard.press('Control+z');await p.waitForTimeout(900);cop=(await S()).st.ops[big.i];if(cop.mv&&cop.mv[sp.n])fail('undo should put the keep back: '+JSON.stringify(cop.mv));
// click a spire: it's selected with handles; drag its top handle up to make it taller, Del removes it, Restore brings it back
const parts2=(await p.evaluate(()=>window.__cparts())).find(c=>c.i===big.i).parts,sp2=parts2.filter(q=>!q.hall&&!q.tower).sort((a,b)=>b.y-a.y)[0];
d0=await S();
await p.mouse.click(...scr(sp2.x,sp2.y-sp2.h*.5));await p.waitForTimeout(400);
let ss=(await S()).sel;if(!ss||ss.type!=='cpart')fail('clicking a spire should select it: '+JSON.stringify(ss));
{const g=(await p.evaluate(()=>window.__cparts())).find(c=>c.i===big.i).parts.find(q=>q.n===ss.n);Object.assign(sp2,g);if(g.hall)fail('the click should pick a spire, got a hall')}
await p.mouse.move(...scr(sp2.x,sp2.y-sp2.h));await p.mouse.down();for(let k=1;k<=6;k++){await p.mouse.move(...scr(sp2.x,sp2.y-sp2.h-k*5));await p.waitForTimeout(30)}await p.mouse.up();await p.waitForTimeout(900);
cop=(await S()).st.ops[big.i];if(!cop.pz||!cop.pz[sp2.n]||cop.pz[sp2.n].h!==Math.round(sp2.h)+30)fail('dragging the top handle should make the spire 30 px taller: '+JSON.stringify(cop.pz)+' was '+sp2.h);
await p.screenshot({path:path.join(OUT,'castle_spire_resized.png'),clip:box});
await p.keyboard.press('Delete');await p.waitForTimeout(900);
cop=(await S()).st.ops[big.i];if(!(cop.pdel||[]).includes(sp2.n))fail('Del should remove the selected spire: '+JSON.stringify(cop.pdel));
if((await p.evaluate(()=>window.__cparts())).find(c=>c.i===big.i).parts.some(q=>q.n===sp2.n))fail('a removed spire should not be drawn');
const restore=await p.$('#selbar button[aria-label="Bring back removed pieces"]');if(!restore)fail('the castle should offer Restore after a removal');
await restore.click();await p.waitForTimeout(900);if((await S()).st.ops[big.i].pdel)fail('Restore should bring the spire back');
// + Spire adds one in the middle, selected
await (await p.$('#selbar button[aria-label="Add a spire"]')).click();await p.waitForTimeout(900);
cop=(await S()).st.ops[big.i];ss=(await S()).sel;if(!cop.add||cop.add.length!==1||ss.type!=='cpart'||ss.n!==1000)fail('+ Spire should add a selected spire: '+JSON.stringify(cop.add)+' '+JSON.stringify(ss));
if(!(await p.evaluate(()=>window.__cparts())).find(c=>c.i===big.i).parts.some(q=>q.n===1000))fail('the added spire should be drawn');
await p.keyboard.press('Escape');
// a castle brushed on becomes a shape with a few corners (no brush path to look at)
await p.keyboard.press('b');await p.click('#p-g15');d0=await S();
await p.mouse.move(...scr(80,420));await p.mouse.down();for(let k=0;k<=24;k++){const a=k/24*Math.PI*2;await p.mouse.move(...scr(80+Math.cos(a)*40,440+Math.sin(a)*24));await p.waitForTimeout(15)}
await p.mouse.up();await p.waitForTimeout(900);
const bc=(await S()).st.ops.find(o=>o.t===15&&o.pts.some(q=>q[0]<130&&q[1]>380));if(!bc||bc.kind!=='poly'||bc.pts.length>30)fail('a brushed castle should become a simple shape: '+JSON.stringify(bc&&{k:bc.kind,n:bc.pts.length}));
await p.keyboard.press('v');
// draw a stone castle with Shape
await p.keyboard.press('d');await p.click('#p-g15');await p.waitForTimeout(150);
const dd=await S(),sc=(c,r)=>[box.x+(c*G-dd.cam.x)*dd.Z,box.y+(r*G-dd.cam.y)*dd.Z];
for(const q of [[1,25],[9,25],[9,32],[1,32]]){await p.mouse.click(...sc(...q));await p.waitForTimeout(250)}
await p.keyboard.press('Enter');await p.waitForTimeout(900);
const nw=(await S()).st.ops.at(-1);if(nw.t!==15||nw.kind!=='poly')fail('the new castle should be a Castle shape: '+JSON.stringify(nw));
// an edit just behind the big castle, where its spires stand, keeps them
await p.click('#p-g10');for(const q of [[20,4],[30,4],[30,9],[20,9]]){await p.mouse.click(...sc(...q));await p.waitForTimeout(250)}
await p.keyboard.press('Enter');await p.waitForTimeout(900);
const sig=()=>p.evaluate(()=>{const t=window.__terrain(),d=t.cv.getContext('2d').getImageData(0,0,t.W,t.H).data;let h=0;for(let i=0;i<d.length;i++)h=(Math.imul(h,31)+d[i])|0;return h});
const part=await sig();
await p.evaluate(()=>{const r=document.getElementById('rag');r.dispatchEvent(new Event('input'))});await p.waitForTimeout(1500);
const full=await sig();
if(part!==full)fail('a partial redraw around castles differs from a full redraw');
await p.screenshot({path:path.join(OUT,'castle_drawn.png'),clip:box});
if(errs.length)fail(errs.join(' | '));
console.log('PASS: castle');
}catch(e){console.error('FAIL',e.message);code=1}
await b.close();process.exit(code)})();
