// Outlaw Gorge, a built-in map: it opens from the ⋯ menu and the library at 60 × 40. The party and the caravan start in
// the south-east, the gorge road is blocked by rubble (an invisible wall) with hidden dynamite in it, the rims are high
// ground reached by ladders and joined by a bridge. Two ways blow the rubble:
//  1. Death trigger: killing Cole (the boss, watched by the "Cole falls" trigger) lights the fuse; the blast clears the
//     rubble and the wall, and the road through the gorge opens. The kill and the trigger are one undo step.
//  2. The hidden plunger: a party token walking onto it asks the DM first; Fire lights the same fuse.
// It also checks the editor: "Goes off when → A character I pick dies" and picking a token to watch.
// Run after `python3 app/build_dustmap.py`.
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const {pathToFileURL}=require('url');
const PAGE=pathToFileURL(path.resolve(__dirname,'..','dustmap.html')).href;const OUT=path.join(__dirname,'output');fs.mkdirSync(OUT,{recursive:true});
const fail=m=>{throw new Error(m)};
const G=16,ctr=(c,r)=>[c*G+G/2,r*G+G/2];
(async()=>{const b=await chromium.launch();let code=0;
try{const p=await b.newPage({viewport:{width:1600,height:1060}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(PAGE);await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(1500);
await p.click('#more');await p.uncheck('#anim');await p.click('#more');await p.click('#libbtn');await p.click('#libgorge');await p.waitForTimeout(2500);
const S=()=>p.evaluate(()=>window.__dustmap());
const scr=async(x,y)=>{const d=await S(),box=await (await p.$('#map')).boundingBox();return[box.x+(x-d.cam.x)*d.Z,box.y+(y-d.cam.y)*d.Z]};
const lib=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dustmap-library')));
const reach=(a,b)=>p.evaluate(([a,b])=>window.__walk.reach(a,b),[a,b]);
const level=a=>p.evaluate(a=>window.__walk.level(a[0],a[1]),a);
let st=(await S()).st,l=await lib();
if(st.cols!==60||st.rows!==40)fail('the gorge should be 60x40, got '+st.cols+'x'+st.rows);
if(l.maps.find(m=>m.id===l.cur).name!=='Outlaw Gorge')fail('it should open as Outlaw Gorge');
for(const k of['zone','iwall','bridge','ladder','dynamite','rubble','boulder','wagon','campfire','sign','haybale'])if(!st.objects.some(o=>o.k===k))fail('missing '+k);
const byId=id=>st.objects.find(o=>o.id===id);
st.objects.filter(o=>o.k==='zone').forEach(z=>(z.tg||[]).forEach(id=>{if(!byId(id))fail(`zone ${z.nm} links a missing ${id}`)}));
const tnt=byId('gorge-tnt');if(!tnt||!tnt.hd||tnt.bd!==0)fail('the dynamite should be hidden and leave no crater');
const cole=st.objects.find(o=>o.nm==='Cole falls'),boss=st.tokens.find(t=>t.id==='gorge-boss');
if(!cole||cole.on!=='die'||!cole.dk.includes('gorge-boss')||!boss)fail('the Cole falls trigger should watch the boss');
if(st.tokens.filter(t=>t.hd).length!==2)fail('two ambushers should start hidden');
// the ground: the party can reach the gorge mouth and both rims (by the ladders), cross the bridge, but not get past the rubble
const start=ctr(51,31),far=ctr(15,20);
if(await level(ctr(30,13))!==3||await level(ctr(33,20))!==0)fail('the rims should be +3 and the gorge floor 0');
if(await reach(start,far))fail('the rubble should block the gorge road');
if(!await reach(start,ctr(34,20)))fail('the party should reach the gorge mouth');
if(!await reach(start,ctr(30,27))||!await reach(start,ctr(30,12)))fail('the ladders should reach both rims');
if(!await reach(ctr(32,13),ctr(32,27)))fail('the bridge should join the rims');
await p.keyboard.press('0');await p.waitForTimeout(300);await p.screenshot({path:path.join(OUT,'gorge_dm.png')});
// the editor shows the death trigger and what it watches
await p.keyboard.press('v');
await p.mouse.dblclick(...await scr(cole.x,cole.y));await p.waitForTimeout(200);
if(await p.locator('#zoneedit').isHidden())fail('double-clicking Cole falls should open its editor');
if(await p.inputValue('#zon')!=='die')fail('Goes off when should read "A character dies"');
if(!/Watching: Desperado/.test(await p.textContent('#zwatched')))fail('the editor should name the watched desperado: '+await p.textContent('#zwatched'));
await p.screenshot({path:path.join(OUT,'gorge_death_trigger_editor.png')});
await p.click('#zdone');await p.waitForTimeout(100);
// 1. kill Cole: the fuse lights at once, then the blast clears the rubble and the wall
await p.mouse.click(...await scr(boss.x,boss.y-12));await p.waitForTimeout(200);
const h0=(await S()).hist;
if((await S()).sel?.type!=='token')fail('clicking Cole should select him');
await p.keyboard.press('k');await p.waitForTimeout(120);
let d=await S();if(d.st.tokens.some(t=>t.id==='gorge-boss'))fail('Cole should be dead');
if(d.fuses!==1)fail('killing Cole should light the hidden fuse, fuses='+d.fuses);
if(!d.st.objects.find(o=>o.nm==='Cole falls').done)fail('the death trigger should be spent');
if(d.hist!==h0+1)fail('the kill and its trigger should be one undo step, got '+(d.hist-h0));
await p.waitForTimeout(1700);
d=await S();await p.screenshot({path:path.join(OUT,'gorge_blast.png')});
if(d.st.objects.some(o=>o.k==='dynamite'))fail('the dynamite should have gone off');
if(d.st.objects.some(o=>o.k==='iwall'))fail('the blast should clear the invisible wall');
const left=d.st.objects.filter(o=>(o.k==='rubble'||o.k==='boulder')&&Math.abs(o.x-29*G)<2*G&&Math.abs(o.y-19*G)<2.5*G);
if(left.length)fail('the rubble in the gorge should be gone, '+left.length+' left');
await p.waitForTimeout(1500);
if(!await reach(start,far))fail('after the blast the road through the gorge should be open');
await p.screenshot({path:path.join(OUT,'gorge_cleared.png')});
// 2. a fresh copy: walk a party token onto the hidden plunger, the DM is asked, Fire lights the fuse
await p.evaluate(()=>document.getElementById('libgorge').click());await p.waitForTimeout(2500);
l=await lib();if(l.maps.filter(m=>m.name.startsWith('Outlaw Gorge')).length!==2)fail('the library button should add another copy');
st=(await S()).st;const pl=st.objects.find(o=>o.nm==='Hidden plunger'),me=st.tokens.find(t=>t.s===0);
await p.mouse.click(...await scr(me.x,me.y-10));await p.waitForTimeout(150);await p.mouse.move(...await scr(me.x,me.y-10));await p.mouse.down();await p.waitForTimeout(50);
const to=[pl.x,pl.y-6];   // the grab point sits 10 px above the feet
for(let k=1;k<=12;k++){const q=await scr(me.x+(to[0]-me.x)*k/12,me.y-10+(to[1]-me.y+10)*k/12);await p.mouse.move(...q,{steps:2})}
await p.mouse.up();await p.waitForTimeout(250);
if(await p.locator('#zoneask').isHidden())fail('stepping on the hidden plunger should ask the DM first');
if(!/Hidden plunger/.test(await p.textContent('#zatext')))fail('the ask card should name the plunger: '+await p.textContent('#zatext'));
await p.screenshot({path:path.join(OUT,'gorge_plunger_ask.png')});
await p.click('#zafire');await p.waitForTimeout(120);
if((await S()).fuses!==1)fail('Fire should light the fuse');
await p.waitForTimeout(3200);
if(!await reach(start,far))fail('the plunger blast should open the gorge too');
// the editor: switch a trigger to "a character dies" and pick a bandit to watch
st=(await S()).st;const amb=st.objects.find(o=>o.nm==='Ambush'),bandit=st.tokens.find(t=>t.s===7);
await p.mouse.dblclick(...await scr(amb.x,amb.y+G*2));await p.waitForTimeout(200);
await p.selectOption('#zon','die');await p.waitForTimeout(100);
if(!await p.locator('#zoneedit').evaluate(e=>e.classList.contains('watching')))fail('choosing "dies" with nobody picked should start picking');
await p.mouse.click(...await scr(bandit.x,bandit.y-12));await p.waitForTimeout(100);
st=(await S()).st;const a2=st.objects.find(o=>o.nm==='Ambush');
if(a2.on!=='die'||!a2.dk||!a2.dk.includes(bandit.id||st.tokens.find(t=>t.s===7).id))fail('clicking a bandit should watch it: '+JSON.stringify(a2));
await p.click('#zwatch');if(!/Watching: Bandit/.test(await p.textContent('#zwatched')))fail('the editor should name the picked bandit');await p.click('#zdone');
if(errs.length)fail('page errors: '+errs.join('; '));
console.log('outlaw gorge: ok');
}catch(e){console.error('FAIL',e.message);code=1}
await b.close();process.exit(code)})();
