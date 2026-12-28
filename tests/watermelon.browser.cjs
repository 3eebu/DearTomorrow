const assert = require('node:assert/strict');
const {chromium}=require(process.env.JOURNEY_PLAYWRIGHT||'playwright');
const path=require('node:path');
const fs=require('node:fs/promises');
const url=process.env.GAMES_URL||'http://127.0.0.1:3234';

async function run(){
  const browser=await chromium.launch({executablePath:process.env.JOURNEY_CHROMIUM});
  const errors=[];
  try {
    for(const [width,height] of [[1440,900],[1366,768],[1024,768],[820,1050],[390,844],[320,640]]){
      const touch=width<=820;
      const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,
        reducedMotion:touch?'reduce':'no-preference'});
      page.setDefaultTimeout(6000);
      page.on('pageerror',e=>errors.push(e.message));
      const btn=name=>page.getByRole('button',{name,exact:true});
      const activate=locator=>touch?locator.tap():locator.press('Enter');
      const board=page.locator('.wm-board canvas');
      const score=page.locator('[data-score]');
      const best=page.locator('[data-best]');
      async function shot(name){
        if(!process.env.GAMES_SHOTS)return;
        await fs.mkdir(process.env.GAMES_SHOTS,{recursive:true});
        await page.screenshot({path:path.join(process.env.GAMES_SHOTS,'melon-'+name+'-'+width+'.png'),fullPage:true});
      }
      await page.goto(url+'/games');
      await page.getByLabel('Choose a game').selectOption('watermelon');
      await activate(page.getByRole('link',{name:/Watermelon Game/}));
      await board.waitFor();
      await page.waitForFunction(()=>document.querySelector('.wm-board canvas')?.getContext('2d').getImageData(540,1227,1,1).data[3]>0);
      await page.evaluate(()=>document.fonts.ready);
      await shot('start');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      const box=await board.boundingBox();
      assert.ok(box.y+box.height<=height+2,JSON.stringify(box));
      const pause=await btn('Pause game').boundingBox();
      const queue=await page.locator('.wm-next').boundingBox();
      assert.ok(pause.y+pause.height<=queue.y,'Pause must be above the queue');
      assert.equal(await score.textContent(),'0');
      await activate(btn('Take turns'));
      await page.locator('.wm-hint').getByText(/Player 1/).waitFor();
      const pos=x=>({x:box.width*x/432,y:box.height*.55});
      if(touch)await board.tap({position:pos(139)});
      else {
        await page.mouse.move(box.x+pos(216).x,box.y+pos(216).y);
        await page.mouse.down();
        await page.mouse.move(box.x+pos(139).x,box.y+pos(139).y,{steps:6});
        await page.mouse.up();
      }
      await page.locator('.wm-hint').getByText(/Player 2/).waitFor();
      await page.waitForFunction(()=>Number(document.querySelector('[data-score]').textContent)>0);
      const points=await score.textContent();
      assert.equal(await best.textContent(),points);
      await activate(btn('Pause game'));
      await btn('Resume').waitFor();
      if(width===390)await shot('pause');
      await activate(btn('Resume'));
      await board.press('ArrowRight');
      await board.press('Space');
      await page.locator('.wm-hint').getByText(/Player 1/).waitFor();
      await board.press('Escape');
      await activate(btn('Start over'));
      await page.waitForFunction(()=>document.querySelector('[data-score]').textContent==='0');
      const queued=await page.locator('.wm-next [role=img]').getAttribute('aria-label');
      await activate(btn('Swap fruit'));
      await page.waitForFunction(name=>document.querySelector('.wm-board canvas').getAttribute('aria-label')==='Drop '+name,queued);
      assert.equal(await btn('Swap fruit').isDisabled(),true);
      await page.reload();
      await page.waitForFunction(()=>Number(document.querySelector('[data-best]').textContent)>0);
      if(width===1440||width===390){
        for(const x of [139,60,325,268,180,115,305,132,210,355,48,283,254,148,100,258,177,40]){
          if(touch)await board.tap({position:pos(x)});
          else await board.click({position:pos(x)});
          await page.waitForTimeout(485);
        }
        await page.waitForTimeout(700);
        await shot('play');
        if(width===1440){
          // Build a tall stack along the wall, then exercise the real end-of-round controls.
          for(let n=0;n<145&&await btn('Play again').count()===0;n++){
            await board.click({position:pos(20)});
            await page.waitForTimeout(480);
          }
          await btn('Play again').waitFor();
          await shot('results');
          const final=await best.textContent();
          await activate(btn('Play again'));
          await page.waitForFunction(()=>document.querySelector('[data-score]').textContent==='0');
          assert.equal(await best.textContent(),final);
          console.log('Full round and replay passed');
        }
      }
      console.log(width+'px · '+points+' first points · controls, swap, reset, best and turns passed');
      await page.close();
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
