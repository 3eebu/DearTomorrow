// Local guest profile only. Generate both fixtures without a microphone or network.
const {chromium}=require(process.env.STUDY_PLAYWRIGHT || 'playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const url=new URL('/memory-books',process.env.STUDY_URL || 'http://127.0.0.1:3172');
assert.ok(['localhost','127.0.0.1'].includes(url.hostname));

async function run(browser) {
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  const click=name=>page.getByRole('button',{name,exact:true}).click();
  const snap=async name=>{
    if(process.env.STUDY_SHOTS)await page.screenshot({path:path.join(process.env.STUDY_SHOTS,name+'.jpg')});
  };
  await page.goto(url.href);
  await click('＋ Create a book');
  await page.getByLabel('Book title',{exact:true}).fill('Our seaside summer');
  await click('Open my book');
  const room=await page.locator('[data-panorama]').elementHandle();
  await click('Creative Studio');
  await click('Pages');
  await click('Page 2');
  await click('Templates');
  assert.ok(await room.evaluate(el=>el.isConnected));
  await snap('templates');
  await click('Media');
  await click('Film');
  const video=require('node:child_process').execFileSync('ffmpeg',[
    '-loglevel','error','-f','lavfi','-i','testsrc2=size=160x90:rate=12','-t','1','-c:v','libvpx','-f','webm','pipe:1'
  ]);
  const input=page.getByLabel('Video file',{exact:true});
  await input.setInputFiles({name:'Waves.webm',mimeType:'video/webm',buffer:video});
  const title=page.getByLabel('Playback title');
  await title.fill('Waves');
  await click('Undo');
  await click('Redo');
  await click('Media');
  await snap('media');
  const wav=Buffer.alloc(16044);
  wav.write('RIFF');wav.writeUInt32LE(16036,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);
  wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(8000,24);wav.writeUInt32LE(16000,28);
  wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(16000,40);
  for(let i=0;i<8000;i++)wav.writeInt16LE(500*Math.sin(i*.2),44+i*2);
  await page.getByLabel('Song file',{exact:true}).setInputFiles({name:'Music.wav',mimeType:'audio/wav',buffer:wav});
  await click('Add to page');
  await page.locator('[data-sound=vinyl]').waitFor();
  await title.fill('Our music');
  await snap('card');
  await click('Back to writing');
  await click('Back to library');
  await page.reload();
  await click('Continue editing');
  await click('Creative Studio');
  await page.setViewportSize({width:390,height:844});
  await click('Media');
  await snap('mobile-media');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await click('Surprises');
  await click('＋ Voice memory');
  await page.getByLabel('Transcript (optional)').waitFor();
  await click('Done');
  await click('Undo');
  await page.setViewportSize({width:1440,height:900});
  await click('Preview');
  await snap('read-media');
  await click('Play Our music');
  await page.waitForFunction(()=>document.querySelector('audio[data-book-audio]')?.currentTime>0);
  await click('Close listening controls');
  await click('Play Waves');
  await page.waitForFunction(()=>document.querySelector('dialog video')?.currentTime>0);
  await page.keyboard.press('Escape');
  await page.locator('dialog').waitFor({state:'hidden'});
  await click('← Back to Studio');
  await click('Back to writing');
  assert.deepEqual(errors,[]);
  console.log('Passed desk continuity, video and audio save, mobile voice card, playback and return.');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.STUDY_CHROME});
  try {await run(browser);} finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
