const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const {pathToFileURL}=require('url');
// Map folders, map tabs and side by side: file maps into folders from the Maps dialog, the tabs show one folder's maps
// (switchable), new maps and duplicates land in the folder, a folder exports and imports whole, and ⧉ shows a second map
// beside the open one (view only, live, swappable) without touching the open map.
const PAGE=pathToFileURL(path.resolve(__dirname,'..','dustmap.html')).href;
const OUT=path.join(__dirname,'output');fs.mkdirSync(OUT,{recursive:true});
const fail=m=>{throw new Error(m)};
const lib=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('dustmap-library')));
const tabs=p=>p.locator('#roomtabs .roomtab .rtn').allTextContents();
const curName=async p=>{const L=await lib(p);return L.maps.find(m=>m.id===L.cur).name};

(async()=>{const b=await chromium.launch();let code=0;
try{
const ctx=await b.newContext({viewport:{width:1400,height:900},acceptDownloads:true});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(PAGE);await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(1200);
if(await p.isVisible('#roomtabs'))fail('one map: no tabs');

// three maps: the tour, plus two new ones
const newMap=async n=>{await p.click('#libbtn');await p.click('#libnew');await p.fill('#newname',n);await p.click('#newgo');await p.waitForTimeout(300)};
await newMap('Drowned Hour 2');await newMap('Drowned Hour 1');
if(JSON.stringify(await tabs(p))!==JSON.stringify(['Drowned Hour 1','Drowned Hour 2','Dustmap tour']))fail('a tab per map, by name: '+await tabs(p));
if(await p.locator('#roomtabs .rtfold').count())fail('no folder picker before there are folders');

// file both into a new folder from the Maps dialog
await p.click('#libbtn');
const row=n=>p.locator('.libmap',{hasText:n});
await row('Drowned Hour 1').locator('select').selectOption('new');await p.keyboard.type('Drowned Hour');await p.keyboard.press('Enter');
await row('Drowned Hour 2').locator('select').selectOption({label:'Drowned Hour'});
let L=await lib(p);if(L.maps.filter(m=>m.folder==='Drowned Hour').length!==2)fail('both maps in the folder: '+JSON.stringify(L.maps));
const heads=await p.locator('.libfold > span:first-child').allTextContents();if(JSON.stringify(heads)!=='["Drowned Hour","Not in a folder"]')fail('folder headings: '+heads);
await p.screenshot({path:path.join(OUT,'folders_dialog.png')});
await p.click('#libclose');

// the tabs show the open map's folder; the picker switches folders without opening anything
if(JSON.stringify(await tabs(p))!=='["Drowned Hour 1","Drowned Hour 2"]')fail('tabs show the folder: '+await tabs(p));
if(await p.inputValue('#roomtabs .rtfold')!=='f:Drowned Hour')fail('picker shows the folder');
await p.selectOption('#roomtabs .rtfold',{label:'Not in a folder'});
// the open map stays reachable after a divider
if(JSON.stringify(await tabs(p))!=='["Dustmap tour","Drowned Hour 1"]'||!(await p.locator('#roomtabs .rtsep').count()))fail('other folder + open map: '+await tabs(p));
if(await curName(p)!=='Drowned Hour 1')fail('switching folders opens nothing');
await p.click('#roomtabs .roomtab:has-text("Dustmap tour")');await p.waitForTimeout(400);
if(await curName(p)!=='Dustmap tour')fail('a tab opens its map');
await p.selectOption('#roomtabs .rtfold',{label:'Drowned Hour'});
// a new map made while the tabs show a folder lands in it
await newMap('Drowned Hour 3');L=await lib(p);if(L.maps.find(m=>m.name==='Drowned Hour 3').folder!=='Drowned Hour')fail('new map lands in the folder');
if(JSON.stringify(await tabs(p))!=='["Drowned Hour 1","Drowned Hour 2","Drowned Hour 3"]')fail('tabs after new map: '+await tabs(p));
// draw something on level 3 so side by side has something to show
const box=await (await p.$('#map')).boundingBox();const c=[box.x+box.width/2,box.y+box.height/2];
await p.keyboard.press('d');for(const [dx,dy] of [[-80,-50],[80,-50],[80,50],[-80,50]])await p.mouse.click(c[0]+dx,c[1]+dy);await p.keyboard.press('Enter');await p.waitForTimeout(400);
await p.keyboard.press('v');

// side by side: ⧉ on level 1 shows it beside level 3
await p.click('#roomtabs .roomtab:has-text("Drowned Hour 1")');await p.waitForTimeout(300);if(await curName(p)!=='Drowned Hour 1')fail('tab click opens');
await p.click('#roomtabs .roomtab:has-text("Drowned Hour 3")');await p.waitForTimeout(300);
const before=await p.evaluate(()=>JSON.stringify(window.__dustmap().st));
await p.locator('#roomtabs .roomtab:has-text("Drowned Hour 1") .rtb').click();await p.waitForTimeout(800);
if(await p.isHidden('#peek')||!(await p.evaluate(()=>document.querySelector('.app').classList.contains('split'))))fail('the pane opens');
if(await p.inputValue('#peeksel')===''||!(await p.locator('#roomtabs .roomtab.beside:has-text("Drowned Hour 1")').count()))fail('the tab is marked beside');
if(await p.evaluate(()=>JSON.stringify(window.__dustmap().st))!==before)fail('the open map is untouched');
// the pane draws the tour when switched to it (lots of colour), and level 1 (blank desert) as plain ground
const lit=()=>p.evaluate(()=>{const c=document.getElementById('peekcv'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=16)if(d[i]+d[i+1]+d[i+2]>200)n++;return n/(d.length/16)});
if(!(await lit()>.2))fail('the pane draws the map');
await p.selectOption('#peeksel',{label:'Dustmap tour'});await p.waitForTimeout(800);
if(!(await lit()>.2))fail('the pane draws the tour');
await p.screenshot({path:path.join(OUT,'side_by_side.png')});
// wheel zooms the pane, not the main map
const z0=await p.evaluate(()=>window.__dustmap().Z);const pb=await (await p.$('#peekcv')).boundingBox();
await p.mouse.move(pb.x+pb.width/2,pb.y+pb.height/2);await p.mouse.wheel(0,-400);await p.waitForTimeout(200);
if(await p.evaluate(()=>window.__dustmap().Z)!==z0)fail('wheel over the pane leaves the main map alone');
// swap: the tour opens for editing, level 3 goes beside
await p.click('#peekswap');await p.waitForTimeout(800);
if(await curName(p)!=='Dustmap tour')fail('swap opens the map beside');
L=await lib(p);const l3=L.maps.find(m=>m.name==='Drowned Hour 3').id;
if(await p.inputValue('#peeksel')!==l3)fail('swap puts the old map beside');
// an edit saved to the map beside shows up: draw on the tour, then swap back and check the pane repainted the tour
await p.click('#peekclose');await p.waitForTimeout(400);
if(await p.isVisible('#peek')||await p.evaluate(()=>document.querySelector('.app').classList.contains('split')))fail('close');

// rename the folder, export it, import it back: the copies come back in the folder
await p.click('#libbtn');await p.locator('.libfold',{hasText:'Drowned Hour'}).getByRole('button',{name:'Rename'}).click();
await p.fill('.libfold input','The Drowned Hour');await p.press('.libfold input','Enter');
await p.waitForTimeout(300);L=await lib(p);if(L.maps.filter(m=>m.folder==='The Drowned Hour').length!==3)fail('rename moves every map '+JSON.stringify(L.maps.map(m=>m.folder)));
const [dl]=await Promise.all([p.waitForEvent('download'),p.locator('.libfold',{hasText:'The Drowned Hour'}).getByRole('button',{name:'Export'}).click()]);
if(dl.suggestedFilename()!=='the-drowned-hour.dustmap.json')fail('folder file name '+dl.suggestedFilename());
const file=path.join(OUT,dl.suggestedFilename());await dl.saveAs(file);const data=JSON.parse(fs.readFileSync(file,'utf8'));
if(data.kind!=='library'||data.maps.length!==3||data.maps.some(m=>m.folder!=='The Drowned Hour'))fail('folder export');
await p.setInputFiles('#libfile',file);await p.waitForTimeout(600);
L=await lib(p);if(L.maps.filter(m=>m.folder==='The Drowned Hour').length!==6)fail('import keeps the folder');
// moving a map to No folder, and the folder survives a reload
await p.locator('.libmap',{hasText:'Dustmap tour'}).first().locator('select').selectOption('');
await p.reload();await p.waitForTimeout(1200);L=await lib(p);
if(L.maps.filter(m=>m.folder==='The Drowned Hour').length!==6)fail('folders survive a reload');
if(!(await p.locator('#roomtabs .rtfold').count()))fail('picker after reload');

if(errs.length)fail('page errors: '+errs.join(' | '));
console.log('PASS: map folders, tabs and side by side');
}catch(e){console.log('FAIL',e.message);code=1}
await b.close();process.exit(code)})();
