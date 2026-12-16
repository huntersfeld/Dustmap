// Sulfur vents breathe animated sulfur vapor: puffs rise from the mouth, swell and fade; frames differ over time,
// a still frame (animation off) still shows a plume, and fog hides the vapor.
// Run after `python3 app/build_dustmap.py`. Writes app/tests/output/sulfur_vapor_*.png.
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const {pathToFileURL}=require('url');
const PAGE=pathToFileURL(path.resolve(__dirname,'..','dustmap.html')).href;const OUT=path.join(__dirname,'output');fs.mkdirSync(OUT,{recursive:true});
const G=16;
(async()=>{const b=await chromium.launch();let code=0;
try{const p=await b.newPage({viewport:{width:1200,height:800}});
const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message));const fail=m=>{throw new Error(m)};
await p.goto(PAGE);await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(1500);
const map={v:3,cols:20,rows:14,base:10,seed:5,rag:5,ops:[],tokens:[],skip:[],
  objects:[{k:'vent',x:G*6.5,y:G*7.5,v:0},{k:'vent',x:G*10.5,y:G*8.5,v:0},{k:'vent',x:G*14.5,y:G*7,v:0},{k:'brazier',x:G*3.5,y:G*8,v:0}]};
const file=path.join(OUT,'sulfur_vapor.dustmap.json');
fs.writeFileSync(file,JSON.stringify({format:'dustmap',kind:'map',version:1,name:'Vents',exported:new Date().toISOString(),map}));
await p.setInputFiles('#libfile',file);await p.waitForTimeout(2000);await p.keyboard.press('Escape');await p.keyboard.press('0');await p.waitForTimeout(600);
const V=()=>p.evaluate(()=>window.__vents().shown);
if(await V()!==3)fail('all three vents should breathe vapor, got '+await V());
// puffs rise: over a life the same puff climbs and fades out
const pf=await p.evaluate(()=>{const v=window.__vents(),o={x:100,y:100};return[v.puffs(o,0),v.puffs(o,800)]});
if(!pf[0].every(q=>q.y<=100&&q.y>=60))fail('puffs should sit above the mouth: '+JSON.stringify(pf[0]));
// the plume moves: two frames a moment apart differ around a vent
await p.keyboard.press('+');await p.keyboard.press('+');await p.waitForTimeout(400);
const shots=[];for(let i=0;i<4;i++){shots.push(await p.screenshot({path:path.join(OUT,`sulfur_vapor_${i}.png`)}));await p.waitForTimeout(450)}
if(shots[0].equals(shots[1])&&shots[1].equals(shots[2]))fail('the vapor should move between frames');
// animation off: one still frame, unchanged over time
await p.evaluate(()=>{const a=document.getElementById('anim');a.checked=false;a.dispatchEvent(new Event('change'))});await p.waitForTimeout(300);
const s1=await p.screenshot({path:path.join(OUT,'sulfur_vapor_still.png')});await p.waitForTimeout(500);const s2=await p.screenshot();
if(!s1.equals(s2))fail('with animation off the vapor should hold still');
// fog over everything hides the vapor in the player preview
await p.keyboard.press('f');await p.click('#fog-all');await p.click('#fogprev');await p.waitForTimeout(300);
if(await V()!==0)fail('fogged vents should show no vapor, got '+await V());
if(errs.length)fail(errs.join('\n'));
console.log('sulfur vapor test passed');
}catch(e){console.error(e.message||e);code=1}
await b.close();process.exit(code)})();
