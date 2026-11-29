const fs=require('node:fs/promises');
const assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.ROOM_PLAYWRIGHT || 'playwright');
const url=process.env.ROOM_URL || 'http://127.0.0.1:3174/lab/living-world';
if (!['localhost','127.0.0.1'].includes(new URL(url).hostname)) throw Error('Use the local fictional room.');
const output='docs/living-world/evidence';
const byName=(page,name)=>page.getByRole('button',{name,exact:true});
async function check(engine,device,width,height,touch) {
  const browser=await engine.launch({headless:true,...(engine===chromium?{executablePath:process.env.ROOM_BROWSER}:{})});
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,deviceScaleFactor:1});
  const page=await context.newPage(), errors=[], privateRequests=[], requests=new Set();
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',request=>{const path=new URL(request.url()).pathname;
    if(path.startsWith('/api/private-space'))privateRequests.push(path);
    if(path.startsWith('/living-world/l1/'))requests.add(path);
  });
  const shot=async name=>page.screenshot({path:output+'/'+device+'-'+name+'.jpg',fullPage:true,type:'jpeg',quality:90});
  async function settled(){await page.waitForTimeout(920)}
  try {
    const response=await page.goto(url,{waitUntil:'networkidle'});assert.equal(response.status(),200);
    await page.getByRole('heading',{name:'The reading nook'}).waitFor();
    await page.evaluate(()=>document.fonts.ready);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await shot('room');
    // Start the frame sampler before the camera and drawer actions. Include warm-up
    // and interaction, exclude screenshot time from the recorded interval.
    const sample=await page.evaluate(async()=>{
      const times=[];let prev;
      const drawer=document.querySelector('[aria-label="Explore Keepsake drawer"]');
      for(let n=0;n<110;n++){
        const t=await new Promise(requestAnimationFrame);
        if(n===8)drawer.dispatchEvent(new MouseEvent('click',{bubbles:true}));
        if(n>8)times.push(t-prev);prev=t;
      }
      times.sort((a,b)=>a-b);
      return {frames:times.length,medianMs:times[Math.floor(times.length/2)],p95Ms:times[Math.floor(times.length*.95)],over33ms:times.filter(x=>x>33.34).length};
    });
    await settled();assert.match(await page.locator('output').innerText(),/Open/);
    assert.equal(await page.locator('[data-front]').getAttribute('transform'),'translate(61 31)');
    assert.match(await page.locator('[data-floor]').getAttribute('points'),/212,36/);
    if(device==='desktop')await shot('open-drawer');
    await byName(page,'Explore Keepsake drawer').focus();
    await page.keyboard.press('Enter');await settled();assert.equal(await page.locator('[data-front]').getAttribute('transform'),'translate(0 0)');
    await byName(page,'Room Studio').click();
    await byName(page,'Remove chair').click();await settled();assert.equal(await page.locator('[data-node="chair"]').count(),0);
    if(device==='desktop')await shot('chair-removed');
    await byName(page,'celadon').click();await byName(page,'lavender').click();await settled();
    assert.equal(await page.locator('image[href$="celadon.webp"]').count(),1);
    assert.equal(await page.locator('image[href$="lavender.webp"]').count(),1);
    await byName(page,'porcelain').click();assert.equal(await page.locator('image[href$="lavender.webp"]').count(),1);
    await byName(page,'celadon').click();await settled();
    if(device!=='tablet')await shot('flowers');
    await byName(page,'Restore chair').click();await byName(page,'Close Studio').click();
    await byName(page,'↶ Full room').click();await settled();
    const windowCat=byName(page,'Explore Window cat');
    if(touch)await windowCat.tap();else await windowCat.click();
    await settled();
    const bench=await page.locator('[data-node="tabby"]').evaluate(el=>el.getScreenCTM().a);
    await byName(page,'↶ Full room').click();await settled();
    const hearthCat=byName(page,'Explore Hearth cat');
    if(touch)await hearthCat.tap();else await hearthCat.click();
    await settled();assert.equal(await page.locator('output').innerText(),'Hearth cat');
    if(device!=='desktop')await shot('cat');
    const cat=await page.locator('[data-node="ginger"]').boundingBox();
    const stage=await page.locator('svg[aria-label^="A sunset"]').boundingBox();
    assert.ok(cat.x>=stage.x-2&&cat.x+cat.width<=stage.x+stage.width+2);
    await byName(page,'Window cat').click();
    await byName(page,'Previous view').click();assert.equal(await page.locator('output').innerText(),'Hearth cat');
    await byName(page,'↶ Full room').click();await settled();
    const base=await page.locator('[data-node="tabby"]').evaluate(el=>el.getScreenCTM().a);assert.ok(bench>base*1.8);
    await page.emulateMedia({reducedMotion:'reduce'});
    await byName(page,'Explore Window cat').focus();await page.keyboard.press('Space');
    assert.equal(await page.locator('output').innerText(),'Window cat');
    assert.equal(await page.locator('svg[aria-label^="A sunset"] > g').evaluate(el=>getComputedStyle(el).transitionDuration),'0s');
    await page.keyboard.press('Escape');assert.equal(await page.locator('output').innerText(),'Full room');
    await byName(page,'Explore Keepsake drawer').focus();await page.keyboard.press('Enter');
    await page.waitForFunction(()=>document.querySelector('[data-front]').getAttribute('transform')==='translate(61 31)');
    await page.reload({waitUntil:'networkidle'});assert.equal(await page.locator('output').innerText(),'Full room');
    assert.equal(await page.locator('image[href$="cosmos.webp"]').count(),1);
    assert.equal(await page.locator('[data-node="chair"]').count(),1);
    assert.equal(await page.getByRole('link',{name:'← Memory Books'}).getAttribute('href'),'/memory-books');
    assert.deepEqual(errors,[]);assert.deepEqual(privateRequests,[]);
    return {device,width,height,engine:browser.version(),sample,texturesRequested:requests.size,pageErrors:errors.length,privateRequests:privateRequests.length,checks:'drawer travel, close, chair hide/restore, independent combinations, focused cats, camera history, keyboard, reduced motion, refresh, collection link, overflow'};
  } finally {await browser.close()}
}
(async()=>{
  await fs.mkdir(output,{recursive:true});
  const results=[];
  for(const test of [[chromium,'desktop',1440,960,false],[chromium,'tablet',820,1180,true],[chromium,'phone',390,844,true]]){
    const result=await check(...test);results.push(result);console.log(result);
  }
  // Report a host launch failure separately from a failed interface check.
  try {
    results.push(await check(webkit,'webkit-phone',390,844,true));
  } catch (error) {
    if (process.platform!=='win32' || !String(error).includes('exitCode=3236495362')) throw error;
    results.push({device:'webkit-phone',status:'blocked before navigation',processExit:'0xC0E90002'});
  }
  await fs.writeFile(output+'/browser.json',JSON.stringify(results,null,2)+'\n');
  if(results.some(result=>result.status)) throw Error('Browser verification incomplete. See browser.json.');
})().catch(error=>{console.error(error);process.exitCode=1});
