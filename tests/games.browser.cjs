const assert = require('node:assert/strict');
const {chromium} = require(process.env.JOURNEY_PLAYWRIGHT || 'playwright');
const path = require('node:path');
const fs = require('node:fs/promises');
const url = process.env.GAMES_URL || 'http://127.0.0.1:3234';

async function run() {
  const browser = await chromium.launch({executablePath:process.env.JOURNEY_CHROMIUM});
  const errors = [];
  try {
    for(const width of [1440, 1061, 820, 390, 320]) {
      const touch = width<1061;
      const page = await browser.newPage({viewport:{width,height:width>820?960:844},
        hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
      page.setDefaultTimeout(7500);
      page.on('pageerror', e=>errors.push(e.message));
      const button = name=>page.getByRole('button',{name,exact:true});
      const activate = locator=>touch?locator.tap():locator.press('Enter');
      const fits = async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      async function shot(name) {
        if (!process.env.GAMES_SHOTS) return;
        await fs.mkdir(process.env.GAMES_SHOTS,{recursive:true});
        await page.evaluate(()=>document.fonts.ready);
        await page.screenshot({path:path.join(process.env.GAMES_SHOTS,name+'-'+width+'.png'),fullPage:name!=='menu',animations:'disabled'});
      }

      await page.goto(url+'/');
      await page.waitForFunction(()=>document.querySelector('.dt-global-header')?.style.getPropertyValue('--paper-opacity'));
      const name = "Hadu's Arcade";
      assert.equal(await page.locator('#keepsakes a[href="/games"] strong').textContent(), name);
      if(touch)await activate(button('Menu'));
      else await activate(button('Keepsakes'));
      const link = page.getByRole('navigation',{name:'Primary navigation'}).getByRole('link',{name,exact:true});
      await link.waitFor({state:'visible'});
      if(width===390||width===1440)await shot('menu');
      await activate(link);
      await page.waitForURL('**/games');
      await page.getByRole('heading',{name,exact:true}).waitFor();
      await page.waitForFunction(title=>document.title===title,name+' — Dear Tomorrow');
      assert.equal(await page.getByRole('table').count(),0);
      await fits();
      await shot('games');
      const melon=page.getByRole('link',{name:/Watermelon Game/});
      assert.equal(await melon.getAttribute('href'),'/games/watermelon');
      const mode=page.getByLabel('Play mode');
      await mode.selectOption('Together');
      assert.equal(await melon.getAttribute('href'),'/games/watermelon?mode=together');
      await mode.selectOption('Solo');
      assert.equal(await melon.getAttribute('href'),'/games/watermelon');
      await activate(button('Leaderboards'));
      assert.equal(await melon.count(),0);
      await page.getByLabel('Choose a game').selectOption('watermelon');
      await shot('rankings');
      await activate(button('View an example'));
      const game=page.getByLabel('Choose a game');
      await game.waitFor();
      await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='Choose a game');
      const rows=page.locator('tbody tr');
      assert.equal(await rows.count(),7);
      await activate(button('Couples'));
      assert.equal(await rows.count(),2);
      assert.match(await rows.first().textContent(),/Biscuit & Chai450/);
      await game.selectOption('b');
      assert.match(await rows.first().textContent(),/Clover & Maple175/);
      await fits();
      await shot('couples');
      await activate(button('Regional'));
      const region=page.getByLabel('Region',{exact:true});
      await region.selectOption('Pakistan');
      assert.equal(await rows.count(),3);
      await fits();
      await shot('regional');
      await activate(button('Games'));
      assert.equal(await mode.inputValue(),'Solo');
      await activate(button('Leaderboards'));
      assert.equal(await region.inputValue(),'Pakistan');
      await activate(button('Worldwide'));
      await game.selectOption('');
      assert.equal(await rows.count(),7);
      await activate(button('Close example'));
      await page.getByText('No scores yet').waitFor();
      assert.equal(await page.getByRole('table').count(),0);
      await fits();
      await page.close();
      console.log('Games and leaderboard example passed at '+width+'px');
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
