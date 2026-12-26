// Check the actual desk in an isolated local guest profile.
const {chromium}=require(process.env.STUDY_PLAYWRIGHT || 'playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const url=new URL('/memory-books',process.env.STUDY_URL || 'http://127.0.0.1:3172');
assert.ok(['localhost','127.0.0.1'].includes(url.hostname));

async function run(browser){
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce',hasTouch:true});
  page.setDefaultTimeout(10000);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  const button=name=>page.getByRole('button',{name,exact:true});
  const click=name=>button(name).click();
  const canvas=page.locator('[data-current-page]');
  const snap=async name=>{
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    if(process.env.STUDY_SHOTS)await page.screenshot({path:path.join(process.env.STUDY_SHOTS,name+'.jpg')});
  };
  try {
    await page.goto(url.href);
    await click('＋ Create a book');
    await page.getByLabel('Book title',{exact:true}).fill('Our summer in the hills');
    await click('Open my book');
    await click('Creative Studio');
    await button('Add daisy').waitFor();
    await snap('first');
    await click('Next spread');
    await click('＋ Add a page');
    assert.equal(await canvas.getAttribute('data-current-page'),'3');
    await click('Write');
    const rect=await canvas.boundingBox();
    await canvas.click({position:{x:rect.width*.12,y:rect.height*.2}});
    const writing=page.getByLabel('Edit writing on page');
    await writing.fill('We missed the turn.\nYou turned up the radio.\nI still love that song.');
    await writing.press('Tab');
    await click('Style');
    await click('Book');
    await click('Handwriting');
    await click('Mulberry');
    await page.evaluate(()=>document.fonts.ready);
    assert.ok(await canvas.locator('[data-writing]').evaluate(el=>
      getComputedStyle(el).fontFamily.includes('Caveat') && document.fonts.check('22px Caveat')));
    await snap('ink');
    await page.keyboard.press('Escape');
    assert.equal(await button('Style').getAttribute('aria-expanded'),'false');
    await click('Decorate');
    await click('Add daisy');
    const flower=canvas.locator('[data-object]').filter({has:page.getByRole('img',{name:'daisy'})});
    const before=await flower.boundingBox();
    await page.mouse.move(before.x+before.width/2,before.y+before.height/2);
    await page.mouse.down();
    await page.mouse.move(rect.x+rect.width*.81,rect.y+rect.height*.59,{steps:10});
    await page.mouse.up();
    const after=await flower.boundingBox();
    assert.ok(Math.abs(after.x-before.x)>20);
    await click('Undo');
    assert.ok(Math.abs((await flower.boundingBox()).x-before.x)<2);
    await click('Redo');
    await button('Add fern').dragTo(button('Edit page 2'),{targetPosition:{x:75,y:80}});
    assert.equal(await canvas.getAttribute('data-current-page'),'2');
    await canvas.getByRole('img',{name:'fern'}).waitFor();
    await click('Undo');
    await click('Photos');
    await page.locator('input[accept^="image/jpeg"]').last().setInputFiles(path.resolve('public/study/day.webp'));
    await canvas.locator('[data-object] img').first().waitFor();
    const image=canvas.locator('[data-object]').first();
    const photo=await image.boundingBox();
    await click('Frame');
    await click('Instant');
    await page.getByLabel('Caption',{exact:true}).fill('The way home');
    await click('Vintage');
    await snap('frames');
    assert.deepEqual(await image.boundingBox(),photo);
    await click('Tilt');
    await click('Tilt left');
    assert.match(await image.getAttribute('style'),/rotate\(-1deg\)/);
    await click('Straighten');
    await click('Tilt');
    assert.deepEqual(await image.boundingBox(),photo);
    const handle=await button('Rotate selected object').boundingBox();
    await page.mouse.move(handle.x+handle.width/2, handle.y+handle.height/2);
    await page.mouse.down();
    await page.mouse.move(photo.x+photo.width+24,photo.y+photo.height/2,{steps:6});
    assert.equal(await image.getAttribute('data-angle'),'90°');
    await page.mouse.up();
    assert.match(await image.getAttribute('style'),/rotate\(90deg\)/);
    await click('Undo');
    assert.deepEqual(await image.boundingBox(),photo);
    await page.mouse.move(photo.x+photo.width/2,photo.y+photo.height/2);
    await page.mouse.down();
    await page.mouse.move(photo.x+photo.width*.71,photo.y+photo.height*.6,{steps:8});
    await page.mouse.up();
    await click('Properties');
    await click('Close properties');
    await click('Decorate');
    await button('Add daisy').waitFor();
    const placed=await image.boundingBox();
    const active=await canvas.boundingBox();
    await click('Tape');
    await button('Add Honey').dragTo(canvas,{targetPosition:{x:placed.x-active.x+placed.width/2,y:placed.y-active.y}});
    await click('Arrange');
    await click('Send to back');
    assert.equal(await canvas.locator('[data-object]').first().locator('img').count(),0);
    await click('Bring forward');
    assert.equal(await canvas.locator('[data-object]').first().locator('img').count(),1);
    await click('Arrange');
    await click('Pressed flowers');
    await click('Edit page 3');
    await snap('spread');
    await click('Tape');
    await click('Add Honey');
    await click('Undo');
    await click('Stamps');
    await click('Add Love');
    await click('Undo');
    await click('Pressed flowers');
    await page.setViewportSize({width:390,height:844});
    await click('Decorate');
    for(const [width,height] of [[390,844],[320,640],[768,1024],[844,390]]) {
      await page.setViewportSize({width,height});
      await snap('studio-'+width);
      assert.equal(await page.locator('[data-spread=true]').count(),0);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      const bounds=await canvas.evaluate(el=>{
        const rect=el.getBoundingClientRect(),view=el.parentElement.parentElement.getBoundingClientRect();
        return [rect.left-view.left,view.right-rect.right,rect.top-view.top,view.bottom-rect.bottom];
      });
      console.log(width,bounds);
      assert.ok(bounds.every(v=>v>=0),'The full page fits the visible work area at '+width);
    }
    await page.setViewportSize({width:390,height:844});
    await click('Close collection');
    await click('Previous spread');
    assert.equal(await canvas.getAttribute('data-current-page'),'2');
    assert.match(await canvas.innerText(),/The way home/);
    const original=await canvas.boundingBox();
    await image.tap();
    assert.deepEqual(await canvas.boundingBox(),original);
    await button('Frame').tap();
    await snap('phone-frame');
    for(const width of [320,390,768]){
      await page.setViewportSize({width,height:844});
      const bar=page.locator('[data-context]');
      const bounds=await bar.boundingBox();
      assert.ok(bounds.x>=0 && bounds.x+bounds.width<=width && bounds.height<=52);
      assert.ok(await bar.evaluate(node=>[...node.querySelectorAll('button, [data-panel]')].every(child=>{
        const b=child.getBoundingClientRect();
        return b.left>=0 && b.top>=0 && b.right<=innerWidth && b.bottom<=innerHeight;
      })));
    }
    await page.setViewportSize({width:390,height:844});
    await click('Frame');
    await click('Next spread');
    await click('Back to writing');
    await click('Back to library');
    await page.reload();
    await click('Continue editing');
    await click('Creative Studio');
    await flower.waitFor();
    assert.match(await canvas.innerText(),/missed the turn/);
    assert.deepEqual(errors,[]);
    console.log('Spread, writing, photo, pressed flower, undo, redo, responsive layout and reload passed.');
  } catch(error) {await snap('failure');throw error;}
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.STUDY_CHROME});
  try {await run(browser);} finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
