// Isolated guest session, exercising pointer capture, actual browser touch scrolling and history.
const {chromium}=require(process.env.STUDY_PLAYWRIGHT || 'playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const url=new URL('/memory-books',process.env.STUDY_URL || 'http://127.0.0.1:3172');
assert.ok(['localhost','127.0.0.1'].includes(url.hostname));
async function run(browser){
  const page=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true,reducedMotion:'no-preference'});
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  const canvas=page.locator('[data-current-page]');
  const button=name=>page.getByRole('button',{name,exact:true});
  const choose=name=>page.getByLabel('Stationery collection',{exact:true}).selectOption(name);
  const art=canvas.locator('[data-material=paper]');
  const strip=canvas.locator('[data-material=washi]');
  const grip=page.getByRole('slider',{name:'Tape length'});
  const center=async locator=>{
    const b=await locator.boundingBox();
    return [b.x+b.width/2,b.y+b.height/2];
  };
  const snap=async name=>{
    if(process.env.STUDY_SHOTS)await page.screenshot({path:path.join(process.env.STUDY_SHOTS,name+'.jpg')});
  };
  const pickup=async (name,x,y)=>{
    await page.mouse.move(...await center(button('Add '+name)));
    await page.mouse.down();
    await page.mouse.move(x,y,{steps:8});
  };
  const finger=await page.context().newCDPSession(page);
  async function swipe(from,to){
    const touch=(type,x,y)=>finger.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
    await touch('touchStart',...from);
    for(let i=1;i<=10;i++)await touch('touchMove',...from.map((n,k)=>n+(to[k]-n)*i/10));
    await touch('touchEnd');
  }
  try {
    await page.goto(url.href);
    for(const label of ['＋ Create a book','Open my book','Creative Studio','Next spread'])await button(label).click();
    await button('Add Alpine').waitFor();
    const [x,y]=await center(canvas);
    await pickup('Alpine',x,y);
    const preview=page.locator('body > [data-material=paper]');
    await preview.waitFor();
    await preview.evaluate(el=>Promise.all(el.getAnimations({subtree:true}).map(a=>a.finished)));
    assert.match(await preview.locator('[role=img]>span').evaluate(el=>getComputedStyle(el).clipPath),/polygon/);
    assert.match(await preview.locator('[role=img]').evaluate(el=>getComputedStyle(el).filter),/drop-shadow/);
    await snap('peel');
    await page.keyboard.press('Escape');
    await page.mouse.up();
    assert.equal(await art.count(),0);
    assert.equal(await preview.count(),0);
    await pickup('Alpine',x,y);
    await page.mouse.up();
    await art.waitFor();
    assert.equal(await art.count(),1);
    await page.waitForFunction(()=>document.querySelector('[data-object][data-material=paper]')?.getAnimations({subtree:true}).length===0);
    assert.equal(await art.locator('[role=img]>span').evaluate(el=>getComputedStyle(el).clipPath),'none');
    await choose('Washi Tape');
    await button('Add Olive vine').click();
    await grip.waitFor();
    const length=()=>grip.evaluate(el=>parseFloat(el.parentElement.style.width));
    const original=await length();
    const [gx,gy]=await center(grip);
    await page.mouse.move(gx,gy);
    await page.mouse.down();
    await page.mouse.move(gx+84,gy-8,{steps:10});
    await page.waitForFunction(()=>parseFloat(document.querySelector('[data-drag=pull]')?.style.width)>34);
    await snap('pull');
    await page.keyboard.press('Escape');
    await page.mouse.up();
    assert.equal(await length(),original);
    await page.evaluate(()=>{
      window.stationeryAnimations=[];
      document.addEventListener('animationstart',event=>{
        if(event.target.closest('[data-material=washi]'))window.stationeryAnimations.push(event.pseudoElement);
      });
    });
    await page.mouse.move(gx,gy);
    await page.mouse.down();
    await page.mouse.move(gx+75,gy-6,{steps:8});
    await page.mouse.up();
    const changed=await length();
    assert.ok(changed>original+5);
    await page.waitForFunction(()=>window.stationeryAnimations.includes('::after'));
    await button('Undo').click();
    assert.equal(await length(),original);
    await button('Redo').click();
    assert.equal(await length(),changed);
    await grip.press('ArrowLeft');
    assert.ok(Math.abs(await length()-changed+1)<.01);
    await snap('tape');
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.setViewportSize({width:390,height:844});
    await button('Decorate').tap();
    await choose('The Post Office');
    const start=await center(button('Add Letter'));
    await swipe(start,[start[0]-125,start[1]]);
    assert.equal(await art.count(),1);
    assert.ok(await button('Add Letter').evaluate(el=>el.parentElement.parentElement.scrollLeft)>0);
    await choose('Washi Tape');
    await swipe(await center(button('Add Midnight')),await center(canvas));
    assert.equal(await strip.count(),2);
    await grip.waitFor();
    const origin=await center(grip);
    await swipe(origin,[origin[0]-40,origin[1]]);
    assert.ok(await length()<31);
    assert.equal(await strip.last().evaluate(el=>el.getAnimations({subtree:true}).length),0);
    await snap('phone-tape');
    assert.deepEqual(errors,[]);
    console.log('Peel, escape, tear, undo, redo, keyboard, swipe, touch placement and reduced motion passed');
  } catch(error) {await snap('motion-failure');throw error;}
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.STUDY_CHROME});
  try {await run(browser);} finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
