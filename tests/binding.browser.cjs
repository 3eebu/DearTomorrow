// Use the same local Chrome and isolated guest profile setup as study.browser.cjs.
const {chromium}=require(process.env.STUDY_PLAYWRIGHT||'playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const url=new URL('/memory-books',process.env.STUDY_URL||'http://127.0.0.1:3164');
assert.ok(['localhost','127.0.0.1'].includes(url.hostname));

async function check(browser) {
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  page.setDefaultTimeout(6500);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  const button=name=>page.getByRole('button',{name,exact:true});
  const click=name=>button(name).click();
  const field=name=>['Spine lettering','Ornament','Border'].includes(name)
    ?page.getByRole('combobox',{name,exact:true}):page.getByLabel(name,{exact:true});
  const front=page.locator('[data-new-cover] [data-back=false]');
  const snap=async name=>{
    if(!process.env.STUDY_SHOTS)return;
    await page.waitForTimeout(600);
    await page.screenshot({path:path.join(process.env.STUDY_SHOTS,name+'.jpg'),quality:92});
  };
  await page.goto(url.href);
  await click('＋ Create a book');
  await field('Book title').fill('The Quiet Hours');
  await click('Design cover');
  await click('Midnight');
  await click('Art');
  await click('Moonrise');
  await front.waitFor({state:'attached'});
  assert.equal(await front.getAttribute('data-art'),'moon');
  await snap('moon');
  const box=await front.boundingBox();
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width*.85,box.y+box.height/2,{steps:8});
  await page.mouse.up();
  await page.waitForFunction(()=>document.querySelector('[aria-label="View front"]').ariaPressed==='false');
  await click('View front');
  await click('Spine');
  await field('Spine title').fill('Evenings');
  await field('Spine lettering').selectOption('silver');
  await field('Ornament').selectOption('leaves');
  await field('Spine colour').fill('#631e33');
  await snap('spine');
  assert.equal(await page.locator('[data-vertical=false][data-ink=silver][data-ornament=leaves]').innerText(),'Evenings');
  await click('Trim');
  await field('Brass clasp').check();
  await field('Back-cover inscription').fill('For the two who watched the moon.');
  assert.equal(await button('View back').getAttribute('aria-pressed'),'true');
  await snap('back');
  await click('Art');
  await click('Initials');
  await field('Monogram').fill('S & A');
  assert.match(await front.innerText(),/S & A/);
  await field('Border').selectOption('double');
  await snap('initials');
  await field('Choose cover photo').setInputFiles(path.join(__dirname,'fixtures','book-photo.png'));
  await button('Replace photo').waitFor();
  await field('Vertical').press('ArrowRight');
  await field('Zoom').press('ArrowRight');
  await snap('photo');
  await click('Done');
  assert.equal(await front.getAttribute('data-art'),'photo');
  await click('Open my book');
  await field('Write a memory on page 1').click();
  await field('Write a memory on page 1').fill('A quiet evening.');
  await page.getByRole('status').filter({hasText:'Saved on this device'}).waitFor();
  assert.equal(await field('Write a memory on page 1').inputValue(),'A quiet evening.');
  await click('Back to library');
  await page.reload();
  await click('Simple library');
  await field('Options for The Quiet Hours').click();
  await click('Cover Studio');
  await click('Design binding');
  await click('Art');
  assert.equal(await field('Vertical').inputValue(),'51');
  assert.equal(await field('Zoom').inputValue(),'1.15');
  await click('Moonrise');
  await click('← Cancel changes');
  await click('Design binding');
  assert.equal(await front.getAttribute('data-art'),'photo');
  await click('Art');
  await click('Moonrise');
  await click('Save binding');
  await page.getByRole('status').filter({hasText:'Saved on this device'}).waitFor();
  await click('← Library');
  await page.reload();
  await field('Options for The Quiet Hours').click();
  await click('Cover Studio');
  await click('Design binding');
  assert.equal(await front.getAttribute('data-art'),'moon');
  await click('Spine');
  assert.equal(await field('Spine title').inputValue(),'Evenings');
  await click('← Cancel changes');
  await click('← Library');
  await click('← Return to study');
  await click('Continue editing');
  assert.equal(await field('Write a memory on page 1').inputValue(),'A quiet evening.');
  await click('Back to library');
  console.log('Preview, dragging, photo upload, reload, cancel, rebind and page preservation passed');
  await page.emulateMedia({reducedMotion:'reduce'});
  await click('＋ Create a book');
  await click('Design cover');
  for(const [width,height] of [[1280,720],[1024,768],[768,1024],[390,844],[320,640]]) {
    await page.setViewportSize({width,height});
    for(const tab of ['Cover','Art','Spine','Trim','Paper','Size']) {
      await click(tab);
      if(tab==='Art')await click('Moonrise');
      if(tab==='Art'||tab==='Spine')await snap(tab+width);
      const fits=await page.locator('#new-adventure').evaluate(el=>({
        page:document.documentElement.scrollWidth<=innerWidth,
        form:[...el.querySelectorAll('button,select,input,textarea')].every(control=>{
          const rect=control.getBoundingClientRect(),bounds=el.getBoundingClientRect();
          return !rect.width||(rect.left>=bounds.left-1&&rect.right<=bounds.right+1);
        }),
        animation:el.parentElement.getAnimations({subtree:true}).length
      }));
      assert.deepEqual(fits,{page:true,form:true,animation:0},width+' '+tab+JSON.stringify(fits));
    }
  }
  await click('Done');
  await button('Open my book').waitFor();
  assert.deepEqual(errors,[]);
  console.log('All six panels fit desktop, tablet and mobile with reduced motion');
}
chromium.launch({executablePath:process.env.STUDY_CHROME}).then(async browser=>{
  try {await check(browser);} finally {await browser.close();}
}).catch(error=>{console.error(error);process.exitCode=1;});
