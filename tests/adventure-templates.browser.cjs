// Local guest profiles. Each run creates an independent, unsynced library.
const {chromium}=require(process.env.STUDY_PLAYWRIGHT||'playwright');
const {adventures}=require('./load-book-model.cjs')('./adventure-templates');
const path=require('node:path');
const assert=require('node:assert/strict');
const url=new URL('/memory-books',process.env.STUDY_URL||'http://127.0.0.1:3172');
assert.ok(['localhost','127.0.0.1'].includes(url.hostname));

async function check(browser,width,height,index){
  const phone=width<500;
  const theme=adventures[index];
  const page=await browser.newPage({viewport:{width,height},hasTouch:phone,isMobile:phone,reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(7000);
  const button=name=>page.getByRole('button',{name,exact:true});
  const click=name=>button(name).click();
  const label=name=>page.getByLabel(name,{exact:true});
  async function snap(name){
    if(!process.env.STUDY_SHOTS)return;
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForTimeout(240);
    await page.screenshot({path:path.join(process.env.STUDY_SHOTS,'template-'+width+'-'+name+'.jpg'),quality:92});
  }
  await page.goto(url.href);
  if(index===3)await click('Simple library');
  await click('＋ Create a book');
  await button('Browse templates').waitFor();
  await snap('start');
  await click('Browse templates');
  await click(theme.occasion);
  await snap('gallery');
  const modal=page.getByRole('dialog',{name:'Book templates'});
  assert.ok(await modal.evaluate(d=>Array.from(d.querySelectorAll('.dt-sheet-scroll')).every(el=>el.scrollWidth<=el.clientWidth+1)));
  await click('Next sample spread');
  await modal.getByText('Pages 4–5 of 7').waitFor();
  await page.keyboard.press('Escape');
  await modal.waitFor({state:'hidden'});
  assert.equal(await label('Book title').inputValue(),'The Long Way Home');
  if(index===1)await label('Book title').fill('My birthday');
  if(index===1){
    await click('Browse templates');
    await click('Travel');
    await click('Use template');
    await click('Travel · 7 pages');
    await click('Start without a template');
    assert.equal(await label('Book title').inputValue(),'My birthday');
    assert.equal(await page.locator('[data-new-cover] [data-back=false]').getAttribute('data-art'),'valley');
  }
  await click('Browse templates');
  await click(theme.occasion);
  await click('Use template');
  const title=index===1?'My birthday':theme.title;
  assert.equal(await label('Book title').inputValue(),title);
  if(index===2)await click('Portrait');
  if(index===3)await click('Square');
  await snap('selected');
  await click('Open my book');
  const writing=label('Write a memory on page 1');
  await writing.waitFor();
  assert.equal(await writing.getAttribute('placeholder'),theme.leaves[0][1]);
  await writing.fill('This is our day.');
  await label('Choose photo for page 1').setInputFiles(path.resolve('public/study/day.webp'));
  await button('Adjust photo on page 1').waitFor();
  assert.equal(await writing.inputValue(),'This is our day.');
  await snap('opened');
  await click('Next page');
  await label('Write a memory on page 2').waitFor();
  await snap('spread');
  if(!await label('Write a memory on page 3').isVisible())await click('Next page');
  await label('Write a memory on page 3').fill('One more story.');
  await click('Next page');
  await label('Write a memory on page 4').fill('A fourth day.');
  await click('Read my book →');
  const position=n=>page.getByText('Page '+n+' of 7',{exact:true}).waitFor();
  await position(width<=700?'4':'4–5');
  // Crossing the breakpoint must not replace page 4 with the right page.
  await page.setViewportSize({width:width<=700?1100:390,height:844});
  await position(width<=700?'4–5':'4');
  await page.setViewportSize({width,height});
  await position(width<=700?'4':'4–5');
  await click('Next →');
  if(width<=700){await click('Next →');await click('Next →');}
  await position(width<=700?'7':'6–7');
  await snap('finish');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await click('Wrap as a gift');
  await label('Closing note (optional)').fill('Until the next trip.');
  await click('← Back to writing');
  assert.equal(await label('Write a memory on page 4').inputValue(),'A fourth day.');
  await click('Previous page');
  await label('Write a memory on page 3').focus();
  await click('Creative Studio');
  await page.locator('[data-current-page="3"]').waitFor();
  await click('Preview');
  await page.getByText('One more story.',{exact:true}).first().waitFor();
  await click('← Back to Studio');
  await click('Back to writing');
  await click('Back to library');
  await page.reload();
  if(index!==3)await click('Simple library');
  await label('Options for '+title).click();
  await click('Wrap as a gift');
  const download=page.waitForEvent('download');
  await click('Download wrapped book');
  const {book}=JSON.parse(require('node:fs').readFileSync(await (await download).path(),'utf8'));
  assert.equal(book.pages.length,7);
  assert.equal(book.gift.closing,'Until the next trip.');
  assert.equal(book.cover.design.illustration,theme.art);
  assert.ok(book.pages[0].elements.some(e=>e.assetId && book.assets[e.assetId]));
  assert.ok(book.pages[0].elements.some(e=>e.text==='This is our day.'));
  assert.ok(book.pages[2].elements.some(e=>e.text==='One more story.'));
  assert.ok(book.pages.every(p=>!p.deskGuide));
  assert.deepEqual(errors,[]);
  console.log(theme.occasion,'passed at',width);
  await page.close();
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.STUDY_CHROME});
  try {
    for(const [index,[w,h]] of [[1440,900],[390,844],[320,700],[768,1024],[1280,720]].entries())await check(browser,w,h,index);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
