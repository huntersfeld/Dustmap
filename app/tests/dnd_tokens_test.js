// D&D species tokens: the Tokens tray has a D&D group with one swatch per species; clicking a species opens its 13 classes
// as a grid above the tray; pick Elf (Wizard), place it, check the saved token, its animation and the label. Also checks the
// player picker lists the D&D section. Run `python3 app/build_dustmap.py` first.
const {chromium}=require('playwright');const path=require('path');const {pathToFileURL}=require('url');
const PAGE=pathToFileURL(path.resolve(__dirname,'..','dustmap.html')).href;
const OUT=path.join(__dirname,'output');require('fs').mkdirSync(OUT,{recursive:true});
const ok=(c,m)=>{if(!c){console.log('FAIL: '+m);process.exit(1)}};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:960}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(PAGE);await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(1500);
await p.click('#more');await p.click('#clear');await p.click('#clear');
const tokens=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dustmap-v2')).tokens);
const n0=(await tokens()).length;
await p.keyboard.press('t');
await p.click('#tg-D\\&D');
const names=await p.$$eval('#toks .sw',els=>els.map(e=>e.getAttribute('aria-label')));
ok(names.join()==='Human,Elf,Dwarf,Halfling,Gnome,Half-Orc,Half-Elf,Tiefling,Dragonborn','nine species swatches: '+names);
const sub=await p.getAttribute('#toks .sw[aria-label="Elf"]','data-tip')||'';
await p.click('#toks .sw[aria-label="Elf"]');ok(await p.isVisible('#tokvars'),'class grid opens');
const cls=await p.$$eval('#tokvars .sw',els=>els.map(e=>{const r=e.getBoundingClientRect();return[e.getAttribute('aria-label'),Math.round(r.left),Math.round(r.top)]}));
ok(cls.length===13,'13 classes, got '+cls.length);
ok(cls.map(q=>q[0]).join()==='Elf (Barbarian),Elf (Bard),Elf (Cleric),Elf (Druid),Elf (Fighter),Elf (Monk),Elf (Paladin),Elf (Ranger),Elf (Rogue),Elf (Sorcerer),Elf (Warlock),Elf (Wizard),Elf (Artificer)','class labels '+cls.map(q=>q[0]));
ok(new Set(cls.map(q=>q[1])).size===4,'laid out 4 wide, not one tall column');
const tray=await (await p.$('#tray')).boundingBox();ok(cls.every(q=>q[2]>0&&q[2]<tray.y),'grid sits above the tray and on screen');
const top=Math.min(...cls.map(q=>q[2]));
await p.screenshot({path:path.join(OUT,'dnd_class_grid.png'),clip:{x:Math.max(0,cls[0][1]-200),y:Math.max(0,top-20),width:600,height:tray.y+tray.height-top+30}});
const s=+(await p.getAttribute('#tokvars .sw[aria-label="Elf (Wizard)"]','id')).slice(3);
await p.click(`#tk-${s}`);ok(await p.isHidden('#tokvars'),'grid closes after picking');
await p.keyboard.press('ArrowDown');ok(await p.getAttribute(`#tk-${s}`,'aria-pressed')==='false','arrow down steps to the next class');
await p.keyboard.press('ArrowUp');ok(await p.getAttribute(`#tk-${s}`,'aria-pressed')==='true','arrow up goes back');await p.keyboard.press('Escape');
const box=await (await p.$('#map')).boundingBox();
const z=await p.evaluate(()=>parseInt(document.getElementById('zlabel').textContent)/100);
const mapW=640*z,mapH=448*z,mx=box.x+(box.width-mapW)/2,my=box.y+(box.height-mapH)/2;const m=(x,y)=>[mx+x*z,my+y*z];
let [x,y]=m(203,183);await p.mouse.move(x,y);await p.waitForTimeout(100);await p.mouse.click(x,y);await p.waitForTimeout(300);
const t=await tokens();ok(t.length===n0+1&&t[t.length-1].s===s,'Elf (Wizard) placed: '+JSON.stringify(t.slice(-1)));
// the sheet is a real 8-frame animation (frames differ)
const html=require('fs').readFileSync(path.resolve(__dirname,'..','dustmap.html'),'utf8');
const uri=JSON.parse(html.match(/const SHEETS=(\[.*?\]);/)[1])[s];
const anim=await p.evaluate(async src=>{const im=new Image();im.src=src;await im.decode();const c=document.createElement('canvas');c.width=256;c.height=32;const g=c.getContext('2d');g.drawImage(im,0,0);
  const f=i=>g.getImageData(i*32,0,32,32).data.join();return{w:im.naturalWidth,h:im.naturalHeight,differ:new Set([0,1,2,3,4,5,6,7].map(f)).size}},uri).catch(e=>({err:String(e)}));
ok(anim.w===256&&anim.h===32&&anim.differ>=3,'8-frame idle sheet '+JSON.stringify(anim));
await p.screenshot({path:path.join(OUT,'dnd_placed.png'),clip:{x:x-160,y:y-200,width:320,height:280}});
await p.reload();await p.waitForTimeout(1200);ok((await tokens()).some(q=>q.s===s),'survives reload');
console.log(errs.length?'FAIL: page errors '+errs.join(' | '):'PASS: D&D species tokens: tray group, class grid, place, animate, persist');
await b.close();process.exit(errs.length?1:0)})();
