// Fictional guest journeys on a local build. No account or external city service.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const {chromium} = require(process.env.JOURNEY_PLAYWRIGHT || 'playwright');
const url = new URL('/journey-letters',process.env.JOURNEY_URL || 'http://127.0.0.1:3002');
assert.ok(['127.0.0.1','localhost'].includes(url.hostname));
const shots = process.env.JOURNEY_SHOTS;

async function run(browser,width,height) {
  const phone=width<600;
  const pauseManually=width===820;
  const page=await browser.newPage({viewport:{width,height},hasTouch:phone,isMobile:phone,
    timezoneId:'Asia/Kathmandu',reducedMotion:phone?'reduce':'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(15000);
  const field=name=>page.getByLabel(name,{exact:true});
  const btn=name=>page.getByRole('button',{name,exact:true});
  const press=target=>phone?target.tap():target.click();
  const choose=async(label,name)=>{
    await field(label).fill(name.split(',')[0]);
    const entry=page.getByRole('option',{name,exact:true});
    await entry.waitFor();
    if(phone) await entry.tap();
    else await field(label).press('Enter');
  };
  const capture=async name=>{
    await page.evaluate(()=>document.fonts.ready);
    await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    if(!shots)return;
    await fs.mkdir(shots,{recursive:true});
    await page.mouse.move(1,1);
    await page.waitForTimeout(800);
    const file=path.join(shots,name+'-'+width+'.png');
    const bottom=await page.locator('.jp-stage').evaluate(el=>Math.ceil(el.getBoundingClientRect().bottom));
    await page.screenshot({path:file,clip:{x:0,y:0,width,height:bottom},fullPage:true});
  };
  await page.goto(url.href);
  if(pauseManually)await btn('Pause motion').click();
  await choose('Find a place','London, United Kingdom');
  await press(btn('Send a letter'));
  await page.locator('#jp-setup:focus').waitFor();
  if(pauseManually)assert.equal(await page.locator('.jp-stage').getAttribute('data-paused'),'true');
  assert.equal(await field('Arrival time zone').inputValue(),'Europe/London');
  await choose('Departure city name','Lahore, Pakistan');
  await field('Departure time').fill('2027-06-15T12:30');
  await field('Arrival time').fill('2027-06-15T17:30');
  await field('Journey name').fill('The long way home');
  await page.getByRole('textbox',{name:'Dedication (optional)'}).fill('For every mile between us.');
  await page.getByRole('textbox',{name:'Dedication (optional)'}).blur();
  await press(btn('Swap cities'));
  assert.equal(await field('Departure city name').inputValue(),'London, United Kingdom');
  assert.equal(await field('Arrival time zone').inputValue(),'Asia/Karachi');
  assert.equal(await field('Departure time').inputValue(),'2027-06-15T12:30');
  assert.match(await page.locator('.jp-facts').innerText(),/1h in flight/);
  await press(btn('Swap cities'));
  assert.match(await page.locator('.jp-facts').innerText(),/9h in flight/);
  await capture('boarding-pass');
  await press(btn('Review journey'));
  await page.locator('#jl-review:focus').waitFor();
  const options=page.locator('.jp-preview button');
  assert.equal(await options.count(),6);
  const plane=page.locator('.jl-plane');
  const origin=await plane.getAttribute('transform');
  await press(options.nth(3));
  await page.locator('.jp-preview li:nth-child(4) [aria-pressed=true]').waitFor();
  assert.match(await options.nth(3).innerText(),/Lahore · .*5:00 PM/);
  assert.match(await options.nth(3).innerText(),/London · .*1:00 PM/);
  await page.waitForFunction(initial=>document.querySelector('.jl-plane').getAttribute('transform')!==initial,origin);
  if(phone||pauseManually) {
    assert.equal(await page.locator('.jp-stage').evaluate(el=>el.getAnimations({subtree:true}).length),0);
    const steady=await plane.getAttribute('transform');
    await page.waitForTimeout(180);
    assert.equal(await plane.getAttribute('transform'),steady);
  }
  await capture('opening-preview');
  await options.last().focus();
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Edit details');
  await press(btn('Edit details'));
  await page.locator('#jp-setup:focus').waitFor();
  assert.equal(await page.getByRole('textbox',{name:'Dedication (optional)'}).inputValue(),'For every mile between us.');
  assert.equal(await field('Arrival city name').inputValue(),'London, United Kingdom');
  await field('Departure time zone').fill('America/New_York');
  await field('Departure time').fill('2027-03-14T02:15');
  await press(btn('Review journey'));
  await page.locator('#jp-error:focus').waitFor();
  assert.match(await page.locator('#jp-error[role=alert]').innerText(),/daylight-saving/);
  await field('Departure time').fill('2027-11-07T01:15');
  await field('Arrival time').fill('2027-11-07T13:15');
  await page.getByRole('combobox',{name:'Occurrence of the repeated hour'}).selectOption('later');
  assert.match(await page.locator('.jp-facts').innerText(),/7h in flight/);
  await field('Departure city name').fill('A'.repeat(90));
  await field('Arrival city name').fill('B'.repeat(90));
  await field('Journey name').fill('C'.repeat(100));
  await page.getByRole('textbox',{name:'Dedication (optional)'}).blur();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  await press(btn('Review journey'));
  await page.locator('#jl-review:focus').waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  await page.getByText(/Schematic route/).waitFor();
  if(pauseManually){
    await page.getByRole('button',{name:/Back to journeys/}).click();
    await btn('Resume motion').waitFor();
  }
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('Passed itinerary, clock comparison, time zones, long text and navigation at '+width+'px.');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.JOURNEY_CHROMIUM});
  try {
    for(const [width,height] of [[1440,900],[390,844],[320,740],[820,1100]]) await run(browser,width,height);
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
