// Bridges and ladders: a bridge between two +3 cliffs carries a player across a gorge at +3, while a token in the gorge
// walks underneath it (and can't climb out at the ends) or off its sides; a bridge from +3 to +1 is a ramp; a ladder
// climbs a +3 cliff; bridges turned 30° and 45° work the same. The DM's reach check agrees. Placing one from the Objects tray puts it on whole squares, and the
// selection bar turns it 15° at a time and makes it longer; R turns the next one placed. Arrow-key steps get up a
// ladder from its foot and follow a bridge at any angle. Run after `python3 app/build_dustmap.py`.
const {chromium}=require('playwright');const path=require('path');const {pathToFileURL}=require('url');
const PAGE=pathToFileURL(path.resolve(__dirname,'..','dustmap.html')).href;
const OUT=path.join(__dirname,'output');require('fs').mkdirSync(OUT,{recursive:true});
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:960}});
const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message));const fail=m=>{errs.push(m);console.log('FAIL',m)};
const cliff=(x0,y0,x1,y1,h,sid)=>({kind:'poly',layer:'height',h,s:1,pts:[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],sid});
const load=async(ops,objects)=>{await p.goto(PAGE);await p.evaluate(m=>{localStorage.clear();localStorage.setItem('dustmap-v2',JSON.stringify(m))},
  {v:3,cols:40,rows:20,seed:9,rag:0,base:0,ops,objects,tokens:[],skip:[]});await p.reload();await p.waitForTimeout(1200)};
const line=(a,z)=>p.evaluate(([a,z])=>{const r=window.__walk.line(a,z);return r.why||'ok'},[a,z]);
const reach=(a,z)=>p.evaluate(([a,z])=>window.__walk.reach(a,z),[a,z]);
const expect=async(what,got,want)=>{if(got!==want)fail(`${what}: got ${got}, want ${want}`)};
const gorge=h=>[cliff(0,0,240,320,3,1),cliff(336,0,640,320,h,2)];
const BR={k:'bridge',x:288,y:152,v:0,n:8,b:1,a:0};   // x 224-352, y 144-160: both ends sit on the cliffs

// 1. without a bridge the gorge stops a player
await load(gorge(3),[]);
await expect('no bridge: across the gorge',await line([200,152],[380,152]),'down');
await expect('no bridge: reach',await reach([200,152],[380,152]),false);
// 2. a level bridge: across on top, under it from the gorge floor, never off the side
await load(gorge(3),[BR]);
await expect('bridge: across',await line([200,152],[380,152]),'ok');
await expect('bridge: back',await line([380,152],[200,152]),'ok');
await expect('bridge: reach',await reach([200,152],[380,152]),true);
await expect('bridge: onto the deck',await line([200,152],[288,152]),'ok');
await expect('bridge: off the north side',await line([288,152],[288,120]),'down');
await expect('gorge: walk under the bridge',await line([288,100],[288,200]),'ok');
await expect('gorge: stop under the bridge',await line([288,100],[288,152]),'ok');
await expect('gorge: from under the bridge to the west cliff',await line([288,152],[200,152]),'up');
await expect('gorge: reach the cliff top',await reach([288,100],[200,100]),false);
await expect('gorge: reach under',await reach([288,100],[288,200]),true);
await p.screenshot({path:path.join(OUT,'bridge_gorge.png')});
// 3. a bridge from +3 down to +1 is a ramp both ways
await load(gorge(1),[BR]);
await expect('ramp: down',await line([200,152],[380,152]),'ok');
await expect('ramp: up',await line([380,152],[200,152]),'ok');
await expect('ramp: reach',await reach([380,152],[200,152]),true);
// 3b. turned 30° and 45° (15° steps), a longer bridge still spans the gorge, end to end along its line
for(const[a,n]of[[30,8],[45,10]]){await load(gorge(3),[{k:'bridge',x:288,y:152,v:0,n,b:1,a}]);
  const r=a*Math.PI/180,e=n*8+10,A=[288-Math.cos(r)*e,152-Math.sin(r)*e],Z=[288+Math.cos(r)*e,152+Math.sin(r)*e];
  await expect(a+'°: across',await line(A,Z),'ok');await expect(a+'°: back',await line(Z,A),'ok');await expect(a+'°: reach',await reach(A,Z),true);
  await expect(a+'°: gorge floor passes under',await line([288,90],[288,220]),'ok');
  await expect(a+'°: off the side',await line([288,152],[288+Math.sin(r)*24,152-Math.cos(r)*24]),'down');
  if(a===45)await p.screenshot({path:path.join(OUT,'bridge_45.png')})}
// 4. a ladder up a +3 cliff (top past the edge, foot past the face)
await load([cliff(0,0,640,160,3,1)],[]);
await expect('no ladder: climb',await line([88,200],[88,120]),'up');
await load([cliff(0,0,640,160,3,1)],[{k:'ladder',x:88,y:160,v:0,n:2,a:90}]);
await expect('ladder: climb',await line([88,200],[88,120]),'ok');
await expect('ladder: down',await line([88,120],[88,200]),'ok');
await expect('ladder: reach',await reach([88,200],[88,120]),true);
await expect('beside the ladder',await line([120,200],[120,120]),'up');
// 6. arrow keys, as a player walks: steps of 16 px, each the one of 8 directions that gets closest to where they're going.
// A 3-square ladder up a +3 cliff from its foot (not just one whose deck rises fast enough to beat the cliff face), from
// either side of its middle; and turned bridges from a +3 cliff down to the ground and back, whatever the angle.
const keys=(a,g)=>p.evaluate(([a,g])=>{let c=a.slice();for(let i=0;i<40;i++){if(Math.hypot(c[0]-g[0],c[1]-g[1])<12)return'ok';
  let best=null,bd=Math.hypot(c[0]-g[0],c[1]-g[1]);for(const dx of[-1,0,1])for(const dy of[-1,0,1]){if(!dx&&!dy)continue;const n=window.__walk.along(c,[c[0]+dx*16,c[1]+dy*16]),d=Math.hypot(n[0]-g[0],n[1]-g[1]);
    if(d<bd-.01&&!window.__walk.line(c,n).why){bd=d;best=n}}if(!best)return'stuck at '+c;c=best}return'too far'},[a,g]);
const ridge=[{kind:'poly',layer:'height',h:3,s:1,pts:[[0,0],[640,0],[640,150],[400,160],[200,145],[0,155]],sid:1}];
await load(ridge,[{k:'ladder',x:120,y:160,v:0,n:3,a:90}]);
for(const x of[112,120,128]){await expect('keys: up the ladder from x '+x,await keys([x,232],[x,104]),'ok');await expect('keys: down the ladder to x '+x,await keys([x,104],[x,232]),'ok')}
for(const a of[15,30,45,60,75,90,105,120,135,150,165]){await load(ridge,[{k:'bridge',x:304,y:160,v:0,n:7,b:1,a}]);
  const r=a*Math.PI/180,e=72,A=[Math.round((304-Math.cos(r)*e)/8)*8,Math.round((160-Math.sin(r)*e)/8)*8],Z=[Math.round((304+Math.cos(r)*e)/8)*8,Math.round((160+Math.sin(r)*e)/8)*8];
  await expect(`keys: ${a}° bridge, down`,await keys(A,Z),'ok');await expect(`keys: ${a}° bridge, up`,await keys(Z,A),'ok');
  await expect(`keys: ${a}° bridge, reach`,await reach(Z,A),true)}
// 5. the tray places one on whole squares; Turn and Longer
await load(gorge(3),[]);
const S=()=>p.evaluate(()=>window.__dustmap());
const scr=async(x,y)=>{const d=await S(),box=await (await p.$('#map')).boundingBox();return[box.x+(x-d.cam.x)*d.Z,box.y+(y-d.cam.y)*d.Z]};
await p.keyboard.press('o');await p.click('#oc-interact');await p.click('#o-bridge');await p.mouse.click(...await scr(291,149));await p.waitForTimeout(200);
let o=(await S()).st.objects.find(q=>q.k==='bridge');
if(!o||o.x!==288||o.y!==152||o.n!==4||o.a!==0)fail('placed bridge should be 4 squares, east-west, on whole squares: '+JSON.stringify(o));
await p.keyboard.press('v');await p.mouse.click(...await scr(288,152));await p.waitForTimeout(200);
for(let k=0;k<4;k++){await p.click('#selbar button[aria-label="Longer"]');await p.waitForTimeout(80)}
o=(await S()).st.objects.find(q=>q.k==='bridge');if(o.n!==8||o.x!==320)fail('four times longer, west end kept: '+JSON.stringify(o));
await p.waitForTimeout(200);await p.screenshot({path:path.join(OUT,'bridge_selected.png')});
for(let k=0;k<3;k++){await p.click('#selbar button[aria-label="Turn right"]');await p.waitForTimeout(80)}
o=(await S()).st.objects.find(q=>q.k==='bridge');if(o.a!==45)fail('three turns right should make 45°: '+JSON.stringify(o));
await p.waitForTimeout(200);await p.screenshot({path:path.join(OUT,'bridge_turned.png')});
await p.click('#selbar button[aria-label="Turn left"]');await p.waitForTimeout(80);
o=(await S()).st.objects.find(q=>q.k==='bridge');if(o.a!==30)fail('turn left should make 30°: '+JSON.stringify(o));
await p.keyboard.press('Control+z');await p.waitForTimeout(100);
o=(await S()).st.objects.find(q=>q.k==='bridge');if(o.a!==45)fail('undo should turn it back to 45°: '+JSON.stringify(o));
// R in the Objects tool turns the next one placed
await p.keyboard.press('o');await p.click('#o-ladder');await p.mouse.move(...await scr(100,100));await p.keyboard.press('r');await p.keyboard.press('r');
await p.mouse.click(...await scr(100,100));await p.waitForTimeout(200);
o=(await S()).st.objects.find(q=>q.k==='ladder');if(!o||o.a!==120)fail('a ladder placed after two R presses should be at 120°: '+JSON.stringify(o));
await b.close();
console.log(errs.length?'FAIL: '+JSON.stringify(errs):'PASS: bridges and ladders');if(errs.length)process.exit(1)})().catch(e=>{console.error(e);process.exit(1)});
