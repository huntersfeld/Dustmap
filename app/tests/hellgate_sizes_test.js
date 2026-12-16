// Hellgate sizes: the Hellgate takes the same Size − / + as doors. It starts at its own 2 × 1 (the arch is two squares wide),
// saves no size at 2 × 1, grows from its top-left square, draws at the new size (not the small arch), and a token stepping
// on any square of a big one goes through. Writes hellgate_sizes_editor.png and hellgate_sizes_sheet.png.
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
const scr=async(x,y)=>{const d=await S(),box=await (await p.$('#map')).boundingBox();return[box.x+(x-d.cam.x)*d.Z,box.y+(y-d.cam.y)*d.Z]};
const clickMap=async(x,y)=>{const q=await scr(x,y);await p.mouse.click(...q);await p.waitForTimeout(150)};
const dragMap=async(from,to)=>{const a=await scr(...from),c=await scr(...to);await p.mouse.move(...a);await p.mouse.down();
  for(let k=1;k<=8;k++){await p.mouse.move(a[0]+(c[0]-a[0])*k/8,a[1]+(c[1]-a[1])*k/8);await p.waitForTimeout(20)}await p.mouse.up();await p.waitForTimeout(600)};
const gates=async()=>(await S()).st.objects.filter(o=>o.k==='hellgate');
// how many bright fire pixels the map image has in a box (the burning middle of the arch)
const fireIn=(x0,y0,x1,y1)=>p.evaluate(([x0,y0,x1,y1])=>{const t=window.__terrain(),d=t.cv.getContext('2d').getImageData(x0,y0,x1-x0,y1-y0).data;let n=0;
  for(let i=0;i<d.length;i+=4)if(d[i]>240&&d[i+1]>140&&d[i+2]<140)n++;return n},[x0,y0,x1,y1]);

await p.keyboard.press('n');await p.waitForTimeout(200);await p.selectOption('#newsize','30x20');await p.fill('#newname','Abyss');await p.press('#newname','Enter');await p.waitForTimeout(900);
await p.keyboard.press('o');await p.click('#oc-interact');await p.click('#o-hellgate');await clickMap(200,72);
if(await p.isHidden('#portedit'))fail('placing a hellgate should open its editor');
if((await p.textContent('#ptw'))!=='2'||(await p.textContent('#pth'))!=='1')fail('a new hellgate shows its own size, 2 × 1: '+(await p.textContent('#ptw'))+' × '+(await p.textContent('#pth')));
if(await p.isDisabled('#ptwm'))fail('a hellgate can be made narrower');
let g=(await gates())[0];if(g.w||g.h)fail('a 2 × 1 hellgate saves no size: '+JSON.stringify(g));
const before=await fireIn(g.x-48,g.y-48,g.x+48,g.y+48);
// grow it to 4 × 3: the top-left corner stays put
const x0=g.x-16,y0=g.y-8.5;
await p.click('#ptwp');await p.click('#ptwp');await p.click('#pthp');await p.click('#pthp');
g=(await gates())[0];if(g.w!==4||g.h!==3)fail('hellgate should be 4 × 3: '+JSON.stringify(g));
if(Math.abs(g.x-32-x0)>8||Math.abs(g.y-24-y0)>8)fail('growing keeps the top-left: '+JSON.stringify(g));
if((g.x-32)%16||(g.y-24)%16)fail('a big hellgate sits on whole squares: '+JSON.stringify(g));
await p.waitForTimeout(400);
const after=await fireIn(g.x-48,g.y-48,g.x+48,g.y+48);
if(after<before*3)fail('the 4 × 3 hellgate should draw a much bigger fire: '+before+' → '+after);
await p.screenshot({path:path.join(OUT,'hellgate_sizes_editor.png')});
// back to 2 × 1: saves no size again
await p.click('#ptwm');await p.click('#ptwm');await p.click('#pthm');await p.click('#pthm');g=(await gates())[0];if(g.w||g.h)fail('back at 2 × 1 saves no size: '+JSON.stringify(g));
// down to 1 × 1 works too
await p.click('#ptwm');g=(await gates())[0];if(g.w!==1||g.h!==1)fail('a 1 × 1 hellgate saves its size: '+JSON.stringify(g));
await p.click('#ptwp');await p.click('#ptwp');await p.click('#ptwp');await p.click('#pthp');await p.click('#pthp');await p.click('#ptdone');
g=(await gates())[0];if(g.w!==4||g.h!==3)fail('4 × 3 again: '+JSON.stringify(g));
// one undo takes the edit back
await p.keyboard.press('Control+z');await p.waitForTimeout(200);let gu=(await gates())[0];if(!gu||gu.w||gu.h)fail('undo should take the size back: '+JSON.stringify(gu));
await p.keyboard.press('v');await p.mouse.dblclick(...await scr(gu.x,gu.y));await p.waitForTimeout(200);
for(let k=0;k<2;k++)await p.click('#ptwp');for(let k=0;k<2;k++)await p.click('#pthp');await p.click('#ptdone');g=(await gates())[0];
if(g.w!==4||g.h!==3)fail('4 × 3 again: '+JSON.stringify(g));
// the next hellgate takes the size picked last; a door keeps its own
await p.keyboard.press('o');await p.click('#o-hellgate');await clickMap(392,232);await p.waitForTimeout(150);
const g2=(await gates())[1];if(!g2||g2.w!==4||g2.h!==3)fail('a new hellgate takes the last size: '+JSON.stringify(g2));await p.click('#ptdone');
await p.keyboard.press('o');await p.click('#o-door');await clickMap(72,250);await p.waitForTimeout(150);
const door=(await S()).st.objects.find(o=>o.k==='door');if(door.w||door.h)fail('a door keeps its own size: '+JSON.stringify(door));
await p.keyboard.press('Escape');
// a token stopping on the corner square of the big gate goes through (to another spot on this map)
await p.keyboard.press('v');await p.mouse.dblclick(...await scr(g.x,g.y));await p.waitForTimeout(200);
await p.selectOption('#ptto','here');await p.click('#ptdone');
let st=(await S()).st;const tok=st.tokens[0];if(!tok)fail('needs a token');
const tgt=[g.x+24,g.y+16+8];
await dragMap([tok.x,tok.y-10],[tgt[0],tgt[1]-10]);await p.waitForTimeout(500);
st=(await S()).st;const moved=st.tokens.find(t=>t.s===tok.s);
if(Math.abs(moved.x-g.x)<=32&&Math.abs(moved.y-8-g.y)<=24)fail('a token on the corner of a big hellgate should go through: '+JSON.stringify([moved.x,moved.y,g.x,g.y]));

// a sheet: hellgates at 1×1, 2×1, 2×2, 3×2, 3×3, 4×3, 6×4
await p.evaluate(()=>{const l=JSON.parse(localStorage.getItem('dustmap-library')),key='dustmap-map:'+l.cur,s=JSON.parse(localStorage.getItem(key));
  s.objects=[];s.tokens=[];s.base=10;const sizes=[[1,1],[2,1],[2,2],[3,2],[3,3],[4,3],[6,4]];let x=1;
  sizes.forEach(([w,h])=>{const o={k:'hellgate',v:0,x:(x+w/2)*16,y:(2+h/2)*16,id:'g'+w+h};if(w!==2||h!==1){o.w=w;o.h=h}s.objects.push(o);x+=w+1});
  localStorage.setItem(key,JSON.stringify(s));localStorage.setItem('dustmap-v2',JSON.stringify(s))});
await p.reload();await p.waitForTimeout(1500);await p.keyboard.press('0');await p.waitForTimeout(500);
if((await S()).st.objects.filter(o=>o.k==='hellgate').length!==7)fail('the sheet should have seven hellgates');
await p.screenshot({path:path.join(OUT,'hellgate_sizes_sheet.png')});
if(errs.length)fail('page errors: '+errs.join(' | '));
console.log('PASS: hellgate sizes');
}catch(e){console.error('FAIL:',e.message);code=1}
await b.close();process.exit(code)})();
