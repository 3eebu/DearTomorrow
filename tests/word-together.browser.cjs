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
      if (process.env.WORD_WIDTH && width !== Number(process.env.WORD_WIDTH)) continue;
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
      const sent = [];
      function monitor(p) {
        p.on('websocket', socket => socket.on('framesent', ({payload}) => {
          // Realtime v2 frames board broadcasts as a binary header followed by JSON.
          if (typeof payload !== 'string') {
            if (payload[0] !== 3 || payload[6] !== 1) return;
            const eventStart = 7 + payload[1] + payload[2] + payload[3];
            const eventEnd = eventStart + payload[4];
            if (payload.toString('utf8',eventStart,eventEnd) === 'board') {
              sent.push(JSON.parse(payload.toString('utf8',eventEnd+payload[5])));
            }
            return;
          }
          const data = JSON.parse(payload);
          const message = Array.isArray(data) ? data[4] : data.payload;
          if (message?.event === 'track' || message?.event === 'board') sent.push(message.payload);
        }));
      }
      await page.reload();
      await page.waitForLoadState('networkidle');
      monitor(page);
      await click(btn('Two devices'));
      await shot('options');
      await click(btn('Generate code'));
      const code = await page.locator('.wt-code strong').innerText();
      assert.match(code,/^[A-Z2-9]{8}$/);
      assert.ok(await btn('Start game').isDisabled());

      async function join(code) {
        const guest = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
        guest.on('pageerror',e=>errors.push(e.message));
        monitor(guest);
        await guest.goto(url+'/games/wordle-together');
        await guest.waitForLoadState('networkidle');
        await guest.getByText('Two devices',{exact:true}).tap();
        await guest.getByRole('button',{name:'Join party'}).tap();
        await guest.getByPlaceholder('Enter code').fill(code.toLowerCase());
        await guest.getByRole('button',{name:'Join party'}).tap();
        return guest;
      }
      const guest = await join(code);
      await guest.getByText(/Waiting for the host/).waitFor();
      await page.getByText(/Both players/).waitFor();
      await shot('lobby');
      assert.equal(await guest.locator('.wt-book').count(),0);
      assert.equal(await guest.getByText('Start game').count(),0);
      if (width===1440) {
        const extra = await join(code);
        await extra.getByText(/party is full/).waitFor();
        await extra.close();
        const missing = await join(code.slice(0,7)+(code.endsWith('A')?'B':'A'));
        await missing.getByText(/Party not found/).waitFor();
        await missing.getByText('Back to setup').click();
        await missing.getByText('Generate code').waitFor();
        await missing.close();
      }
      await click(btn('Start game'));
      for (const p of [page,guest]) {
        await p.locator('.wt-keys').waitFor();
        assert.equal(await p.locator('.wt-own .wt-row').count(),6);
        assert.equal(await p.locator('.wt-opponent .wt-row').count(),6);
      }
      const burst = async (p,keys) => p.evaluate(keys=>{
        for (const key of keys) window.dispatchEvent(new KeyboardEvent('keydown',{key,cancelable:true}));
      },keys);
      const entry = page.locator('.wt-own [data-active=true]');
      await burst(page,['a','b','Backspace','d','i','e','u']);
      await page.waitForFunction(()=>document.querySelector('.wt-own [data-active=true]')?.textContent==='adieu',null,{timeout:500});
      assert.equal(await guest.locator('.wt-opponent [data-mark]').count(),0);
      await page.keyboard.press('Enter');
      await guest.locator('.wt-opponent [data-mark]').nth(4).waitFor();
      const colours = l=>l.evaluateAll(tiles=>tiles.map(t=>t.dataset.mark));
      assert.deepEqual(await colours(page.locator('.wt-own [data-mark]')),await colours(guest.locator('.wt-opponent [data-mark]')));
      assert.equal((await guest.locator('.wt-opponent .wt-book').textContent()).trim(),'');
      await burst(page,'ab');
      await guest.keyboard.type('chord');
      await guest.keyboard.press('Enter');
      await page.locator('.wt-opponent [data-mark]').nth(4).waitFor();
      await burst(page,'ide');
      await page.waitForFunction(()=>document.querySelector('.wt-own [data-active=true]')?.textContent==='abide',null,{timeout:500});
      assert.equal(await entry.textContent(),'abide');
      await shot('duel');
      const keyboard = await page.locator('.wt-keys').boundingBox();
      assert.ok(keyboard.y+keyboard.height<=height,'Last keyboard row should be visible');
      assert.ok(sent.length>0);
      for(const state of sent) {
        assert.deepEqual(Object.keys(state).sort(),['host','id','peer','round','rows']);
        assert.ok(state.rows.every(row=>/^[012]{5}$/.test(row)));
      }
      const round = sent.find(state=>state.round).round;
      for(let i=0;i<5;i++) await page.keyboard.press('Backspace');
      await guess(answerFor(round));
      await page.getByText(/Waiting for your opponent/).waitFor();
      assert.equal(await guest.locator('.wt-answer').count(),0);
      await guest.keyboard.type(answerFor(round));
      await guest.keyboard.press('Enter');
      await btn('Play again').waitFor();
      await guest.locator('.wt-answer').waitFor();
      assert.equal(await page.locator('.wt-answer').textContent(),answerFor(round));
      assert.equal(await guest.locator('.wt-answer').textContent(),answerFor(round));
      await click(btn('Play again'));
      try {
        await page.locator('.wt-keys').waitFor();
        await guest.locator('.wt-keys').waitFor({timeout:10000});
      } catch (error) {
        console.error('Rematch',width,await page.locator('.wt-play').innerText(),await guest.locator('.wt-play').innerText(),
          sent.map(s=>[s.host,s.rows.length,s.round===round]));
        throw error;
      }
      assert.equal(await guest.locator('.wt-book [data-mark]').count(),0);
      assert.equal(await page.locator('.wt-book [data-mark]').count(),0);
      await guest.getByRole('button',{name:'Leave party'}).tap();
      await guest.getByText('Generate code').waitFor({timeout:3000});
      try {
        await page.getByText(/Opponent disconnected|Opponent left/).waitFor();
      } catch (error) {
        console.error('After leave',width,await page.locator('.wt-play').innerText(),errors);
        throw error;
      }
      await click(btn('Leave party'));
      await btn('Generate code').waitFor();
      await guest.close();
      await page.close();
      console.log(width+'px: library, private turns, rematch, separate browsers passed');
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
