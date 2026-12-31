// A guest makes a real gift and another browser context opens only the file.
const {chromium}=require(process.env.STUDY_PLAYWRIGHT || 'playwright');
const assert=require('node:assert/strict');
const {voiceWav}=require('./load-book-model.cjs')('./book-voice');
const path=require('node:path');
const url=new URL('/memory-books',process.env.STUDY_URL || 'http://127.0.0.1:3172');
assert.ok(['localhost','127.0.0.1'].includes(url.hostname));

async function run(browser) {
  const errors=[];
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  const phone=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  for(const p of [page,phone]) {
    p.setDefaultTimeout(8000);
    p.on('pageerror',e=>errors.push(e.message));
  }
  const button=(p,name)=>p.getByRole('button',{name,exact:true});
  const click=name=>button(page,name).click();
  const label=name=>page.getByLabel(name,{exact:true});
  const snap=async(p,name)=>{
    if(process.env.STUDY_SHOTS)await p.screenshot({path:path.join(process.env.STUDY_SHOTS,name+'.jpg')});
  };
  const wav=voiceWav(Float32Array.from({length:16000*8},(_,i)=>Math.sin(i*.1)*.2*Math.sin(i*.0001)),'June');
  await page.goto(url.href);
  await click('＋ Create a book');
  await label('Book title').fill('Our June');
  await click('Design cover');
  await click('Midnight');
  await click('Art');
  await click('Moonrise');
  await click('Done');
  await click('Open my book');
  const note='The afternoon we took the long way home.';
  await label('Write a memory on page 1').fill(note);
  await click('Creative Studio');
  await click('Photos');
  await page.locator('input[accept^="image/jpeg"]').last().setInputFiles(path.join(__dirname,'fixtures','book-photo.png'));
  await page.locator('[data-current-page] [data-object] img').first().waitFor();
  await click('Frame');
  await click('Instant');
  await label('Caption').fill('By the shore');
  await click('Pages');
  await click('Page 2');
  await click('Media');
  await click('Film');
  const video=require('node:child_process').execFileSync('ffmpeg',[
    '-loglevel','error','-f','lavfi','-i','testsrc2=size=320x180:rate=20',
    '-f','lavfi','-i','sine=frequency=330','-t','4','-c:v','libx264','-c:a','aac',
    '-movflags','frag_keyframe+empty_moov','-f','mp4','pipe:1'
  ]);
  await label('Video file').setInputFiles({name:'Seaside.mp4',mimeType:'video/mp4',buffer:video});
  await label('Film caption').fill('Our day by the sea.');
  const preview=page.locator('video:visible').first();
  const seek=time=>preview.evaluate((el,t)=>new Promise(resolve=>{
    el.addEventListener('seeked',()=>requestAnimationFrame(()=>resolve()),{once:true});
    el.currentTime=t;
  }),time);
  await seek(1);
  await click('Start here');
  await click('Use this frame as poster');
  await seek(3);
  await page.getByText('Play from 0:01 to the end',{exact:true}).waitFor();
  await click('End here');
  await page.getByText('Play from 0:01 to 0:03',{exact:true}).waitFor();
  await click('Media');
  await click('Music card');
  await label('Song file').setInputFiles({name:'June.wav',mimeType:'audio/wav',buffer:Buffer.from(wav.data.split(',')[1],'base64')});
  await click('Add to page');
  await label('Playback title').fill('June');
  await click('Play June');
  await page.waitForFunction(()=>document.querySelector('audio[data-book-audio]')?.currentTime>.15);
  const styles=page.getByRole('combobox',{name:'Player style'});
  await styles.selectOption('waveform');
  await page.locator('[data-current-page] [data-sound=waveform] i').nth(35).waitFor();
  await label('Seek on page · June').press('End');
  await styles.selectOption('album');
  await click('Preview');
  await page.waitForFunction(()=>document.querySelector('[data-film] canvas')?.width===320);
  await snap(page,'book-spread');
  await click('Play June');
  await page.waitForFunction(()=>document.querySelector('audio[data-book-audio]')?.currentTime>.15);
  await click('Play Seaside');
  await page.waitForFunction(()=>document.querySelector('dialog video')?.currentTime>1.1);
  assert.equal(await page.locator('audio[data-book-audio]').evaluate(el=>el.paused),true);
  await page.getByText('Our day by the sea.').waitFor();
  await snap(page,'book-film');
  await page.waitForFunction(()=>document.querySelector('dialog video')?.paused);
  await page.keyboard.press('Escape');
  await click('← Back to Studio');
  await label('Book options').click();
  await click('Wrap as a gift');
  await label('Recipient').fill('Ari');
  await label('Sender').fill('Jamie');
  await page.getByRole('combobox',{name:'Paper pattern'}).selectOption('pinstripe');
  await page.getByRole('combobox',{name:'Ribbon material'}).selectOption('cotton');
  await label('Opening message').fill('For all our summers.');
  await click('← Studio');
  assert.equal(await page.locator('[data-current-page]').getAttribute('data-current-page'),'2');
  assert.equal(await styles.inputValue(),'album');
  await click('Undo');
  assert.equal(await styles.inputValue(),'waveform');
  await click('Redo');
  await label('Book options').click();
  await click('Wrap as a gift');
  assert.equal(await page.getByRole('textbox',{name:'Opening message'}).inputValue(),'For all our summers.');
  await page.setViewportSize({width:320,height:700});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await snap(page,'book-wrap-phone');
  await click('Share gift ↓');
  await button(page,'Download wrapped book').waitFor();
  await snap(page,'book-send-phone');
  await page.setViewportSize({width:1440,height:900});
  const download=page.waitForEvent('download',{timeout:20000}).catch(async error=>{
    console.error(await page.locator('main').innerText());
    throw error;
  });
  await click('Download wrapped book');
  const file=await download;
  const doc=JSON.parse(require('node:fs').readFileSync(await file.path(),'utf8')).book;
  const card=doc.pages.flatMap(p=>p.elements).find(e=>e.film);
  assert.equal(card.film.start,0);
  assert.equal(card.film.end,undefined);
  assert.ok(!Object.values(doc.clips).includes('data:video/mp4;base64,'+video.toString('base64')));
  // Optional synthetic fixture for checking playback on a physical device.
  if(process.env.STUDY_SHOTS)await file.saveAs(path.join(process.env.STUDY_SHOTS,'Our June.dtgift'));
  await snap(page,'book-sender');
  assert.match(file.suggestedFilename(),/\.dtgift$/);
  await page.getByRole('status').filter({hasText:'Saved on this device'}).waitFor();
  await page.reload();
  await click('Simple library');
  await label('Options for Our June').click();
  await click('Wrap as a gift');
  assert.equal(await label('Recipient').inputValue(),'Ari');
  assert.equal(await page.getByRole('textbox',{name:'Opening message'}).inputValue(),'For all our summers.');
  await click('Preview opening ↗');
  await click('Skip wrapping');
  await button(page,'Open Our June').waitFor();
  await page.locator('[data-art=moon][data-back=false]').first().waitFor();
  await phone.goto(new URL('/memory-books/gift',url).href);
  const input=phone.getByLabel('Wrapped book');
  await input.setInputFiles({name:'bad.dtgift',mimeType:'application/octet-stream',buffer:Buffer.from('[]')});
  await phone.getByText('Choose a wrapped .dtgift file.',{exact:false}).waitFor();
  await input.setInputFiles(await file.path());
  await button(phone,'Untie the ribbon').waitFor();
  await phone.getByRole('heading',{name:'For Ari'}).waitFor();
  await phone.locator('[data-pattern=pinstripe][data-ribbon=cotton]').waitFor();
  await snap(phone,'book-gift');
  await button(phone,'Untie the ribbon').tap();
  await phone.getByText('For all our summers.').waitFor();
  await phone.getByText('Reading options',{exact:true}).tap();
  await button(phone,'Simple reading').waitFor();
  assert.equal(await button(phone,'Open Studio ↗').count(),0);
  await phone.keyboard.press('Escape');
  await button(phone,'Open Our June').tap();
  await phone.getByText(note,{exact:true}).first().waitFor();
  await phone.getByText('By the shore',{exact:true}).first().waitFor();
  await snap(phone,'book-first-page');
  await button(phone,'Next →').tap();
  await button(phone,'Play June').waitFor();
  await phone.waitForFunction(()=>{
    const canvas=document.querySelector('[data-film] canvas');
    return canvas?.width===320 && canvas.getContext('2d').getImageData(40,40,1,1).data[3]===255;
  });
  await snap(phone,'book-sound');
  await button(phone,'Play June').tap();
  await phone.waitForFunction(()=>document.querySelector('audio[data-book-audio]')?.currentTime>.15);
  await button(phone,'Play Seaside').tap();
  await phone.waitForFunction(()=>document.querySelector('dialog video')?.currentTime>1);
  const duration=await phone.locator('dialog video').evaluate(el=>el.duration);
  assert.ok(duration>1.8 && duration<2.2,'Expected a two-second gift clip, got '+duration);
  await button(phone,'Close film').tap();
  assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await button(phone,'Close gift').tap();
  await button(phone,'Choose gift file').waitFor();
  assert.deepEqual(errors,[]);
  console.log('Passed custom book, photo, wrapping, undo, trimmed poster, music and phone playback.');
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.STUDY_CHROME});
  try {await run(browser);} finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
