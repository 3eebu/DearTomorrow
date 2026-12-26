// Isolated guest account, synthetic films and Chrome's fake microphone only.
const {chromium} = require(process.env.STUDY_PLAYWRIGHT || 'playwright');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const path = require('node:path');
const url = new URL('/memory-books', process.env.STUDY_URL || 'http://127.0.0.1:3172');
assert.ok(['127.0.0.1','localhost'].includes(url.hostname));

function film(format, sound = true) {
  const webm = format === 'webm';
  const buffer = execFileSync('ffmpeg', [
    '-loglevel','error','-f','lavfi','-i','testsrc2=size=160x90:rate=12',
    ...(sound ? ['-f','lavfi','-i','sine=frequency=550','-c:a',webm ? 'libopus' : 'aac'] : []),
    '-t','2','-c:v',webm ? 'libvpx' : 'mpeg4',
    ...(webm ? [] : ['-movflags','frag_keyframe+empty_moov']),
    '-f',format,'pipe:1'
  ]);
  return {name:'The Long Way Home.'+format, mimeType:format === 'mov' ? 'video/quicktime' : 'video/'+format, buffer};
}

async function run(browser) {
  const page = await browser.newPage({viewport:{width:1440,height:900},permissions:['microphone']});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(10000);
  const button = name => page.getByRole('button',{name,exact:true});
  const click = name => button(name).click();
  const label = name => page.getByLabel(name,{exact:true});
  const video = file => label('Video for audio extraction').setInputFiles(file);
  const snap = async name => {
    if (process.env.STUDY_SHOTS) await page.screenshot({path:path.join(process.env.STUDY_SHOTS,name+'.jpg')});
  };
  const audio = page.locator('dialog audio');
  const dialog = page.getByRole('dialog');
  const preview = async type => {
    await page.locator('dialog [aria-label="Play preview"], dialog [role=alert]').first().waitFor();
    assert.deepEqual(await page.locator('dialog [role=alert]').allTextContents(),[]);
    const src = await audio.getAttribute('src');
    assert.ok(src.startsWith('data:audio/'+type+';'));
    const streams = execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_type','-of','csv=p=0','pipe:0'],
      {input:Buffer.from(src.split(',')[1],'base64'),encoding:'utf8'});
    assert.equal(streams.trim(),'audio');
    await click('Play preview');
    await page.waitForFunction(()=>document.querySelector('dialog audio').currentTime>0);
    await click('Pause preview');
  };
  await page.goto(url.href);
  await click('＋ Create a book');
  await label('Book title').fill('Our summer in the hills');
  await click('Open my book');
  await click('Creative Studio');
  await click('Pages');
  await click('Page 2');
  await click('Media');
  const count = () => page.locator('[data-current-page] [data-object]').count();
  const before = await count();
  await video(film('mp4'));
  await click('Cancel');
  assert.equal(await count(),before);
  await video(film('mov'));
  await preview('mp4');
  await click('Cancel');
  assert.equal(await count(),before);
  await video(film('webm',false));
  await dialog.getByText(/no audio track/).waitFor();
  await page.keyboard.press('Escape');
  await dialog.waitFor({state:'hidden'});
  assert.equal(await count(),before);
  await video(film('mp4'));
  await preview('mp4');
  await snap('extracted');
  await click('Add to page');
  await label('Playback title').waitFor();
  assert.equal(await count(),before+1);
  await video(film('webm'));
  await preview('webm');
  await click('Save replacement');
  assert.equal(await count(),before+1);
  const song = page.locator('audio[data-book-audio]');
  await click('Listen on page');
  assert.match(await song.getAttribute('src'),/^data:audio\/webm/);
  await click('Undo');
  await page.waitForFunction(()=>!document.querySelector('audio[data-book-audio]').hasAttribute('src'));
  await click('Listen on page');
  assert.match(await song.getAttribute('src'),/^data:audio\/mp4/);
  await click('Redo');
  await click('Media');
  await video(film('mp4'));
  await preview('mp4');
  await dialog.getByLabel('Voice memory').check();
  await dialog.getByLabel('Title',{exact:true}).fill('For you');
  await click('Add to page');
  await label('Voice title').waitFor();
  assert.equal(await label('Voice title').inputValue(),'For you');
  await label('Transcript (optional)').fill('We missed the turn.');
  await page.setViewportSize({width:390,height:844});
  await click('Media');
  await click('Record your voice');
  await button('Stop recording').waitFor();
  await click('Cancel');
  assert.equal(await count(),before+2);
  await page.setViewportSize({width:320,height:700});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await click('Record your voice');
  await dialog.getByText(/Recording · 0:01/).waitFor();
  await click('Stop recording');
  await preview('wav');
  assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth));
  await page.setViewportSize({width:390,height:844});
  await snap('phone-review');
  assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth));
  await click('Record again');
  await dialog.getByText(/Recording · 0:01/).waitFor();
  await click('Stop recording');
  await preview('wav');
  await click('Add to page');
  await label('Voice title').waitFor();
  await click('Done');
  assert.equal(await count(),before+3);
  await page.setViewportSize({width:1440,height:900});
  await click('Back to writing');
  await click('Back to library');
  await page.reload();
  await click('Continue editing');
  await click('Creative Studio');
  await click('Preview');
  await click('Play For you');
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('audio')).some(el=>el.currentTime>0));
  await click('Play The Long Way Home');
  await page.waitForFunction(()=>document.querySelector('[data-sound="vinyl"][data-running="true"]') &&
    document.querySelector('audio[data-book-audio]')?.currentTime>0);
  await click('Close listening controls');
  await dialog.waitFor({state:'hidden'});
  assert.deepEqual(errors,[]);
  console.log('Passed silent video, MP4/WebM extraction, replacement, history, mobile mic, cancellation, retake, reload and playback.');
}

(async()=>{
  const browser = await chromium.launch({executablePath:process.env.STUDY_CHROME,args:['--use-fake-device-for-media-stream']});
  try { await run(browser); } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
