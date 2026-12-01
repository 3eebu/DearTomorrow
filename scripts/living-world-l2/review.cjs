// Local development evidence. All volumes and container contents in this scene are fixtures.
const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const sharp = require('sharp');
const { chromium, webkit } = require(process.env.ROOM_PLAYWRIGHT || 'playwright');
const url = process.env.ROOM_URL || 'http://127.0.0.1:3174/lab/living-world/reconstruction';
if (!['localhost','127.0.0.1'].includes(new URL(url).hostname)) throw Error('Use the local study.');
const output = process.env.ROOM_EVIDENCE || 'docs/living-world/l2/evidence';
const button = (page,name) => page.getByRole('button',{name,exact:true});
const settle = page => page.waitForTimeout(800);

async function assets(page) {
  return page.evaluate(async () => {
    const paths = [...new Set([...document.querySelectorAll('svg image')].map(el=>el.getAttribute('href')))];
    const decoded = await Promise.all(paths.map(async path=>{
      const img = new Image(); img.src=path; await img.decode();
      return img.naturalWidth*img.naturalHeight*4;
    }));
    await document.fonts.ready;
    const timings=performance.getEntriesByType('resource').filter(e=>paths.includes(new URL(e.name).pathname));
    return {navigationToDecodedMs:Math.round(performance.now()),textures:paths.length,rgbaMiB:+(decoded.reduce((a,b)=>a+b,0)/1048576).toFixed(2),
      wireBytes:timings.reduce((a,e)=>a+e.transferSize,0),bodyBytes:timings.reduce((a,e)=>a+e.encodedBodySize,0)};
  });
}
async function room(engine,device,width,height,touch) {
  const browser=await engine.launch({headless:true,...(engine===chromium?{executablePath:process.env.ROOM_BROWSER}:{})});
  try {
    const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,deviceScaleFactor:1});
    const page=await ctx.newPage(), errors=[],privateRequests=[];
    page.on('pageerror',err=>errors.push(err.message));
    page.on('request',req=>{if(new URL(req.url()).pathname.startsWith('/api/private-space'))privateRequests.push('private-space');});
    const open=async()=>{if(await button(page,'Room Studio').isVisible())await button(page,'Room Studio').click();};
    const close=async()=>{if(await button(page,'Close Studio').isVisible())await button(page,'Close Studio').click();};
    const shot=async key=>{await settle(page);await page.screenshot({path:output+'/'+key+'.jpg',type:'jpeg',quality:91,animations:'allow'});};
    const preset=async name=>{await open();await page.getByLabel('Room view',{exact:true}).selectOption(name);await close();};
    const result={device,width,height,engine:browser.version()};
    const response=await page.goto(url,{waitUntil:'domcontentloaded'});assert.equal(response.status(),200);
    await page.locator('[data-paint="desk-top"]').waitFor({state:'attached'});
    result.cold=await assets(page);
    await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-paint="desk-top"]').waitFor({state:'attached'});
    result.warm=await assets(page);
    // The first art plate captured for review is unfurnished.
    if(device==='desktop'){
      await preset('Empty architecture');await shot('03-empty-architecture');
      await preset('Assembled room');await shot('02-assembled');
    }
    await page.reload({waitUntil:'networkidle'});
    await shot(device==='desktop'?'15-immersive':device+'-immersive');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(process.env.ROOM_PROOF==='quick')return result;
    if (device==='webkit-phone') await page.waitForSelector('[data-cache-ready="true"]',{timeout:15000});
    const sampler=page.evaluate(()=>new Promise(resolve=>{
      const times=[];let prior=0;
      function sample(t){if(prior)times.push(t-prior);prior=t;if(times.length<72)requestAnimationFrame(sample);
        else{times.sort((a,b)=>a-b);resolve({frames:times.length,medianMs:+times[36].toFixed(1),p95Ms:+times[68].toFixed(1),over33ms:times.filter(v=>v>33.34).length});}}
      document.addEventListener('click',()=>requestAnimationFrame(sample),{once:true,capture:true});
    }));
    await page.evaluate(()=>{document.addEventListener('click',e=>{const start=e.timeStamp;requestAnimationFrame(()=>requestAnimationFrame(t=>{document.documentElement.dataset.paintTime=String(t-start);}));},{once:true,capture:true});});
    await button(page,'Bookshelf').click();
    result.camera=await sampler;
    result.cachedTravel=await page.locator('[data-room-camera]').getAttribute('data-used-camera-cache')==='true';
    if(device==='webkit-phone')assert.equal(result.cachedTravel,true);
    await page.waitForFunction(()=>!document.querySelector('[data-travel-frame]'));
    result.clickToSecondFrameMs=+Number(await page.locator('html').getAttribute('data-paint-time')).toFixed(1);
    await button(page,'Full room').click();await settle(page);
    const catPoint=await page.locator('[data-instance="ginger"] [data-paint] > image').first().evaluate(img=>{
      const r=img.getBoundingClientRect();return {x:r.x+r.width*.55,y:r.y+r.height*.60};
    });
    if(touch)await page.touchscreen.tap(catPoint.x,catPoint.y);else await page.mouse.click(catPoint.x,catPoint.y);
    await page.waitForFunction(()=>document.querySelector('main output')?.textContent==='Hearth cat');
    result.petPicking='Painted cat selected through the scene';
    await open();
    const arrangements=page.getByText('Arrangements and storage poses',{exact:true});
    await arrangements.click();await button(page,'Open drawer').click();await button(page,'Open chest').click();
    await button(page,'Open gift').click();await button(page,'Open cabinets').click();
    assert.equal(await page.locator('[data-instance="chest-lid"] image').getAttribute('href'),'/living-world/l2/chest-lid-open.webp');
    assert.equal(await page.locator('[data-instance="study-note"] [data-paint]').getAttribute('opacity'),'1');
    await page.getByLabel('Desk vase',{exact:true}).selectOption('celadon');await page.getByLabel('Desk bouquet',{exact:true}).selectOption('lavender');
    assert.equal(await page.locator('[data-instance="desk-bouquet"] image').first().getAttribute('href'),'/living-world/l1/lavender.webp');
    await button(page,'Restore complete room').click();
    await page.getByLabel('Find an object').fill('Summer Light');await button(page,'Summer Light').click();
    await page.getByLabel('Study volume shelf').selectOption('middle');await button(page,'Pull forward').click();
    assert.ok(Number(await page.locator('[data-instance="volume-1"] image').first().getAttribute('y'))>380);
    await page.getByLabel('Find an object').fill('Rose Almanac');await button(page,'Rose Almanac').click();
    await page.getByLabel('Study volume shelf').selectOption('middle');
    assert.ok((await page.locator('[data-instance="shelf-journal-0"] [data-paint] image').getAttribute('href')).endsWith('binding-claret.webp'));
    await page.getByLabel('Study volume shelf').selectOption('lower stack');
    assert.ok((await page.locator('[data-instance="shelf-journal-0"] [data-paint] image').getAttribute('href')).endsWith('flat-red.webp'));
    await page.getByLabel('Find an object').fill('');await button(page,'Restore complete room').click();
    if(device==='desktop'){
      result.remove=await page.evaluate(async()=>{
        const checkboxes=[...document.querySelectorAll('input[aria-label^="Show "]')];
        const tick=()=>new Promise(requestAnimationFrame);
        const ids=()=>[...document.querySelectorAll('[data-instance]')].map(n=>n.dataset.instance);
        const original=ids(), audited={};
        for(const box of checkboxes){
          const name=box.getAttribute('aria-label').slice(5);
          const initiallyVisible=box.checked;
          if(!initiallyVisible){box.click();await tick();await tick();}
          const before=initiallyVisible?original:ids();
          box.click();await tick();await tick();const after=new Set(ids());
          const removed=before.filter(id=>!after.has(id));
          if(!removed.length)throw Error('Nothing detached: '+name);
          if(initiallyVisible){box.click();await tick();await tick();}
          if(ids().join()!==original.join())throw Error('Restore mismatch: '+name);
          audited[name]=removed;
        }
        return {registered:checkboxes.length,drawEntries:original.length,results:audited};
      });
      for(const [name,slug] of [['Furniture only','04-furniture'],['Without chair','05-no-chair'],['Empty bookshelf','06-empty-shelf'],['Bare desktop','07-bare-desk'],['Bare bench','08-bare-bench'],['Without cats','09-no-cats'],['Mountain layers','10-outdoors'],['Without curtains','11-no-curtain'],['Without rugs','12-no-rugs'],['Vases and flowers','13-flowers'],['Storage parts','14-storage']]){
        await preset(name);await shot(slug);
      }
      await open();await button(page,'Restore complete room').click();
      await page.getByLabel('Find an object').fill('Botanical plate');await button(page,'Botanical plate').click();
      await button(page,'Isolate artwork').click();await close();await shot('16-native-detail');
      await open();await button(page,'Return to room').click();await button(page,'Restore complete room').click();
      await page.getByLabel('Find an object').fill('top drawer');await button(page,'top drawer').click();
      await button(page,'Open selected drawer').click();await close();await shot('14a-open-drawer');
      await open();await button(page,'Restore complete room').click();
      await page.getByLabel('Find an object').fill('left lower');await button(page,'left lower cabinet').click();await button(page,'Open selected cabinet').click();
      assert.ok((await page.locator('[data-instance="cabinet-center-door"] image').first().getAttribute('href')).endsWith('/door.webp'));
      await close();await shot('14b-open-cabinet');
      await open();await button(page,'Restore complete room').click();
      await page.getByLabel('Find an object').fill('Interior plank');await button(page,'Interior plank backing').click();
      await page.getByText('Inspect painting',{exact:true}).click();await page.getByLabel('Bounds and contact anchors').check();
      await page.getByLabel('Material highlight study').check();await shot('inspector');
      await page.getByLabel('Shadow pass',{exact:true}).selectOption('Shadows only');await close();await shot('shadow-pass');
      await open();await button(page,'Restore complete room').click();await page.getByLabel('Find an object').fill('');
      await page.getByLabel('Category',{exact:true}).selectOption('Pets');await button(page,'Hide category').click();
      assert.equal(await page.locator('[data-instance="ginger"],[data-instance="tabby"]').count(),0);
      await page.getByLabel('Category',{exact:true}).selectOption('All');
      await page.getByLabel('Find an object').fill('Moon and stars');await button(page,'Moon and stars study').click();
      await button(page,'Isolate artwork').click();await close();await shot('moon-detail');
      if(process.env.ROOM_EVIDENCE){
        await page.setViewportSize({width:1920,height:1080});
        for(const [query,buttonName,slug,isolated] of [
          ['Embroidered shawl','Embroidered shawl','closeup-shawl',true],
          ['Heart-back chair','Heart-back chair','closeup-chair',false],
          ['Beyond the window','Beyond the window','closeup-mountains',false],
          ['Hearth cat','Hearth cat','closeup-hearth',false],
          ['Open bookcase','Open bookcase','closeup-bookcase',false]
        ]){
          await open();await button(page,'Restore complete room').click();
          await page.getByLabel('Find an object').fill(query);await button(page,buttonName).click();
          if(isolated)await button(page,'Isolate artwork').click();
          await close();await shot(slug);
        }
      }
    }
    await open();await button(page,'Restore complete room').click();await close();
    await page.emulateMedia({reducedMotion:'reduce'});await button(page,'Desk').focus();await page.keyboard.press('Enter');
    assert.equal(await page.locator('[data-room-camera]').evaluate(el=>getComputedStyle(el).transitionDuration),'0s');
    await page.keyboard.press('Escape');assert.equal(await page.locator('main output').first().innerText(),'Sunset reading nook');
    assert.deepEqual(errors,[]);assert.deepEqual(privateRequests,[]);result.errors=errors;result.privateRequests=privateRequests;
    return result;
  }finally{await browser.close();}
}
(async()=>{
  await fs.mkdir(output,{recursive:true});
  const profiles=[[chromium,'desktop',1440,810,false],[chromium,'tablet',820,1180,true],[chromium,'phone',390,844,true],[webkit,'webkit-phone',390,844,true]];
  for(const args of profiles){
    if(process.env.ROOM_DEVICE&&process.env.ROOM_DEVICE!==args[1])continue;
    const result=await room(...args);
    if(process.env.ROOM_PROOF!=='quick')await fs.writeFile(output+'/'+args[1]+'.json',JSON.stringify(result,null,2)+'\n');
    console.log(result.device,result.cold,result.camera,result.remove?.registered);
  }
  if(!process.env.ROOM_DEVICE||process.env.ROOM_DEVICE==='desktop'){
    const ref=await sharp('art/living-world/l1/reference.png').resize(1440,810,{fit:'fill'}).jpeg({quality:92}).toFile(output+'/01-original.jpg');
    await sharp({create:{width:ref.width*2,height:ref.height,channels:3,background:'#f5ead7'}})
      .composite([{input:output+'/01-original.jpg',left:0,top:0},{input:output+'/02-assembled.jpg',left:ref.width,top:0}])
      .jpeg({quality:91}).toFile(output+'/comparison.jpg');
  }
})().catch(e=>{console.error(e);process.exitCode=1});
