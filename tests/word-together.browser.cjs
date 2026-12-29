const assert = require('node:assert/strict');
const {chromium} = require(process.env.JOURNEY_PLAYWRIGHT || 'playwright');
const {answerFor} = require('./load-book-model.cjs')('./word-together');
const path = require('node:path');
const fs = require('node:fs/promises');
const url = process.env.GAMES_URL || 'http://127.0.0.1:3234';

async function run() {
  const browser = await chromium.launch({executablePath:process.env.JOURNEY_CHROMIUM});
  const errors = [];
  try {
    for (const [width,height] of [[1440,900],[390,844],[320,640],[812,375]]) {
      const touch = width < 1000;
      const page = await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
        reducedMotion:touch?'reduce':'no-preference'});
      page.setDefaultTimeout(12000);
      page.on('pageerror',e=>errors.push(e.message));
      const btn = name=>page.getByRole('button',{name,exact:true});
      const click = locator=>touch?locator.tap():locator.click();
      async function shot(name) {
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
        if (!process.env.GAMES_SHOTS) return;
        await fs.mkdir(process.env.GAMES_SHOTS,{recursive:true});
        await page.evaluate(()=>document.fonts.ready);
        await page.screenshot({path:path.join(process.env.GAMES_SHOTS,'word-'+name+'-'+width+'.png'),animations:'disabled'});
      }
      async function guess(word) {
        await page.keyboard.type(word);
        await page.keyboard.press('Enter');
      }
      await page.goto(url+'/games');
      await page.waitForLoadState('networkidle');
      const card = page.getByRole('link',{name:/Wordle Together/});
      await shot('games');
      await page.getByLabel('Play mode').selectOption('Solo');
      await card.waitFor({state:'hidden'});
      await page.getByLabel('Play mode').selectOption('Together');
      await click(card);
      await btn('Start for Player 1').waitFor();
      await shot('setup');
      await click(btn('Start for Player 1'));
      await guess('zzzzz');
      await page.getByText(/Try another/).waitFor();
      for(let i=0;i<5;i++) await page.keyboard.press('Backspace');
      // These legal guesses are outside the secret pool.
      if(touch){
        for(const letter of 'adieu') await click(btn(letter));
        await click(btn('Guess'));
      } else await guess('adieu');
      await guess('adieu');
      await page.getByText(/already tried/).waitFor();
      for(let i=0;i<5;i++) await page.keyboard.press('Backspace');
      for (const word of ['chord','sloth','fling','wound','quips']) {
        if(await btn('Start for Player 2').isVisible()) break;
        if(word==='wound') await shot('playing');
        await guess(word);
      }
      await btn('Start for Player 2').waitFor();
      assert.equal(await page.locator('.wt-row').count(),0);
      await click(btn('Start for Player 2'));
      assert.equal(await page.locator('.wt-keys [data-mark]').count(),0);
      for(const word of ['adieu','chord','sloth','fling','wound','quips']) {
        if(await btn('Play again').isVisible())break;
        await guess(word);
      }
      await btn('Play again').waitFor();
      assert.match(await page.locator('.wt h2').textContent(),/tie|word wins/);
      await click(btn('Play again'));
      await page.getByText('Guess 1 of 6').waitFor();
      await page.reload();
      await page.waitForLoadState('networkidle');
      await click(btn('Two devices'));
      const code = await page.locator('.wt-code strong').innerText();
      await click(btn('Play this round'));
      await guess(answerFor(code));
      await page.getByText('You solved it!').waitFor();
      const guest = await browser.newPage();
      await guest.goto(url+'/games/wordle-together');
      await guest.waitForLoadState('networkidle');
      await guest.getByText('Two devices',{exact:true}).click();
      await guest.getByRole('textbox').fill(code);
      await guest.getByText('Join round').click();
      await guest.getByText('Round '+code,{exact:true}).waitFor();
      await guest.keyboard.type(answerFor(code));
      await guest.keyboard.press('Enter');
      await guest.getByText('You solved it!').waitFor();
      await guest.close();
      await page.close();
      console.log(width+'px: library, private turns, rematch, separate browsers passed');
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
