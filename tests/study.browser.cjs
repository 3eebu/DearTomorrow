// Run against a local production build in an isolated guest profile.
const { chromium } = require(process.env.STUDY_PLAYWRIGHT || 'playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const url = new URL('/memory-books', process.env.STUDY_URL || 'http://127.0.0.1:3164');
assert.ok(['localhost','127.0.0.1'].includes(url.hostname));

async function run(browser) {
  const page = await browser.newPage({viewport:{width:1440,height:900}, timezoneId:'Asia/Karachi'});
  const errors = [];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',res=>{if(res.status()>=400) errors.push(res.url());});
  page.setDefaultTimeout(5000);
  const button = name=>page.getByRole('button',{name,exact:true});
  const click = name=>button(name).click();
  const close = ()=>page.keyboard.press('Escape');
  const fixed = hour=>page.clock.setFixedTime(new Date('2026-10-08T'+hour+':00:00+05:00'));
  const state = ()=>page.evaluate(()=>JSON.parse(localStorage.getItem('dear-tomorrow.study.1:guest')));
  const photo = path.join(__dirname,'fixtures','book-photo.png');
  const snap = async name=>{
    if(process.env.STUDY_SHOTS){
      await page.waitForTimeout(850);
      await page.screenshot({path:path.join(process.env.STUDY_SHOTS,'study-'+name+'.jpg'),quality:93});
    }
  };
  for(const [hour,phase] of [['06','Dawn'],['09','Morning'],['18','Dusk'],['22','Night'],['12','Noon']]){
    await fixed(hour);
    await page.goto(url.href);
    await click('Study settings');
    await page.getByText(new RegExp('^'+phase+' ·')).first().waitFor();
    await close();
    await snap(phase);
  }
  await button('Read an example').waitFor();
  assert.equal(await button('Continue editing').count(),0);
  await click('Room tips');
  await click('Open drawer');
  assert.equal(await button('Writing drawer').getAttribute('aria-expanded'),'true');
  await close();
  await click('Room tips');
  await close();
  assert.equal(await button('Room tips').getAttribute('aria-pressed'),'false');
  await click('Read an example');
  await click('← Library');
  await button('Read an example').waitFor();
  console.log('First visit, room tips, example and keyboard dismissal passed');
  for(const name of ['Hot tea','Change pot colour','Change cushion colour','Change blanket colour','Change picture','Read a surprise book']){
    await button(name).hover();
    assert.notEqual(await button(name).evaluate(el=>getComputedStyle(el).backgroundImage),'none',name);
  }
  for(const name of ['Left window','Middle window','Right window']){
    await click(name);
    assert.equal(await button(name).getAttribute('aria-pressed'),'true');
    if(name==='Middle window'){
      const sample='Every Little Thing About Us';
      const inspect='View '+sample+' on desk';
      await snap('open-window');
      await click(inspect);
      await snap('desk-close');
      await close();
      assert.equal(await button(inspect).evaluate(el=>document.activeElement===el),true);
      await button(inspect).press('Enter');
      await click('Open book ↗');
      assert.equal(await button('At the desk').getAttribute('aria-pressed'),'true');
      await button('Close book').waitFor();
      await snap('reading');
      assert.ok((await button('Next →').boundingBox()).y < 860);
      await click('Next →');
      await click('Rainy Afternoon');
      await click('At the desk');
      await click('← Library');
      assert.equal(await button(name).getAttribute('aria-pressed'),'true');
      await click(inspect);
      await click('Return to shelf');
      await page.reload();
      await button('Choose a book from the shelf').waitFor();
      await click(sample);
      await click('Bring to desk');
      await button(inspect).waitFor();
      assert.equal(await button(sample).count(),0);
      console.log('Zoom, same open window, reading, focus and sample round trip passed');
    }
    await click(name);
  }
  for(const name of ['Left curtain','Right curtain']) await click(name);
  await snap('closed');
  assert.deepEqual((await state()).curtains,[1,1]);
  await page.reload();
  await button('Desk lamp').waitFor();
  for(const name of ['Left curtain','Right curtain'])await click(name);
  await click('Desk lamp');
  assert.equal((await state()).lamp,false);
  await page.getByRole('slider').press('End');
  assert.equal((await state()).aim,100);
  await close();
  for(const [target,dx] of [['Left curtain',270],['Desk lamp',-60]]){
    const rect=await button(target).boundingBox();
    const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x+dx,y,{steps:8});
    await page.mouse.up();
  }
  assert.ok((await state()).aim<100);
  const amount=(await state()).curtains[0];
  assert.ok(amount>.2&&amount<1);
  await click('Study settings');
  await click('Open curtains');
  await page.context().grantPermissions(['geolocation']);
  await page.context().setGeolocation({latitude:31.5,longitude:74.3});
  await click('Match local sunlight');
  await click('Use clock only');
  await close();
  console.log('Local phases, optional location, props, windows, curtains, lamp and drag passed');
  const slots=['Top left drawer','Middle left drawer','Bottom left drawer','Writing drawer',
    'Top right drawer','Middle right drawer','Bottom right drawer','Window seat drawer','Left cabinet','Right cabinet'];
  for(const [i,name] of slots.entries()){
    await click(name);
    assert.equal(await button(name).getAttribute('aria-expanded'),'true',name);
    await click('Add note');
    await page.getByLabel('Your note').fill('Note '+i);
    await click('Keep note');
    if(i===8)await snap('cabinet');
    await close();
  }
  assert.equal((await state()).items.length,10);
  await page.reload();
  for(const [i,name] of slots.entries()){
    await click(name);
    await page.getByRole('button',{name:new RegExp('Note '+i)}).click();
    await page.getByText('Note '+i,{exact:true}).waitFor();
    await close();
  }
  await click('Writing drawer');
  await page.getByLabel('Add photo').setInputFiles(photo);
  await page.getByRole('button',{name:/Photograph/}).click();
  await page.getByRole('img',{name:'Stored photo'}).waitFor();
  await close();
  await click('Change picture');
  await page.getByLabel('Choose photo').setInputFiles(photo);
  await button('Restore lighthouse').waitFor();
  await close();
  console.log('All eight drawers, both cabinet doors, notes, photos and reload passed');
  await click('Top left drawer');
  await click('New book');
  await page.getByLabel('Book title',{exact:true}).fill('Trip to the lake');
  await click('Continue ↗');
  await click('Continue ↗');
  await click('Create & edit my book ↗');
  await page.getByRole('status').filter({hasText:'Saved on this device'}).waitFor();
  await click('Page 2');
  await click('Back to library');
  await page.reload();
  const dock=page.locator('#study-actions');
  await dock.getByRole('heading',{name:'Trip to the lake'}).waitFor();
  await dock.getByText(/Top left drawer · 2 pages · Saved on this device/).waitFor();
  await click('Continue editing');
  assert.equal(await button('Page 2').getAttribute('aria-current'),'page');
  await click('Back to library');
  await click('Continue reading');
  await click('Next →');
  await page.getByText('Page 2 of 2',{exact:true}).waitFor();
  await page.waitForFunction(id=>JSON.parse(localStorage.getItem('dt-reading:'+id))?.last,(await state()).lastBook);
  await click('← Library');
  await page.reload();
  await click('Continue reading');
  await page.getByText('Page 2 of 2',{exact:true}).waitFor();
  await click('← Library');
  await click('Bookshelf');
  await click('See all my books (1) →');
  await button('Read Trip to the lake').waitFor();
  await page.getByLabel('Options for Trip to the lake').click();
  await click('Archive');
  await click('← Return to study');
  await dock.getByText('Your past books are in the archive.').waitFor();
  assert.equal(await button('Continue editing').count(),0);
  await click('Simple library');
  await page.getByLabel('Options for Trip to the lake').click();
  await click('Restore');
  await click('← Return to study');
  await click('View Every Little Thing About Us on desk');
  await click('Open book ↗');
  await click('← Library');
  await dock.getByRole('heading',{name:'Trip to the lake'}).waitFor();
  console.log('Editing, reading and shelf shortcuts preserve the last book and its drawer across reloads');
  await click('Top left drawer');
  await page.getByRole('button',{name:/Trip to the lake.*↗/}).click();
  await page.getByLabel('Keep this book in').selectOption('cupboard2');
  await click('Show right cabinet');
  await snap('stored');
  await close();
  await click('Bookshelf');
  await page.getByLabel('Move a book here').selectOption({index:1});
  await close();
  await click('Trip to the lake');
  await page.getByLabel('Spine inscription').fill('Our lake');
  await click('moon spine');
  await click('Read');
  await click('← Library');
  await click('Simple library');
  await page.reload();
  await button('Read Trip to the lake').waitFor();
  await click('← Return to study');
  await button('Trip to the lake').waitFor();
  assert.equal(await button('Trip to the lake').innerText(),'Our lake');
  console.log('Book creation, storage moves, reading and simple library passed');
  await click('Trip to the lake');
  await click('Bring to desk');
  await page.reload();
  await click('View Trip to the lake on desk');
  await snap('real-cover');
  await click('Open book ↗');
  await button('At the desk').waitFor();
  await click('← Library');
  await click('View Trip to the lake on desk');
  await click('Edit book');
  await click('Back to library');
  await click('＋ Create a book');
  await page.getByLabel('Book title',{exact:true}).fill('Sunsets in October');
  await click('Continue ↗');
  await click('Continue ↗');
  await click('Create & edit my book ↗');
  await page.getByRole('status').filter({hasText:'Saved on this device'}).waitFor();
  await click('Back to library');
  await button('View Sunsets in October on desk').waitFor();
  await click('Trip to the lake');
  await click('Bring to desk');
  await button('Sunsets in October').waitFor();
  await dock.getByRole('heading',{name:'Trip to the lake'}).waitFor();
  assert.equal(await button('Trip to the lake').count(),0);
  await click('View Trip to the lake on desk');
  await click('Return to shelf');
  await page.reload();
  await button('Choose a book from the shelf').waitFor();
  await button('Sunsets in October').waitFor();
  assert.equal(await button('Trip to the lake').innerText(),'Our lake');
  await click('Sunsets in October');
  await click('Bring to desk');
  console.log('Two real books, swap, return, reload, spine and editing passed');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(()=>document.querySelector('main').getAnimations({subtree:true}).length===0,null,{timeout:350});
  for(const [width,height] of [[1920,1080],[1280,720],[1024,768],[768,1024],[844,390],[320,640],[390,844]]){
    await page.setViewportSize({width,height});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width));
    assert.equal(await page.evaluate(()=>document.querySelector('main').getAnimations({subtree:true}).length),0);
    if(width===390){
      await click('Desk');
      await click('Room tips');
      await button('Look inside').waitFor();
      await click('Shelves');
      await button('Browse shelf').waitFor();
      assert.equal(await button('Look inside').isVisible(),false);
      await click('Browse shelf');
      await close();
      await click('Desk');
      await snap('mobile');
      await click('View Sunsets in October on desk');
      await snap('mobile-zoom');
      assert.equal(await page.evaluate(()=>document.querySelector('main').getAnimations({subtree:true}).length),0);
      await click('Open book ↗');
      await button('At the desk').waitFor();
      await snap('mobile-read');
      await click('← Library');
      await click('View Sunsets in October on desk');
      await click('Return to shelf');
      await click('Trip to the lake');
      await click('Bring to desk');
      await click('View Trip to the lake on desk');
      await click('← Back to room');
      await click('Shelves');
      await click('Right cabinet');
      await close();
      await snap('shelves');
      await click('Window');
      await click('Middle window');
      await click('Window seat drawer');
      await close();
      await click('Desk');
      await button('Top left drawer').press('Enter');
      await button('Add note').waitFor();
      await close();
    }
  }
  assert.deepEqual(errors,[]);
  console.log('Responsive layout, reduced motion, mobile navigation and keyboard passed');
}
chromium.launch({executablePath:process.env.STUDY_CHROME}).then(async browser=>{
  try {await run(browser);} finally {await browser.close();}
}).catch(error=>{console.error(error);process.exitCode=1;});
