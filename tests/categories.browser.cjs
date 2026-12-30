const assert = require('node:assert/strict');
const {chromium} = require(process.env.JOURNEY_PLAYWRIGHT || 'playwright');
const path=require('node:path');
const url=process.env.GAMES_URL || 'http://127.0.0.1:3235';
const btn=(p,name)=>p.getByRole('button',{name,exact:true});
const click=(p,name)=>btn(p,name).click();
const shot=async(p,name)=>{
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),p.viewportSize().width);
  if(process.env.GAMES_SHOTS) await p.screenshot({path:path.join(process.env.GAMES_SHOTS,'np-'+name+'.png'),fullPage:true});
};
async function run(){
  const browser=await chromium.launch({executablePath:process.env.JOURNEY_CHROMIUM});
  const errors=[];
  try {
    async function open(width) {
      const p=await browser.newPage({viewport:{width,height:width>700?900:844},hasTouch:width<700,isMobile:width<700,reducedMotion:width<700?'reduce':'no-preference'});
      p.setDefaultTimeout(17000);
      p.on('pageerror',e=>errors.push(e.message));
      await p.goto(url+'/games');
      await p.waitForLoadState('networkidle');
      await shot(p,'arcade'+width);
      await p.getByRole('link',{name:/Name Place Animal Thing/}).click();
      await btn(p,'Create game').waitFor();
      await shot(p,'home'+width);
      return p;
    }
    const [h,g,s]=await Promise.all([open(1440),open(390),open(320)]);
    await click(s,'How to play');
    await click(s,'Got it');
    await click(s,'Sound on');
    await click(s,'Practise solo');
    await click(s,'1');
    await s.getByLabel('Custom category').fill('Hobbies');
    await click(s,'Add');
    await shot(s,'practice');
    await click(s,'Start practice');
    await s.locator('.np-clock').waitFor();
    await shot(s,'solo');
    const first=await s.locator('.np-clock b').textContent();
    for(const c of ['Name','Place','Animal','Thing','Hobbies']) await s.getByRole('textbox',{name:c,exact:true}).fill(first+'words');
    await click(s,'Submit answers');
    await s.getByText('Check your sheet').waitFor();
    await shot(s,'self');
    await s.getByRole('button',{name:/Submit score/}).click();
    await s.getByText('50 pts').waitFor();
    await click(s,'Play again');
    await s.locator('.np-clock').waitFor();
    assert.notEqual(await s.locator('.np-clock b').textContent(),first);
    console.log('Solo practice, custom categories, mobile layout and rematch passed');
    await click(h,'Create game');
    await h.getByLabel('Your nickname').fill('Poppy');
    await click(h,'1');
    await shot(h,'setup');
    await click(h,'Create room');
    const code=await h.locator('.np-code strong').textContent();
    assert.ok(await btn(h,'Start game').isDisabled());
    await click(g,'Join game');
    await g.getByLabel('Your nickname').fill('Maple');
    await g.getByLabel('Room code').fill(code.toLowerCase());
    await click(g,'Join room');
    await g.getByText(/Waiting for the host/).waitFor();
    await shot(g,'lobby');
    await click(h,'Start game');
    const letter=await h.locator('.np-clock b').textContent();
    assert.equal(await g.locator('.np-clock b').textContent(),letter);
    await g.getByRole('textbox',{name:'Name'}).fill(letter+'da');
    for(const c of ['Name','Place','Animal','Thing']) await h.getByRole('textbox',{name:c,exact:true}).fill(letter+'da');
    await shot(h,'writing');
    await click(h,'Submit answers');
    await g.getByText('Score Poppy’s sheet').waitFor();
    await h.getByText('Score Maple’s sheet').waitFor();
    await shot(g,'review');
    assert.equal(await h.getByRole('button',{name:/Submit score/}).textContent(),'Submit score · 5 points');
    await g.getByRole('group',{name:'Animal'}).getByRole('button',{name:'0',exact:true}).click();
    await h.getByRole('button',{name:/Submit score/}).click();
    await g.getByRole('button',{name:/Submit score/}).click();
    for (const p of [h,g]) {
      await p.getByText('Poppy wins!').waitFor();
      await p.getByText('25 pts',{exact:true}).waitFor();
      await shot(p,'final'+p.viewportSize().width);
    }
    await click(g,'Play again');
    await h.getByText('1 of 2 ready').waitFor();
    await click(h,'Play again');
    await g.locator('.np-clock').waitFor();
    assert.equal(await g.getByRole('textbox',{name:'Name'}).inputValue(),'');
    await click(h,'Leave game');
    await click(h,'Close room for everyone');
    await g.getByText('The host closed this room.').waitFor();
    console.log('Live race, partial sheets, duplicates, peer correction, totals, rematch and leave passed');
    if (process.env.CATEGORIES_LONG) {
      await click(s,'End practice');
      await click(s,'Leave now');
      await click(s,'Join game');
      await click(h,'Create game');
      await click(h,'3');
      await click(h,'30');
      await click(h,'Yourself');
      await click(h,'Full timer');
      await click(h,'Create room');
      const room=await h.locator('.np-code strong').textContent();
      await s.getByLabel('Your nickname').fill('Pip');
      for (const p of [g,s]) {
        await p.getByLabel('Room code').fill(room);
        await click(p,'Join room');
        await p.getByText(/Waiting for the host/).waitFor();
      }
      await h.locator('.np-players span').nth(2).waitFor();
      await click(h,'Start game');
      const used=new Set();
      for(let round=1;round<=3;round++) {
        const l=await h.locator('.np-clock b').textContent();
        assert.ok(!used.has(l));used.add(l);
        for(const p of [g,h,s]) {
          assert.equal(await p.locator('.np-clock b').textContent(),l);
          for(const c of ['Name','Place','Animal','Thing']) await p.getByRole('textbox',{name:c,exact:true}).fill(l+c);
          if(p!==s || round!==1) await click(p,'Submit answers');
        }
        await s.getByText('Check your sheet').waitFor({timeout:37000});
        for(const p of [g,h,s]) await click(p,'Submit score · 20 points');
        for(const p of [g,h,s]) {
          await p.getByText((20*round)+' pts',{exact:true}).first().waitFor();
          if(round!==3) await click(p,'Start next round');
          else await p.getByText('Shared victory!').waitFor();
        }
      }
      console.log('Three players, full timer, automatic collection, self review, three rounds and shared win passed');
      await click(s,'Leave game');
      await click(s,'Leave now');
      await h.getByText(/Pip · Away/).waitFor();
      await h.getByText('Return to lobby').click();
      await click(h,'Reset room');
      assert.equal(await g.locator('.np-code strong').textContent(),room);
      assert.equal(await h.locator('.np-players span').count(),2);
      await click(h,'Start game');
      await g.getByText('Round 1 of 3').waitFor();
      console.log('After a guest leaves, reset retains the original code and starts a new match');
    }
    assert.deepEqual(errors,[]);
  } catch (error) {
    for (const ctx of browser.contexts()) for (const p of ctx.pages()) console.error((await p.locator('body').innerText()).slice(-480));
    throw error;
  } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
