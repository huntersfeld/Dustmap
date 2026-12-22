// Door looks: a door shows players what it does. Closed (leads nowhere yet), open (unlocked and leads somewhere: the leaf
// is folded back and the doorway is dark) or locked (an iron bar across it and a brass padlock). Checks that the three
// draw differently at every size, and that ticking Locked for players in the door editor redraws it barred straight away.
// Writes door_looks_sheet.png (closed, open and locked at 1×1, 2×2, 3×3, 4×3 and 1×2).
// Run after `python3 app/build_dustmap.py`.
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const {pathToFileURL}=require('url');
const PAGE=pathToFileURL(path.resolve(__dirname,'..','dustmap.html')).href;const OUT=path.join(__dirname,'output');fs.mkdirSync(OUT,{recursive:true});
const fail=m=>{throw new Error(m)};
(async()=>{const b=await chromium.launch();let code=0;
try{const ctx=await b.newContext({viewport:{width:1280,height:860}});await ctx.addInitScript('window.__starterExample=true');const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(PAGE);await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(1500);
await p.click('#more');await p.uncheck('#anim');await p.keyboard.press('Escape');
const S=()=>p.evaluate(()=>window.__dustmap());
await p.keyboard.press('n');await p.waitForTimeout(200);await p.selectOption('#newsize','30x20');await p.fill('#newname','Doors');await p.press('#newname','Enter');await p.waitForTimeout(900);

// three columns of doors: closed, open, locked
const sizes=[[1,1],[2,2],[3,3],[4,3],[1,2]];
await p.evaluate(sizes=>{const l=JSON.parse(localStorage.getItem('dustmap-library')),key='dustmap-map:'+l.cur,s=JSON.parse(localStorage.getItem(key));
  s.objects=[];s.tokens=[];[{},{to:'here'},{to:'here',lock:1}].forEach((st,c)=>{let x=1+c*6;let y=1;
    sizes.forEach(([w,h],r)=>{const o={k:'door',v:0,x:(x+w/2)*16,y:(y+h/2)*16,id:'d'+c+'-'+r,...st};if(w>1||h>1){o.w=w;o.h=h}s.objects.push(o);y+=h+1})});
  localStorage.setItem(key,JSON.stringify(s));localStorage.setItem('dustmap-v2',JSON.stringify(s))},sizes);
await p.reload();await p.waitForTimeout(1500);await p.keyboard.press('0');await p.waitForTimeout(500);

// the objects layer, read back square by square
const px=id=>p.evaluate(id=>{const d=window.__dustmap(),o=d.st.objects.find(o=>o.id===id),w=(o.w||1)*16,h=(o.h||1)*16;
  const cv=window.__objLayer();return[...cv.getContext('2d').getImageData(o.x-w/2,o.y-h/2,w,h).data].join(',')},id);
for(let r=0;r<sizes.length;r++){const a=await px('d0-'+r),o=await px('d1-'+r),l=await px('d2-'+r);
  if(!a||!o||!l)fail('could not read the objects layer');
  if(a===o)fail(`open and closed ${sizes[r]} doors look the same`);if(a===l)fail(`locked and closed ${sizes[r]} doors look the same`);if(o===l)fail(`locked and open ${sizes[r]} doors look the same`)}
await p.screenshot({path:path.join(OUT,'door_looks_sheet.png')});

// ticking Locked in the editor bars an open door at once; unticking opens it again
const before=await px('d1-0');let d=(await S()).st.objects.find(o=>o.id==='d1-0');
await p.keyboard.press('v');const box=await (await p.$('#map')).boundingBox(),dm=await S();
await p.mouse.dblclick(box.x+(d.x-dm.cam.x)*dm.Z,box.y+(d.y-dm.cam.y)*dm.Z);await p.waitForTimeout(250);
if(await p.isHidden('#portedit'))fail('double-clicking the door should open its editor');
await p.check('#ptlock');await p.waitForTimeout(250);const locked=await px('d1-0');
if(locked===before)fail('locking the door should redraw it');if(locked!==await px('d2-0'))fail('a door locked in the editor should look like the other locked doors');
await p.uncheck('#ptlock');await p.waitForTimeout(250);if(await px('d1-0')!==before)fail('unlocking should show it open again');
await p.click('#ptdone');
if(errs.length)fail('page errors: '+errs.join(' | '));
console.log('PASS: door looks');
}catch(e){console.error('FAIL:',e.message);code=1}
await b.close();process.exit(code)})();
