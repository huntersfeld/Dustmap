// Burning on lava: a token that steps onto lava bursts into flames, keeps burning for a moment after it steps off and
// then goes out; tokens on sand, Hell creatures in the lava and tokens on a bridge over the lava never catch fire.
// Run after `python3 app/build_dustmap.py`. Writes app/tests/output/lava_burn*.png.
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const {pathToFileURL}=require('url');
const PAGE=pathToFileURL(path.resolve(__dirname,'..','dustmap.html')).href;const OUT=path.join(__dirname,'output');fs.mkdirSync(OUT,{recursive:true});
const MAN=JSON.parse(fs.readFileSync(path.resolve(__dirname,'..','token_manifest.json'),'utf8'));
const HELL=MAN.findIndex(id=>id.startsWith('hell_'));
(async()=>{const b=await chromium.launch();let code=0;
try{const p=await b.newPage({viewport:{width:1300,height:900},deviceScaleFactor:3});
const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message));const fail=m=>{throw new Error(m)};
const lava={kind:'poly',layer:'ground',t:12,pts:[[160,96],[400,96],[400,304],[160,304]],sid:1};
const tokens=[{id:'a',s:0,x:240,y:200,o:0},{id:'b',s:1,x:80,y:200,o:2},{id:'h',s:HELL,x:320,y:240,o:4},{id:'c',s:2,x:296,y:144,o:5}];
const objects=[{k:'bridge',x:296,y:144,v:0,n:6,b:1,a:0}];
await p.goto(PAGE);await p.evaluate(m=>{localStorage.clear();localStorage.setItem('dustmap-v2',JSON.stringify(m))},{v:3,cols:36,rows:24,seed:4,rag:2,base:0,ops:[lava],objects,tokens,skip:[]});
await p.reload();await p.waitForTimeout(1500);
const burning=()=>p.evaluate(()=>Object.fromEntries(window.__burning().map(q=>[window.__dustmap().st.tokens[q.i].id,+q.k.toFixed(2)])));
let B=await burning();console.log('on the map:',JSON.stringify(B));
if(!(B.a>0))fail('the token on lava should be burning');
if('b' in B)fail('the token on sand should not burn');
if('h' in B)fail('a Hell creature in lava should not burn');
if('c' in B)fail('a token on the bridge over lava should not burn');
// close-ups: a few frames of the burning token
const shot=async(name,id)=>{const r=await p.evaluate(id=>{const d=window.__dustmap(),t=d.st.tokens.find(t=>t.id===id),c=document.querySelector('canvas').getBoundingClientRect();
  return{x:c.left+(t.x-d.cam.x)*d.Z,y:c.top+(t.y-d.cam.y)*d.Z,Z:d.Z}},id);const w=60*r.Z,h=70*r.Z;
  await p.screenshot({path:path.join(OUT,name),clip:{x:r.x-w/2,y:r.y-h*.8,width:w,height:h}})};
await p.screenshot({path:path.join(OUT,'lava_burn_map.png')});
for(let i=0;i<3;i++){await shot(`lava_burn_on_${i}.png`,'a');await p.waitForTimeout(170)}
// step off: still burning a moment later (and dying down), out within two seconds
await p.evaluate(()=>{const t=window.__dustmap().st.tokens.find(t=>t.id==='a');t.x=120});
await p.waitForTimeout(500);B=await burning();console.log('0.5 s after stepping off:',JSON.stringify(B));
if(!(B.a>0&&B.a<1))fail('it should still be burning, less strongly, half a second after stepping off');
await shot('lava_burn_off_0.5s.png','a');
await p.waitForTimeout(500);await shot('lava_burn_off_1s.png','a');
await p.waitForTimeout(900);B=await burning();console.log('1.9 s after stepping off:',JSON.stringify(B));
if('a' in B)fail('the fire should be out about 1.6 s after stepping off');
// back on: catches fire again
await p.evaluate(()=>{const t=window.__dustmap().st.tokens.find(t=>t.id==='a');t.x=200});await p.waitForTimeout(120);
B=await burning();if(!(B.a>0))fail('stepping back onto lava should set it alight again');
await shot('lava_burn_flare.png','a');
if(errs.length)fail(errs.join('\n'));
console.log('PASS lava burn');
}catch(e){console.error('FAIL',e.message);code=1}
await b.close();process.exit(code)})();
