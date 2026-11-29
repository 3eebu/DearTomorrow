/* Optional lab dependency: provide Playwright via ROOM_PLAYWRIGHT and a Chromium via ROOM_BROWSER. */
const {chromium} = require(process.env.ROOM_PLAYWRIGHT || 'playwright');
const fs = require('node:fs/promises');
const dir = 'docs/living-world/evidence';
async function compare() {
  const browser = await chromium.launch({headless:true,executablePath:process.env.ROOM_BROWSER});
  try {
    const page = await browser.newPage({viewport:{width:1080,height:360},deviceScaleFactor:1});
    const assets = await Promise.all(['room','chair'].map(async name =>
      'data:image/webp;base64,' + (await fs.readFile('public/living-world/l1/'+name+'.webp')).toString('base64')));
    await page.setContent('<style>*{box-sizing:border-box}body{margin:0;display:flex;background:#f8f3e9;color:#362823;font:16px Georgia}figure{margin:12px 6px;width:348px}figcaption{padding:12px 0}section{position:relative;overflow:hidden;background:#261917;width:348px;height:240px}section img{position:absolute}canvas,svg{display:block;width:100%;height:100%}</style>');
    const result = await page.evaluate(async ([plate,chair]) => {
      const images = await Promise.all([plate,chair].map(async src=>{const img=new Image();img.src=src;await img.decode();return img}));
      const results = [];
      // Same texture samples and affine camera mapping in each compositor.
      for (const kind of ['DOM images','SVG with painted textures','Canvas 2D']) {
        const figure=document.createElement('figure'), target=document.createElement('section');
        const caption=document.createElement('figcaption');caption.textContent=kind;figure.append(target,caption);document.body.append(figure);
        let draw;
        if(kind==='Canvas 2D'){
          const canvas=document.createElement('canvas');canvas.width=696;canvas.height=480;target.append(canvas);
          const ctx=canvas.getContext('2d');
          draw=x=>{ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,348,240);ctx.drawImage(images[0],-213,-275,835,470.5);ctx.drawImage(images[1],30+x,23,182,246)};
        } else if(kind.startsWith('SVG')){
          target.innerHTML='<svg viewBox="0 0 348 240" xmlns="http://www.w3.org/2000/svg"><image x="-213" y="-275" width="835" height="470.5" preserveAspectRatio="none"/><image x="30" y="23" width="182" height="246" preserveAspectRatio="none"/></svg>';
          const sprites=target.querySelectorAll('image');sprites[0].setAttribute('href',plate);sprites[1].setAttribute('href',chair);
          draw=x=>sprites[1].setAttribute('transform','translate('+x+' 0)');
        } else {
          const a=images[0].cloneNode(),b=images[1].cloneNode();target.append(a,b);
          a.style.cssText='left:-213px;top:-275px;width:835px;height:470.5px';b.style.cssText='left:30px;top:23px;width:182px;height:246px';
          draw=x=>{b.style.transform='translateX('+x+'px)'};
        }
        const times=[], submit=[];let prev;
        for(let frame=0;frame<76;frame++){
          const now=await new Promise(requestAnimationFrame);
          if(frame>10)times.push(now-prev);prev=now;const start=performance.now();draw(Math.sin(frame/12)*6);submit.push(performance.now()-start);
        }
        draw(0);times.sort((a,b)=>a-b);submit.sort((a,b)=>a-b);
        results.push({kind,frames:times.length,rafP50ms:times[Math.floor(times.length*.5)],rafP95ms:times[Math.floor(times.length*.95)],submitP95ms:submit[Math.floor(submit.length*.95)]});
      }
      return results;
    },assets);
    await fs.mkdir(dir,{recursive:true});
    await page.screenshot({path:dir+'/renderer-comparison.jpg',type:'jpeg',quality:92,clip:{x:0,y:0,width:1080,height:300}});
    await fs.writeFile(dir+'/renderer-comparison.json',JSON.stringify({engine:browser.version(),viewport:[1080,360],results:result},null,2)+'\n');
    console.log(result);
  } finally {await browser.close()}
}
compare().catch(error=>{console.error(error);process.exitCode=1});
