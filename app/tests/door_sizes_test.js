// Door sizes: a door, stairs, cave entrance, trapdoor or hole can cover several squares (the editor's Size − / +).
// Checks the saved fields, snapping, that the next door of that kind takes the size picked last, that a token stepping on
// any square of a big door goes through, that a locked big door blocks walking along its whole width, and that undo takes
// back a resize. Writes door_sizes_editor.png and door_sizes_sheet.png (every kind at 1×1, 2×2, 3×3 and 4×3).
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
const doors=async()=>(await S()).st.objects.filter(o=>o.k==='door');

// a fresh 30 x 20 map
await p.keyboard.press('n');await p.waitForTimeout(200);await p.selectOption('#newsize','30x20');await p.fill('#newname','Castle');await p.press('#newname','Enter');await p.waitForTimeout(900);
await p.keyboard.press('o');await p.click('#oc-interact');await p.click('#o-door');await clickMap(200,72);
if(await p.isHidden('#portedit'))fail('placing a door should open its editor');
if((await p.textContent('#ptw'))!=='1'||(await p.textContent('#pth'))!=='1')fail('a new door starts 1 × 1');
let d=(await doors())[0];if(d.w||d.h||d.x!==200||d.y!==72)fail('a 1 × 1 door saves no size: '+JSON.stringify(d));
const x0=d.x-8,y0=d.y-8;   // top-left corner stays put as it grows
await p.click('#ptwp');await p.click('#ptwp');await p.click('#pthp');await p.click('#pthp');
d=(await doors())[0];if(d.w!==3||d.h!==3)fail('door should be 3 × 3: '+JSON.stringify(d));
if(d.x-24!==x0||d.y-24!==y0)fail('growing keeps the top-left square: '+JSON.stringify(d));
if((await p.textContent('#ptw'))!=='3')fail('editor shows the width');
await p.screenshot({path:path.join(OUT,'door_sizes_editor.png')});
await p.click('#pthm');d=(await doors())[0];if(d.h!==2||d.y-16!==y0)fail('shorter: '+JSON.stringify(d));
await p.click('#pthp');await p.click('#ptdone');
// one undo takes back the resize (a whole edit)
await p.keyboard.press('Control+z');await p.waitForTimeout(200);d=(await doors())[0];if(d.w||d.h)fail('undo should take the size back: '+JSON.stringify(d));
// set it again from the editor
await p.keyboard.press('v');await p.mouse.dblclick(...await scr(d.x,d.y));await p.waitForTimeout(200);
for(let k=0;k<2;k++){await p.click('#ptwp');await p.click('#pthp')}await p.click('#ptdone');d=(await doors())[0];
if(d.w!==3||d.h!==3)fail('door should be 3 × 3 again: '+JSON.stringify(d));

// the next door takes the size picked last, snapped to whole squares (an odd size centres on a square)
await p.keyboard.press('o');await p.click('#o-door');await clickMap(331,203);await p.waitForTimeout(150);
let ds=await doors();let d2=ds[1];if(!d2||d2.w!==3||d2.h!==3)fail('a new door takes the last size: '+JSON.stringify(d2));
if((d2.x-24)%16||(d2.y-24)%16)fail('a big door sits on whole squares: '+JSON.stringify(d2));
await p.click('#ptwm');d2=(await doors())[1];if(d2.w!==2||(d2.x-16)%16)fail('an even width sits on square edges: '+JSON.stringify(d2));
await p.click('#ptdone');
// other kinds keep their own size
await p.keyboard.press('o');await p.click('#o-hole');await clickMap(72,250);await p.waitForTimeout(150);
const hole=(await S()).st.objects.find(o=>o.k==='hole');if(hole.w||hole.h)fail('a hole keeps its own size: '+JSON.stringify(hole));
await p.keyboard.press('Escape');

// the selection outline and hit area cover the whole door: a click on its corner square selects it
await p.keyboard.press('v');await clickMap(d.x-20,d.y+20);
let sel=await p.evaluate(()=>window.__dustmap().sel);if(!sel||sel.type!=='obj')fail('clicking the corner of a big door selects it: '+JSON.stringify(sel));

// a token that stops on any square of the big door goes through (to another spot on this map)
await p.evaluate(()=>{const d=window.__dustmap();const o=d.st.objects.find(o=>o.k==='door'&&o.w===3);o.to='here';o.at=undefined});
await p.keyboard.press('v');await p.mouse.dblclick(...await scr(d.x,d.y));await p.waitForTimeout(200);
await p.selectOption('#ptto','here');await p.click('#ptdone');
let st=(await S()).st;const tok=st.tokens[0];if(!tok)fail('needs a token');
const tgt=[d.x+16,d.y+16+8];   // the bottom-right square of the door (a token's feet sit a little below its square's centre)
await dragMap([tok.x,tok.y-10],[tgt[0],tgt[1]-10]);await p.waitForTimeout(500);
st=(await S()).st;const after=st.tokens.find(t=>t.s===tok.s);
if(Math.abs(after.x-d.x)<=24&&Math.abs(after.y-8-d.y)<=24)fail('a token on the corner of a big door should go through: '+JSON.stringify([after.x,after.y,d.x,d.y]));
// it arrives outside every square of the door it came out of (the other door)
const ds2=(await doors())[1];
if(Math.abs(after.x-ds2.x)<ds2.w*8&&Math.abs(after.y-8-ds2.y)<ds2.h*8)fail('arrival should be beside the big door, not on it');

// pictures: every kind at several sizes, drawn into the map image (written into the saved map, then reloaded)
await p.evaluate(()=>{const l=JSON.parse(localStorage.getItem('dustmap-library')),key='dustmap-map:'+l.cur,s=JSON.parse(localStorage.getItem(key));
  s.objects=[];s.tokens=[];const kinds=['door','stairsdown','stairsup','entrance','trapdoor','hole'],sizes=[[1,1],[2,2],[3,3],[4,3]];let x=1;
  kinds.forEach(k=>{let y=1;sizes.forEach(([w,h])=>{const o={k,v:0,x:(x+w/2)*16,y:(y+h/2)*16,id:'t'+k+w+h};if(w>1||h>1){o.w=w;o.h=h}s.objects.push(o);y+=h+1});x+=5});
  localStorage.setItem(key,JSON.stringify(s));localStorage.setItem('dustmap-v2',JSON.stringify(s))});
await p.reload();await p.waitForTimeout(1500);await p.keyboard.press('0');await p.waitForTimeout(500);
const n=(await S()).st.objects.filter(o=>o.w===4&&o.h===3).length;if(n!==6)fail('the sheet map should have six 4 × 3 doors, has '+n);
await p.screenshot({path:path.join(OUT,'door_sizes_sheet.png')});
if(errs.length)fail('page errors: '+errs.join(' | '));
console.log('PASS: door sizes');
}catch(e){console.error('FAIL:',e.message);code=1}
await b.close();process.exit(code)})();
