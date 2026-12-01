// Same artwork, viewport and interaction with and without the travel cache.
const fs=require('node:fs/promises');
const assert=require('node:assert/strict');
const {webkit}=require(process.env.ROOM_PLAYWRIGHT||'playwright');
const output=process.env.ROOM_EVIDENCE||'docs/living-world/l2/evidence';
const url='http://127.0.0.1:3174/lab/living-world/reconstruction';

async function measure(browser,cached){
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,deviceScaleFactor:1});
  try{
    const page=await context.newPage();
    if(!cached)await page.addInitScript(()=>{
      const getContext=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(...args){
        if(this.parentElement?.hasAttribute('data-room-camera'))return null;
        return getContext.apply(this,args);
      };
    });
    await page.goto(url,{waitUntil:'networkidle'});
    if(cached)await page.waitForSelector('[data-cache-ready="true"]');
    await page.waitForTimeout(250);
    const result=[];
    for(const name of ['Bookshelf','Desk','Window','Bookshelf','Desk']){
      const sample=page.evaluate(()=>new Promise(resolve=>{
        document.addEventListener('click',event=>{
          const intervals=[];
          const start=event.timeStamp;
          let before,atSecond;
          function frame(now){
            if(before!==undefined)intervals.push(now-before);
            if(intervals.length===1)atSecond=now-start;
            before=now;
            if(now-start<730)requestAnimationFrame(frame);
            else resolve({intervals,clickToSecond:atSecond});
          }
          requestAnimationFrame(frame);
        },{once:true,capture:true});
      }));
      await page.getByRole('button',{name,exact:true}).tap();
      result.push(await sample);
      await page.waitForFunction(()=>!document.querySelector('[data-travel-frame]'));
    }
    assert.equal(await page.locator('[data-room-camera]').getAttribute('data-used-camera-cache'),cached?'true':null);
    if(cached){
      await page.getByRole('button',{name:'Room Studio',exact:true}).click();
      const filter=page.getByLabel('Find an object');
      await filter.fill('Hearth cat');
      await page.getByRole('checkbox',{name:'Show Hearth cat',exact:true}).uncheck();
      await page.getByRole('button',{name:'Close Studio',exact:true}).click();
      assert.equal(await page.locator('[data-instance="ginger"]').count(),0);
      await page.waitForSelector('[data-cache-ready="true"]');
      await page.getByRole('button',{name:'Window',exact:true}).tap();
      await page.waitForFunction(()=>!document.querySelector('[data-travel-frame]'));
      assert.equal(await page.locator('[data-instance="ginger"]').count(),0);
      await page.getByRole('button',{name:'Room Studio',exact:true}).click();
      await page.getByRole('checkbox',{name:'Show Hearth cat',exact:true}).check();
      await page.getByRole('button',{name:'Close Studio',exact:true}).click();
      assert.equal(await page.locator('[data-instance="ginger"]').count(),1);
      await page.waitForSelector('[data-cache-ready="true"]');

      // Hold a real camera transition and compare both render paths at the same transform.
      await page.getByRole('button',{name:'Full room',exact:true}).tap();
      await page.waitForSelector('[data-travel-frame="cached"]');
      const camera=page.locator('[data-room-camera]');
      await camera.evaluate(el=>{
        const animation=el.getAnimations().find(item=>item.transitionProperty==='transform');
        if(!animation)throw Error('Missing camera transition');
        animation.pause();animation.currentTime=300;
      });
      await page.screenshot({path:output+'/webkit-during-travel.jpg',type:'jpeg',quality:91});
      await camera.evaluate(el=>{delete el.dataset.travelFrame;});
      await page.screenshot({path:output+'/webkit-live-at-same-position.jpg',type:'jpeg',quality:91});
    }
    const sorted=result.flatMap(row=>row.intervals).sort((a,b)=>a-b);
    const median=sorted[Math.floor(sorted.length/2)],p95=sorted[Math.floor(sorted.length*.95)];
    return {transitions:result.length,frames:sorted.length,medianMs:+median.toFixed(1),p95Ms:+p95.toFixed(1),
      over33ms:sorted.filter(x=>x>33.34).length,over33Percent:+(100*sorted.filter(x=>x>33.34).length/sorted.length).toFixed(1),
      clickToSecondFrameMs:result.map(row=>+row.clickToSecond.toFixed(1))};
  }finally{await context.close();}
}

(async()=>{
  const browser=await webkit.launch();
  try{
    const live=await measure(browser,false),cached=await measure(browser,true);
    const stats={engine:browser.version(),viewport:[390,844],live,cached};
    await fs.mkdir(output,{recursive:true});
    await fs.writeFile(output+'/webkit-cache-ab.json',JSON.stringify(stats,null,2)+'\n');
    console.log(stats);
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
