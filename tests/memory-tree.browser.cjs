const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { performance } = require('node:perf_hooks');
const { chromium } = require(process.env.MEMORY_TREE_PLAYWRIGHT || 'playwright');
const load = require('./load-book-model.cjs');
const { initialSettings, newTree } = load('./memory-tree');
const base = process.env.MEMORY_TREE_URL || 'http://127.0.0.1:3002';
const shots = process.env.MEMORY_TREE_SCREENSHOTS;

const btn = (where,name) => where.getByRole('button',{name,exact:true});
const painting = page => page.getByRole('group',{name:'Illustrated Memory Tree'});
const leaves = page => page.locator('.mt-ink-leaf');
const detail = page => page.locator('#mt-selected-title');
const leafAt = (page,slot) => page.locator('.mt-ink-leaf[data-slot="'+slot+'"]');

async function shot(page,name,selector) {
  if (!shots) return;
  await fs.mkdir(shots,{recursive:true});
  const options = {path:path.join(shots,name+'.png')};
  if (selector) await page.locator(selector).screenshot(options);
  else await page.screenshot(options);
}

async function openOptions(page) {
  const summary = page.locator('summary').filter({hasText:'Tree options'});
  if (!await summary.evaluate(el=>el.parentElement.open)) await summary.click();
}

async function swipeAcross(page,element,direction) {
  const touch=await page.context().newCDPSession(page);
  const box=await element.boundingBox();
  const point=offset=>({x:box.x+box.width/2+direction*offset,y:box.y+box.height/2});
  try {
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point(-59)]});
    for(const offset of [-20,10,59])await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[point(offset)]});
    await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  } finally {await touch.detach();}
}

async function importBackup(page,tree) {
  await page.getByLabel('Import Memory Tree backup').setInputFiles({
    name:'orchard.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify(tree)),
  });
  await page.getByRole('heading',{name:tree.settings.name,exact:true}).waitFor();
}

function sample(count) {
  const tree = newTree({...initialSettings,name:'Illustrated orchard '+count,season:'spring'},'performance',524289);
  tree.nextLeaf=count;
  tree.memories=Array.from({length:count},(_,slot)=>({
    id:'leaf-'+slot,slot,title:'Synthetic memory '+slot,date:new Date(Date.UTC(2020,0,1)+
      Math.floor(2420-((count-slot)/count)**2*2380)*86_400_000).toISOString().slice(0,10),
    time:'',location:'',story:'A walk near the river.',chapterId:'branch-'+slot%6,tags:[],photos:[],
    favorite:false,milestone:slot%11===0,annual:false,
  }));
  return tree;
}

async function run() {
  const browser=await chromium.launch({ executablePath:process.env.MEMORY_TREE_CHROMIUM, args:['--disable-webgl'] });
  const errors=[];
  async function session(options={}) {
    const context=await browser.newContext({viewport:{width:1440,height:1030}, ...options});
    const page=await context.newPage();
    page.setDefaultTimeout(9000);
    page.on('pageerror',error=>errors.push(error.message));
    assert.equal((await page.goto(base+'/memory-tree')).status(),200);
    await page.evaluate(()=>document.fonts.ready);
    return page;
  }
  try {
    const page=await session();
    const dialogue=page.getByRole('dialog');
    await btn(page,'Plant a tree').waitFor();
    await page.getByRole('heading',{name:'Our Memory Tree.'}).waitFor();
    await page.locator('.mt-stage[data-motion=true]').waitFor();
    assert.ok(await page.locator('.mt-valley i').first().evaluate(el=>el.getAnimations()[0]?.playState==='running'));
    await btn(page,'Hide background').click();
    assert.equal(await page.locator('.mt-stage').getAttribute('data-scenery'),'false');
    assert.equal(await leaves(page).count(),0);
    await shot(page,'empty-desktop');
    await btn(page,'Plant a tree').click();
    await dialogue.getByLabel('Tree name').fill('Isolated orchard');
    await dialogue.getByLabel('When your story began').fill('2020-02-29');
    await btn(dialogue,'Plant this tree').click();
    const seed=page.locator('.mt-ink-seed [data-growing=true]');
    await seed.waitFor();
    assert.ok(await seed.evaluate(el=>el.getAnimations().length>0));
    await seed.waitFor({state:'hidden'});
    await btn(page,'Replay planting').waitFor();
    await btn(page,'Show background').click();
    assert.equal(await page.locator('.mt-stage').getAttribute('data-scenery'),'true');
    await shot(page,'seed-desktop');

    async function add(title,date,photo=false) {
      await btn(page,'Add a memory').click();
      await dialogue.getByLabel('Title',{exact:true}).fill(title);
      await dialogue.getByLabel('Date',{exact:true}).fill(date);
      await dialogue.getByLabel('Story',{exact:true}).fill('A small moment worth keeping.');
      await btn(dialogue,'More details').click();
      await dialogue.getByLabel(/^Chapter/).selectOption('branch-0');
      if(photo){
        await dialogue.getByLabel('Location',{exact:true}).fill('Our garden');
        await dialogue.getByLabel('Tags',{exact:true}).fill('tea, sunny, tea');
        await dialogue.getByLabel('Special milestone').check();
        await dialogue.getByLabel('Repeat annually').check();
        await dialogue.getByLabel('Photographs').setInputFiles(path.join(__dirname,'fixtures','book-photo.png'));
        await dialogue.locator('img').waitFor();
      }
      await btn(dialogue,'Grow a leaf').click();
      await dialogue.waitFor({state:'hidden'});
      await detail(page).filter({hasText:title}).waitFor();
    }
    await add('Leap day picnic','2020-02-29',true);
    await leafAt(page,0).locator('[data-growing=true]').waitFor();
    assert.ok(await leafAt(page,0).locator('[data-growing=true]').evaluate(el=>
      el.getAnimations().some(a=>a.animationName==='mt-open-blade')));
    const arrival=()=>page.locator('.mt-scene-layer').evaluate(el=>el.getAnimations().some(a=>a.id==='mt-leaf-arrival'));
    assert.ok(await arrival());
    const stages=await page.locator('.mt-scene-layer').evaluate(scene=>{
      const bud=scene.querySelector('.mt-leaf-bud');
      const blade=scene.querySelector('.mt-ink-leaf-pose[data-growing=true]');
      const camera=scene.getAnimations().find(a=>a.id==='mt-leaf-arrival');
      const duration=camera.effect.getTiming().duration;
      return [.32,.60,1].map(progress=>{
        for(const a of [camera,...bud.getAnimations({subtree:true}),...blade.getAnimations()]){
          a.pause();
          a.currentTime=progress*duration;
        }
        return [Number(getComputedStyle(bud).opacity),Number(getComputedStyle(blade).opacity),
          new DOMMatrix(getComputedStyle(scene).transform).a];
      });
    });
    assert.deepEqual(stages.map(stage=>stage.slice(0,2)),[[1,0],[0,1],[0,1]]);
    assert.ok(stages[0][2]>1 && stages[0][2]===stages[1][2] && stages[2][2]===1);
    await btn(page,'Skip growth').click();
    assert.equal(await page.locator('.mt-leaf-bud').count(),0);
    assert.equal(await arrival(),false);
    assert.equal(await leaves(page).count(),1);
    await shot(page,'first-leaf','.mt-stage');
    await add('Another cup of tea','2020-02-29');
    await btn(page,'Skip growth').click();
    assert.equal(await leaves(page).count(),2);
    await leafAt(page,0).locator('.mt-leaf-pigment').click();
    assert.equal(await leafAt(page,0).getAttribute('aria-pressed'),'true');
    assert.equal(await detail(page).textContent(),'Leap day picnic');
    await dialogue.getByRole('heading',{name:'Leap day picnic'}).waitFor();
    await dialogue.locator('img').waitFor();
    assert.match(await dialogue.locator('time').textContent(),/Saturday · February 29, 2020/);
    assert.match(await dialogue.textContent(),/A small moment worth keeping/);
    await page.waitForTimeout(470);
    await shot(page,'memory-scroll');
    assert.ok(await dialogue.locator('img').evaluate(el=>el.complete && el.naturalWidth>0));
    await btn(dialogue,'Enlarge photograph 1').click();
    const photo=page.getByRole('dialog',{name:'Photograph',exact:true});
    await photo.locator('img').waitFor();
    await page.keyboard.press('Escape');
    await photo.waitFor({state:'hidden'});
    assert.ok(await btn(dialogue,'Enlarge photograph 1').evaluate(el=>el===document.activeElement));
    assert.ok(await btn(dialogue,'Earlier memory').isDisabled());
    await page.keyboard.press('ArrowRight');
    await dialogue.getByRole('heading',{name:'Another cup of tea'}).waitFor();
    assert.ok(await btn(dialogue,'Later memory').isDisabled());
    assert.equal(await dialogue.locator('.mt-photos').count(),0);
    await btn(dialogue,'Favorite').click();
    await dialogue.getByRole('button',{name:'Favorite',pressed:true}).waitFor();
    await btn(dialogue,'Earlier memory').click();
    await dialogue.getByRole('heading',{name:'Leap day picnic'}).waitFor();
    assert.equal(await btn(dialogue,'Favorite').getAttribute('aria-pressed'),'false');
    await btn(dialogue,'Later memory').click();
    await dialogue.locator('summary').click();
    await btn(dialogue,'Edit memory').waitFor();
    await page.keyboard.press('Escape');
    await dialogue.locator('details:not([open])').waitFor({state:'attached'});
    assert.equal(await detail(page).textContent(),'Leap day picnic');
    await page.keyboard.press('Escape');
    await dialogue.waitFor({state:'hidden'});
    assert.equal(await leafAt(page,0).evaluate(el=>el===document.activeElement),true);
    await page.locator('.mt-keepsake img').waitFor();

    await btn(page,'Calendar').click();
    assert.equal(await btn(page,'February 29, 2020, 2 memories').getAttribute('aria-pressed'),'true');
    await page.getByRole('region',{name:'Calendar and day memories'}).getByRole('button',{name:/Another cup of tea/}).click();
    await btn(dialogue,'Find this leaf ↗').click();
    await painting(page).waitFor();
    assert.equal(await leafAt(page,1).getAttribute('aria-pressed'),'true');
    assert.equal(await leafAt(page,1).evaluate(el=>el===document.activeElement),true);
    await leafAt(page,1).press('ArrowLeft');
    assert.equal(await leafAt(page,0).evaluate(el=>el===document.activeElement),true);
    await leafAt(page,0).press('Enter');
    await btn(dialogue,'Close memory').click();
    await dialogue.waitFor({state:'hidden'});
    assert.equal(await detail(page).textContent(),'Leap day picnic');

    await btn(page,'Calendar').click();
    await page.locator('.mt-calendar').getByLabel('Year').selectOption('2026');
    await btn(page,'February 28, 2026, 1 memory').click();
    assert.equal(await dialogue.locator('h2').textContent(),'Leap day picnic');
    await page.keyboard.press('Escape');
    await dialogue.waitFor({state:'hidden'});
    await btn(page,'February 27, 2026').press('Enter');
    assert.equal(await dialogue.getByLabel('Date',{exact:true}).inputValue(),'2026-02-27');
    await page.keyboard.press('Escape');
    await dialogue.waitFor({state:'hidden'});
    await btn(page,'February 28, 2026, 1 memory').click();
    await dialogue.waitFor();
    await page.keyboard.press('Escape');
    await dialogue.waitFor({state:'hidden'});
    await btn(page,'Timeline').click();
    const timelineEntry=page.locator('.mt-timeline-entry').first();
    await timelineEntry.click();
    await page.locator('dialog.mt-scroll').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('dialog.mt-scroll').waitFor({state:'hidden'});
    assert.ok(await timelineEntry.evaluate(el=>el===document.activeElement));
    await page.locator('.mt-timeline-memory').getByRole('button',{name:'Find this leaf ↗',exact:true}).first().click();
    await painting(page).waitFor();
    assert.equal(await leafAt(page,0).getAttribute('aria-pressed'),'true');

    await btn(page,'Edit').click();
    await dialogue.getByLabel('Title',{exact:true}).fill('Renamed picnic');
    await btn(dialogue,'Save changes').click();
    await dialogue.waitFor({state:'hidden'});
    assert.equal(await arrival(),false);
    await detail(page).filter({hasText:'Renamed picnic'}).waitFor();
    await btn(page,'Duplicate').click();
    await btn(dialogue,'Grow a leaf').click();
    await dialogue.waitFor({state:'hidden'});
    await detail(page).filter({hasText:'Renamed picnic (copy)'}).waitFor();
    await btn(page,'Skip growth').click();
    await btn(page,'Delete').click();
    await btn(dialogue,'Delete memory').click();
    await dialogue.waitFor({state:'hidden'});
    assert.equal(await leaves(page).count(),2);

    await openOptions(page);
    await btn(page,'Chapters').click();
    await dialogue.getByLabel('Chapter 1 name').fill('The beginnings');
    await btn(dialogue,'Move The beginnings down').click();
    await btn(dialogue,'Add a chapter').click();
    await btn(dialogue,'Save chapters').click();
    await dialogue.waitFor({state:'hidden'});
    await openOptions(page);
    await btn(page,'Appearance').click();
    assert.equal(await dialogue.getByLabel('Tree species').count(),0);
    await dialogue.getByLabel('Season').selectOption('winter');
    await btn(dialogue,'Save appearance').click();
    await page.getByText('Sapling · Banyan').waitFor();
    await btn(page,'Pause motion').click();
    await btn(page,'Resume motion').waitFor();
    await page.reload();
    await btn(page,'Resume motion').waitFor();
    assert.equal(await leaves(page).count(),2);
    await detail(page).filter({hasText:'Renamed picnic'}).waitFor();

    await openOptions(page);
    const pending=page.waitForEvent('download');
    await btn(page,'Export tree').click();
    const backup=JSON.parse(await fs.readFile(await (await pending).path(),'utf8'));
    assert.equal(backup.memories.length,2);
    assert.equal(backup.memories.find(m=>m.title==='Another cup of tea').favorite,true);
    assert.equal(backup.memories.find(m=>m.title==='Renamed picnic').photos.length,1);
    assert.deepEqual(backup.memories.find(m=>m.title==='Renamed picnic').tags,['tea','sunny']);
    assert.equal(backup.settings.species,'cherry');
    assert.equal(backup.settings.season,'winter');
    assert.equal(backup.settings.paused,true);
    await importBackup(page,{...backup,settings:{...backup.settings,species:'willow',garden:'rain',name:'Imported orchard'}});
    await page.getByText('Sapling · Weeping willow').waitFor();
    await openOptions(page);
    assert.equal(await page.getByLabel('Choose a saved tree').locator('option').count(),2);
    const legacy=page.waitForEvent('download');
    await btn(page,'Export tree').click();
    assert.equal(JSON.parse(await fs.readFile(await (await legacy).path(),'utf8')).settings.garden,'rain');
    await btn(page,'Explore the example').click();
    await page.getByRole('heading',{name:'The Orchard Years'}).waitFor();
    assert.equal(await leaves(page).count(),32);
    const sprays=page.locator('.mt-growth-shape .mt-spray');
    await page.locator('.mt-stage[data-motion=true]').waitFor();
    const wind=await sprays.evaluateAll(groups=>groups.map(group=>{
      const animation=group.getAnimations()[0];
      return [animation?.animationName,animation?.playState,animation?.effect.getTiming().delay];
    }));
    assert.ok(new Set(wind.map(item=>item[2])).size>2,'Gusts should reach different branches at different times');
    assert.ok(wind.every(([name,state])=>name==='mt-ripple' && state==='running'));
    const ambient=page.locator('.mt-valley i,.mt-stems,.mt-drift');
    const allAmbientInState=state=>ambient.evaluateAll((nodes,expected)=>
      nodes.length>0&&nodes.every(el=>el.getAnimations()[0]?.playState===expected),state);
    assert.equal(await page.locator('.mt-drift').count(),2);
    assert.ok(await allAmbientInState('running'));
    await btn(page,'Pause motion').click();
    assert.ok(await allAmbientInState('paused'));
    assert.ok(await sprays.evaluateAll(groups=>groups.every(group=>group.getAnimations()[0].playState==='paused')));
    await btn(page,'Resume motion').click();
    await btn(page,'Full screen').click();
    const full=page.getByRole('dialog',{name:'Full screen Memory Tree'});
    await full.waitFor();
    await leafAt(page,1).locator('.mt-leaf-pigment').click();
    await page.locator('dialog.mt-scroll[open]').waitFor();
    assert.ok(await allAmbientInState('paused'));
    await page.keyboard.press('Escape');
    await page.locator('dialog.mt-scroll').waitFor({state:'hidden'});
    assert.ok(await full.isVisible());
    await page.keyboard.press('Escape');
    assert.ok(await btn(page,'Full screen').evaluate(el=>el===document.activeElement));
    const search=page.locator('.mt-filters input[type=search]');
    await btn(page,'Find a memory').click();
    assert.ok(await search.evaluate(el=>el===document.activeElement));
    await search.fill('The long way home');
    await detail(page).filter({hasText:'The long way home'}).waitFor();
    assert.equal(await page.locator('.mt-ink-leaf[data-muted=true]').count(),31);
    await btn(page,'Read full memory').click();
    await dialogue.getByRole('heading',{name:'The long way home'}).waitFor();
    assert.equal(await btn(dialogue,'Edit memory').count(),0);
    assert.equal(await btn(dialogue,'Favorite').count(),0);
    assert.ok(await btn(dialogue,'Later memory').isDisabled()&&await btn(dialogue,'Earlier memory').isDisabled());
    await btn(dialogue,'Close memory').click();
    await dialogue.waitFor({state:'hidden'});
    await btn(page,'Favorites').click();
    await page.getByText(/No memories found/).waitFor();
    assert.equal(await detail(page).count(),0);
    await btn(page,'Clear filters').click();
    assert.equal(await search.inputValue(),'');
    assert.equal(await page.locator('.mt-ink-leaf[data-muted=true]').count(),0);
    const pager=page.getByLabel('Results page');
    await pager.selectOption('1');
    const current=page.locator('.mt-rows [aria-current=true]>span').first();
    assert.equal(await detail(page).textContent(),await current.textContent());
    await btn(page,'← Earlier').click();
    assert.equal(await pager.inputValue(),'0');
    assert.equal(await detail(page).textContent(),await current.textContent());
    assert.equal(await painting(page).locator('canvas').count(),0);
    await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    await shot(page,'example-desktop');
    console.log('Planting, leaf growth, pointer and keyboard selection, calendar, timeline, photos, edit, delete, chapters, appearance, reload, and backup verified.');

    for(const [width,height] of [[820,1180],[390,844],[320,760]]) {
      const device=await session({viewport:{width,height},hasTouch:width<600,isMobile:width<600,reducedMotion:'reduce'});
      await btn(device,'Explore the example').click();
      await painting(device).waitFor();
      assert.equal(await device.evaluate(()=>document.documentElement.scrollWidth),width);
      assert.equal(await device.locator('.mt-stage').getAttribute('data-motion'),'false');
      assert.equal(await device.locator('.mt-valley').evaluate(el=>el.getAnimations({subtree:true}).length),0);
      assert.equal(await painting(device).evaluate(el=>el.getAnimations({subtree:true}).length),0);
      await shot(device,'example-'+width);
      if(width<600) {
        const target=leafAt(device,29);
        const title=await target.locator('title').textContent();
        await target.locator('.mt-leaf-pigment').tap();
        const quickView=device.getByRole('dialog');
        await quickView.getByRole('heading',{name:title,exact:true}).waitFor();
        assert.deepEqual(await quickView.evaluate(el=>el.getAnimations({subtree:true}).map(a=>
          [a.animationName??a.transitionProperty,a.effect.target.className])),[]);
        await shot(device,'scroll-'+width);
        await swipeAcross(device,quickView.getByRole('article'),-1);
        await quickView.getByRole('heading',{name:'One more day by the sea',exact:true}).waitFor();
        assert.equal(await quickView.evaluate(el=>el.getAnimations({subtree:true}).length),0);
        await swipeAcross(device,quickView.getByRole('article'),1);
        await quickView.getByRole('heading',{name:title,exact:true}).waitFor();
        await btn(quickView,'Close memory').click();
        await device.locator('.mt-selected-leaf').filter({hasText:title}).waitFor();
        assert.equal(await target.getAttribute('aria-pressed'),'true');
        await btn(device,'Zoom canopy').tap();
        const pane=device.locator('.mt-specimen');
        const box=await pane.boundingBox();
        const session=await device.context().newCDPSession(device);
        const touch=(type,points)=>session.send('Input.dispatchTouchEvent',{type,
          touchPoints:points.map(([dx,dy],id)=>({id,x:box.x+box.width/2+dx,y:box.y+box.height/2+dy}))});
        const widthBefore=await painting(device).evaluate(el=>el.clientWidth);
        await touch('touchStart',[[-80,0],[80,0]]);
        await touch('touchMove',[[-55,0],[55,0]]);
        await touch('touchEnd',[]);
        assert.ok(await painting(device).evaluate(el=>el.clientWidth)<widthBefore*.8);
        const beforeDrag=await pane.evaluate(el=>el.scrollTop);
        await touch('touchStart',[[0,0]]);
        await touch('touchMove',[[0,-50]]);
        await touch('touchEnd',[]);
        assert.ok(await pane.evaluate(el=>el.scrollTop)>beforeDrag+40);
        assert.equal(await quickView.count(),0);
        assert.equal(await painting(device).evaluate(el=>el.getAnimations({subtree:true}).length),0);
        await btn(device,'Fit tree').tap();
        assert.equal(await btn(device,'Zoom canopy').getAttribute('aria-pressed'),'false');
        await session.detach();
      }
      await btn(device,'Find a memory').click();
      await device.getByRole('searchbox',{name:'Search memories'}).fill('Grilled peaches');
      const result=device.locator('.mt-rows button').filter({hasText:'Grilled peaches'});
      await result.click();
      const reader=device.getByRole('dialog',{name:'Grilled peaches'});
      await reader.waitFor();
      await btn(reader,'Close memory').click();
      assert.ok(await result.evaluate(el=>el===document.activeElement));
      await result.click();
      await btn(reader,'Find this leaf ↗').click();
      assert.ok(await leafAt(device,3).evaluate(el=>el===document.activeElement));
      await btn(device,'Calendar').click();
      assert.equal(await device.evaluate(()=>document.documentElement.scrollWidth),width);
      await device.context().close();
    }
    console.log('Tablet, 390 and 320 px phone layouts, touch selection, and reduced motion verified without WebGL.');

    const freshGarden=()=>session({viewport:{width:1440,height:1030},reducedMotion:'reduce'});
    let profile=await freshGarden();
    for(const count of [1,4,5,14,15,20,29,32,100,120,121,500,1000,1501,2400]) {
      // Importing creates a new tree, and each guest garden holds eight.
      if(count===100) {
        await profile.context().close();
        profile=await freshGarden();
      }
      const start=performance.now();
      await importBackup(profile,sample(count));
      await profile.waitForFunction(total=>document.querySelectorAll('.mt-ink-leaf').length===total,count);
      const plate = count<=4?'bud':count<=14?'junior':count<=120?'young-wood':'old-wood';
      assert.equal(await profile.locator('.mt-cherry-art .mt-wood').getAttribute('href'), '/memory-tree/'+plate+'.webp');
      assert.equal(await profile.locator('.mt-ink-leaf .mt-botanical').count(),count);
      assert.equal(await profile.locator('.mt-ink-leaf .mt-leaf-halo').count(),0);
      await profile.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      {
        await profile.locator('.mt-meadow').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
        const covered=await leaves(profile).evaluateAll(items=>items.filter(item=>{
          const box=item.querySelector('.mt-leaf-pigment').getBoundingClientRect();
          return !item.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2));
        }).map(item=>item.dataset.slot));
        assert.deepEqual(covered,[],'A neighbouring leaf covered a memory at '+count);
      }
      const time=Math.round(performance.now()-start);
      console.log(count+' memories: '+time+' ms from backup selection to SVG paint.');
      if([1,4,5,14,15,32,120,121,500,1000,1501,2400].includes(count)) await shot(profile,'stage-'+count,'.mt-stage');
      if(count===2400) {
        // Only the decorative backs are flattened. Every front leaf stays interactive.
        if(await profile.evaluate(()=>'filter' in CanvasRenderingContext2D.prototype)){
          await profile.locator('.mt-canopy-shadow image[href^="blob:"]').waitFor();
          assert.equal(await painting(profile).locator('.mt-canopy-shadow use').count(),0);
          assert.equal(await leaves(profile).count(),count);
        }
        assert.equal(await profile.locator('.mt-specimen').evaluate(el=>el.getAnimations().length),0);
        await profile.emulateMedia({reducedMotion:'no-preference'});
        await profile.waitForFunction(()=>document.querySelector('.mt-specimen').getAnimations()
          .some(a=>a.animationName==='mt-lean'&&a.playState==='running'));
        assert.equal(await profile.locator('.mt-spray').evaluateAll(groups=>groups.some(el=>el.getAnimations().length)),false);
        // Decorative motion and hover feedback must not repaint the full SVG.
        assert.equal(await painting(profile).locator('.mt-drift').count(),0);
        assert.equal(await profile.locator('.mt-air .mt-drift').count(),2);
        const pigment=leafAt(profile,3).locator('.mt-leaf-pigment');
        const tip=await pigment.boundingBox();
        await profile.mouse.move(tip.x+tip.width/2,tip.y+tip.height/2);
        const lift=profile.locator('.mt-lift');
        await lift.waitFor({state:'visible'});
        const raised=await lift.locator('image').boundingBox();
        assert.ok(Math.abs(raised.x+raised.width/2-tip.x-tip.width/2)<tip.width/2);
        assert.ok(Math.abs(raised.y+raised.height/2-tip.y-tip.height/2)<tip.height/2);
        assert.equal(await lift.locator('image').getAttribute('href'),
          await leafAt(profile,3).locator('.mt-botanical').getAttribute('href'));
        assert.ok(await pigment.evaluate(el=>{
          const rect=el.getBoundingClientRect();
          return document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)===el;
        }));
        await profile.evaluate(()=>window.scrollBy({top:30,behavior:'instant'}));
        await lift.waitFor({state:'hidden'});
        // Crossing the meadow edge should not pause and restart the entire tree.
        const crossing=await profile.evaluate(async()=>{
          const stage=document.querySelector('.mt-stage');
          const y=scrollY;
          const afterPaint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
          window.scrollBy({top:stage.getBoundingClientRect().bottom+12,behavior:'instant'});
          await afterPaint();
          const outside=stage.getBoundingClientRect().bottom<0;
          const warm=stage.dataset.motion==='true';
          window.scrollTo({top:y,behavior:'instant'});
          await afterPaint();
          return {outside,warm,returned:stage.dataset.motion==='true'};
        });
        assert.deepEqual(crossing,{outside:true,warm:true,returned:true});
        await btn(profile,'Pause motion').click();
        await profile.waitForFunction(()=>document.querySelector('.mt-specimen').getAnimations()[0]?.playState==='paused');
        await btn(profile,'Resume motion').click();
        const zoom=btn(profile,'Zoom canopy');
        await zoom.click();
        const pane=profile.getByRole('region',{name:'Zoomed tree. Scroll to explore the canopy.'});
        await pane.waitFor();
        assert.equal(await pane.evaluate(el=>el.getAnimations().length),0);
        await profile.emulateMedia({reducedMotion:'reduce'});
        assert.equal(await pane.locator('.mt-cherry-art .mt-wood').getAttribute('href'),'/memory-tree/old-wood.webp');
        assert.ok(await pane.evaluate(el=>el.scrollWidth>=el.querySelector('svg').getBoundingClientRect().width&&el.scrollHeight>el.clientHeight));
        const selectedInPane=()=>{
          const pane=document.querySelector('.mt-specimen').getBoundingClientRect();
          const leaf=document.querySelector('.mt-ink-leaf[aria-pressed=true]').getBoundingClientRect();
          return leaf.left>=pane.left && leaf.top>=pane.top && leaf.right<=pane.right && leaf.bottom<=pane.bottom;
        };
        await profile.waitForFunction(selectedInPane);
        const scrollPosition=()=>pane.evaluate(el=>[el.scrollLeft,el.scrollTop]);
        const view=await pane.boundingBox();
        const px=view.x+view.width*.47,py=view.y+view.height*.48;
        const width=await painting(profile).evaluate(el=>el.clientWidth);
        const [startX,startY]=await scrollPosition();
        await profile.mouse.move(px,py);
        await profile.mouse.wheel(0,-110);
        await profile.waitForFunction(w=>document.querySelector('.mt-painting').clientWidth>w,width);
        const ratio=await painting(profile).evaluate(el=>el.clientWidth)/width;
        const [endX,endY]=await scrollPosition();
        assert.ok(Math.abs(endX+px-view.x-(startX+px-view.x)*ratio)<2);
        assert.ok(Math.abs(endY+py-view.y-(startY+py-view.y)*ratio)<2);
        await profile.mouse.down();
        await profile.mouse.move(px-80,py-60,{steps:5});
        await profile.mouse.up();
        const [dragX,dragY]=await scrollPosition();
        assert.ok(dragX>endX+70 && dragY>endY+50);
        assert.equal(await profile.getByRole('dialog').count(),0);
        await pane.press('-');
        await profile.waitForFunction(w=>document.querySelector('.mt-painting').clientWidth<w,width);
        // Pan to a different branch before opening it. Record the actual
        // on-screen position after the zoom and scroll have both completed.
        const target=leafAt(profile,3).locator('.mt-leaf-pigment');
        await profile.waitForFunction(()=>document.querySelector('.mt-specimen').scrollLeft>0);
        await target.evaluate(el=>{
          const scroller=el.closest('.mt-specimen');
          const viewport=scroller.getBoundingClientRect(), rect=el.getBoundingClientRect();
          scroller.scrollBy({left:rect.x-viewport.x-viewport.width*.4,top:rect.y-viewport.y-viewport.height*.4,behavior:'instant'});
        });
        await profile.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        const before=await scrollPosition();
        const box=await target.boundingBox();
        await profile.mouse.click(box.x+box.width/2,box.y+box.height/2);
        const opened=profile.getByRole('dialog');
        await opened.getByRole('heading',{name:'Synthetic memory 3',exact:true}).waitFor();
        await btn(opened,'Later memory').click();
        await opened.getByRole('heading',{name:'Synthetic memory 4',exact:true}).waitFor();
        assert.match(await opened.locator('.mt-reader-nav').textContent(),/5 of 2,400/);
        await btn(opened,'Close memory').click();
        await opened.waitFor({state:'hidden'});
        assert.deepEqual(await scrollPosition(),before);
        assert.equal(await leafAt(profile,3).evaluate(el=>el===document.activeElement),true);
        await profile.locator('.mt-filters input[type=search]').fill('Synthetic memory 2399');
        await profile.locator('.mt-rows').getByRole('button',{name:/Synthetic memory 2399/}).click();
        await btn(profile.locator('.mt-keepsake'),'Find this leaf ↗').click();
        assert.equal(await leafAt(profile,2399).getAttribute('aria-pressed'),'true');
        assert.equal(await leafAt(profile,2399).evaluate(el=>el===document.activeElement),true);
        await profile.waitForFunction(selectedInPane);
        await pane.press('Escape');
        assert.equal(await zoom.getAttribute('aria-pressed'),'false');
        assert.equal(await zoom.evaluate(el=>document.activeElement===el),true);
        // At capacity, explain the limit before anyone starts writing.
        assert.match(await profile.locator('.mt-origin').textContent(),/Tree full/);
        assert.equal(await btn(profile,'Add a memory').count(),0);
        assert.equal(await btn(profile,'Duplicate').count(),0);
        await btn(profile,'Edit').click();
        await profile.locator('dialog.mt-composer').getByLabel('Story',{exact:true}).waitFor();
        await btn(profile,'Close dialog').click();
        await btn(profile,'Calendar').click();
        assert.equal(await btn(profile,'Add on this date').count(),0);
        await btn(profile,'Plant a tree').click();
        await profile.getByText(/This tree is full/).waitFor();
        await profile.getByLabel('Tree name',{exact:true}).fill('Another spring');
        await btn(profile,'Plant this tree').click();
        await profile.getByRole('heading',{name:'Another spring'}).waitFor();
        await openOptions(profile);
        const savedTrees=profile.getByLabel('Choose a saved tree');
        await savedTrees.selectOption({label:'Illustrated orchard 2400'});
        await btn(profile,'Switch tree').click();
        assert.equal(await savedTrees.evaluate(el=>document.activeElement===el),true);
        await profile.keyboard.press('Escape');
        await btn(profile,'Tree').click();
        await profile.waitForFunction(()=>document.querySelectorAll('.mt-ink-leaf').length===2400);
      }
    }
    await profile.context().close();
    const phone=await session({viewport:{width:320,height:760},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    const mobileBackup=structuredClone(backup);
    const prints=mobileBackup.memories.find(m=>m.title==='Renamed picnic').photos;
    prints.push({...prints[0],id:'another-print',name:'Another print'});
    await importBackup(phone,mobileBackup);
    await btn(phone,'Add a memory').tap();
    const journal=phone.locator('dialog.mt-composer');
    await journal.getByLabel('Title',{exact:true}).fill('A day out');
    await journal.getByLabel('Story',{exact:true}).fill('The sun came out.');
    await phone.keyboard.press('Escape');
    await btn(phone,'Keep writing').tap();
    assert.equal(await journal.getByLabel('Story',{exact:true}).inputValue(),'The sun came out.');
    await btn(journal,'Close dialog').tap();
    await btn(phone,'Discard changes').tap();
    await journal.waitFor({state:'hidden'});
    assert.equal(await leaves(phone).count(),2);
    const nav=phone.getByRole('navigation',{name:'Memory Tree views'});
    const tops=await nav.getByRole('button').evaluateAll(buttons=>buttons.map(el=>el.getBoundingClientRect().top));
    assert.equal(new Set(tops).size,1);
    await btn(phone,'Find a memory').tap();
    await phone.locator('.mt-rows button').filter({hasText:'Renamed picnic'}).tap();
    const mobileReader=phone.locator('dialog.mt-scroll');
    await btn(mobileReader,'Enlarge photograph 1').tap();
    const enlarged=phone.locator('.mt-photo[open]');
    await swipeAcross(phone,enlarged,-1);
    await enlarged.getByText('2 of 2').waitFor();
    await phone.keyboard.press('ArrowLeft');
    await enlarged.getByText('1 of 2').waitFor();
    assert.equal(await mobileReader.locator('h2').textContent(),'Renamed picnic');
    await btn(phone,'Close photograph').tap();
    await swipeAcross(phone,mobileReader.getByRole('article'),-1);
    await mobileReader.getByRole('heading',{name:'Another cup of tea'}).waitFor();
    await mobileReader.locator('summary').tap();
    await btn(mobileReader,'Delete').tap();
    await phone.getByText(/“Another cup of tea” and its photographs/).waitFor();
    await phone.keyboard.press('Escape');
    await phone.locator('.mt-rows button').filter({hasText:'Renamed picnic'}).tap();
    await mobileReader.locator('summary').tap();
    await btn(mobileReader,'Duplicate').waitFor();
    await btn(mobileReader,'Edit memory').tap();
    assert.equal(await phone.getByRole('dialog').getByLabel('Title',{exact:true}).inputValue(),'Renamed picnic');
    await btn(journal,'More details').tap();
    assert.equal(await journal.getByLabel('Location',{exact:true}).inputValue(),'Our garden');
    await btn(journal,'Remove photograph 1').tap();
    await btn(journal,'Close dialog').tap();
    await btn(phone,'Discard changes').tap();
    await btn(phone,'Calendar').tap();
    await btn(phone,'Add on this date').tap();
    assert.equal(await journal.getByLabel('Date',{exact:true}).inputValue(),'2020-02-29');
    await journal.getByLabel('Title',{exact:true}).fill('An afternoon in the sun');
    await btn(journal,'Grow a leaf').tap();
    await journal.waitFor({state:'hidden'});
    assert.equal(await leaves(phone).count(),3);
    assert.equal(await phone.locator('.mt-leaf-bud').count(),0);
    assert.equal(await phone.locator('.mt-scene-layer').evaluate(el=>el.getAnimations({subtree:true}).length),0);
    console.log('Journal, unsaved changes, failed saves, calendar date and reduced-motion growth verified.');
    await phone.context().close();
    const long=await freshGarden();
    const entry=sample(2);
    Object.assign(entry.memories[0],{story:'We watched the swallows. '.repeat(600)+'The end.',time:'13:54',location:'Our garden',tags:['home']});
    await importBackup(long,entry);
    await leafAt(long,0).locator('.mt-leaf-pigment').click();
    const story=long.getByRole('dialog').getByRole('article');
    await story.waitFor();
    assert.match(await story.textContent(),/13:54 · Our garden/);
    assert.match(await story.textContent(),/The end\./);
    assert.ok(await story.evaluate(el=>el.scrollHeight>el.clientHeight));
    await story.evaluate(el=>{el.scrollTop=el.scrollHeight;});
    await long.keyboard.press('ArrowRight');
    await story.getByRole('heading',{name:'Synthetic memory 1'}).waitFor();
    await long.keyboard.press('ArrowLeft');
    await story.getByRole('heading',{name:'Synthetic memory 0'}).waitFor();
    assert.equal(await story.evaluate(el=>el.scrollTop),0);
    console.log('Reader page turns, photo gestures, filters, favorites, focus, action targets and long stories verified.');
    await long.mouse.click(15,250);
    await story.waitFor({state:'hidden'});
    // A change from a second tab must leave this draft open and recoverable.
    const other=await long.context().newPage();
    await other.goto(base+'/memory-tree');
    await btn(other,'Add a memory').click();
    const unfinished=other.locator('dialog.mt-composer');
    await unfinished.getByLabel('Title',{exact:true}).fill('An unfinished entry');
    await unfinished.getByLabel('Story',{exact:true}).fill('The last train home.');
    await btn(long,'Timeline').click();
    await long.locator('.mt-toolbar .mt-primary:enabled').waitFor();
    await btn(unfinished,'Grow a leaf').click();
    await unfinished.getByRole('alert').filter({hasText:'Another tab saved'}).waitFor();
    assert.equal(await unfinished.getByLabel('Story',{exact:true}).inputValue(),'The last train home.');
    const exportDraft=other.waitForEvent('download');
    await btn(unfinished,'Export draft').click();
    const recovered=JSON.parse(await fs.readFile(await (await exportDraft).path(),'utf8'));
    assert.equal(recovered.memories.at(-1).story,'The last train home.');
    await long.context().close();
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
