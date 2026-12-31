// Opt-in staging rehearsal. Never use an existing browser profile or real book.
// The test sender owns only the temporary gift. Deleting it cascades to gifts.
const assert=require('node:assert/strict');
const {randomUUID,randomBytes}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {integrationTarget}=require('./accounts-supabase-target.cjs');
const {createClient}=require('@supabase/supabase-js');

const origin='https://deartomorrow.site';
const button=(page,name)=>page.getByRole('button',{name,exact:true});
const session=async page=>(await (await page.request.get(origin+'/api/account-session')).json()).id;
let step='checking configuration';
function stage(message) {
  step=message;
  console.log(message);
}

// Probe a known-good embedded MP4 in a blank page. Some Windows WebKit
// builds report "probably" for MP4 but reject both data and blob sources.
async function probePlayback(page,video){
  return page.evaluate(async url=>{
    const clip=document.createElement('video');
    clip.muted=true;
    clip.playsInline=true;
    document.body.append(clip);
    clip.src=url;
    try {
      return await Promise.race([
        clip.play().then(()=>true).catch(()=>false),
        new Promise(resolve=>setTimeout(()=>resolve(false),5000)),
      ]);
    } finally {clip.pause();clip.removeAttribute('src');clip.load();clip.remove();}
  },'data:video/mp4;base64,'+video.toString('base64'));
}

async function run(){
  if(process.env.DT_TEST_GIFT_ORIGIN!==origin || process.env.DT_TEST_SUPABASE_HOSTED_REF!=='ryubhqpqfwuwrtyomsmz')
    throw Error('Explicit staging opt-in required');
  const target=integrationTarget();
  assert.ok(target?.hosted);
  const {chromium,webkit}=require(process.env.STUDY_PLAYWRIGHT || 'playwright');
  const admin=createClient(target.url,target.secret,{auth:{persistSession:false,autoRefreshToken:false}});
  const email='dt-gift-'+randomUUID()+'@example.test';
  const password=randomBytes(24).toString('hex')+'!Za9';
  const passcode=randomBytes(10).toString('hex');
  const ffmpeg=args=>execFileSync('ffmpeg',['-loglevel','error',...args,'pipe:1'],{maxBuffer:5000000});
  const wav=ffmpeg(['-f','lavfi','-i','sine=frequency=330','-t','45','-f','wav']);
  const video=ffmpeg(['-f','lavfi','-i','testsrc2=size=320x180:rate=20',
    '-f','lavfi','-i','sine=frequency=440','-t','4','-c:v','libx264','-c:a','aac',
    '-movflags','frag_keyframe+empty_moov','-f','mp4']);
  const chrome=await chromium.launch({executablePath:process.env.STUDY_CHROME});
  let kit,id,link;
  try {
    kit=await webkit.launch();
    const sender=await chrome.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
    const mobile={viewport:{width:390,height:844},isMobile:true,hasTouch:true};
    const webkitPhone=await kit.newPage(mobile);
    const webkitMedia=await probePlayback(webkitPhone,video);
    const readers=[
      {page:await chrome.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'}),device:'Chrome desktop',play:true},
      {page:await chrome.newPage(mobile),device:'Chrome phone',touch:true,play:true},
      {page:webkitPhone,device:'WebKit phone',touch:true,play:webkitMedia},
    ];
    if(!webkitMedia) console.warn('WebKit could not play the standalone embedded MP4. Media checks skipped on this engine only.');
    const errors=[];
    for(const page of [sender,...readers.map(r=>r.page)]){
      page.setDefaultTimeout(30000);
      page.on('pageerror',e=>errors.push(e.name));
      page.on('response',r=>{
        if(r.url()===origin+'/api/book-gifts'||r.url()===origin+'/api/private-space'){
          console.log(new URL(r.url()).pathname,r.status());
          if(!/no-store/.test(r.headers()['cache-control']))errors.push('cacheable response');
        }
      });
      assert.equal(await session(page),null);
    }
    stage('Signing in with a new fictional sender');
    await sender.goto(origin+'/login');
    assert.equal(new URL(sender.url()).origin,origin);
    const result=await admin.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{display_name:'June'}});
    if(result.error)throw Error('Account creation failed');
    id=result.data.user.id;
    await sender.getByLabel('Email address').fill(email);
    await sender.getByLabel('Password',{exact:true}).fill(password);
    const click=name=>button(sender,name).click();
    await click('Sign in');
    await sender.waitForURL('**/welcome');
    assert.equal(await session(sender),id);
    stage('Making a local book with a film and a 45-second song');
    await sender.goto(origin+'/memory-books');
    await click('＋ Create a book');
    await sender.getByLabel('Book title',{exact:true}).fill('Our June');
    await click('Open my book');
    await click('Creative Studio');
    await click('Pages');
    await click('Page 2');
    await click('Media');
    await click('Film');
    await sender.getByLabel('Video file').setInputFiles({name:'Seaside.mp4',mimeType:'video/mp4',buffer:video});
    await sender.getByLabel('Film caption').fill('A day at the sea.');
    const seek=time=>sender.locator('video:visible').first().evaluate((el,t)=>new Promise(resolve=>{
      el.addEventListener('seeked',()=>requestAnimationFrame(()=>resolve()),{once:true});
      el.currentTime=t;
    }),time);
    await seek(1);
    await click('Start here');
    await seek(3);
    await click('End here');
    await sender.getByText('Play from 0:01 to 0:03',{exact:true}).waitFor();
    await click('Media');
    await click('Music card');
    await sender.getByLabel('Song file').setInputFiles({name:'June.wav',mimeType:'audio/wav',buffer:wav});
    await click('Add to page');
    await sender.getByLabel('Playback title').fill('June');
    await sender.getByLabel('Book options',{exact:true}).click();
    await click('Wrap as a gift');
    await sender.getByLabel('Recipient',{exact:true}).fill('Ari');
    stage('Publishing a password-protected snapshot over the hosted transport');
    await sender.getByLabel('Link expires').selectOption('1');
    await sender.getByLabel('Password (optional)').fill(passcode);
    await click('Create gift link');
    link=await sender.getByLabel('Gift link',{exact:true}).inputValue({timeout:60000});
    assert.ok(link.startsWith(origin+'/memory-books/gift#gift='));
    await sender.getByLabel('Recipient',{exact:true}).fill('Someone else');
    for(const {page,device,touch,play} of readers){
      const press=name=>touch?button(page,name).tap():button(page,name).click();
      stage(device+' • checking the password gate and signed-out access');
      await page.goto(link);
      const field=page.getByLabel('Gift password');
      await field.fill('incorrect');
      await press('Open gift');
      await page.getByText(/password didn’t match/).waitFor();
      await field.fill(passcode);
      const payload=page.waitForResponse(r=>r.url()===origin+'/api/book-gifts'&&r.status()===200);
      await press('Open gift');
      const bytes=(await (await payload).body()).length;
      assert.ok(bytes>4500000);
      console.log('Received',bytes,'bytes');
      await page.getByRole('heading',{name:'For Ari'}).waitFor();
      await press('Untie the ribbon');
      await press('Open Our June');
      await press('Next →');
      await button(page,'Play June').waitFor();
      await button(page,'Play Seaside').waitFor();
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      assert.equal(await session(page),null);
      if(!play)continue;
      stage(device+' • playing music');
      await press('Play June');
      await page.waitForFunction(()=>document.querySelector('audio[data-book-audio]')?.currentTime>.15);
      stage(device+' • playing the trimmed film');
      await press('Play Seaside');
      await page.waitForFunction(()=>document.querySelector('dialog video')?.currentTime>.15);
      const duration=await page.locator('dialog video').evaluate(el=>el.duration);
      assert.ok(duration>1.8&&duration<2.2);
      assert.ok(await page.locator('audio[data-book-audio]').evaluate(el=>el.paused));
      await press('Close film');
    }
    stage('Revoking the snapshot and checking fresh visits');
    await sender.getByText('My active links (1)').click();
    await click('Turn off');
    await click('Turn off permanently');
    await sender.getByText('My active links (0)').waitFor();
    for(const {page} of readers){
      await page.reload();
      await page.getByText(/expired or been turned off/).waitFor();
    }
    assert.deepEqual(errors,[]);
    console.log('Hosted gift exchange passed. Media verified in',readers.filter(r=>r.play).map(r=>r.device).join(', '));
  } finally {
    await Promise.allSettled([chrome.close(),kit?.close()]);
    if(id){
      const result=await admin.auth.admin.deleteUser(id);
      if(result.error){step='removing fictional sender '+id;throw Error('Cleanup failed');}
      console.log('Removed temporary sender.');
      if(link){
        const token=new URLSearchParams(new URL(link).hash.slice(1)).get('gift');
        const check=await admin.rpc('dt_book_gift_access',{link:token,attempt:false});
        assert.ok(!check.error && check.data===null);
        console.log('Confirmed gift is unavailable.');
      }
    }
  }
}

run().catch(error=>{
  // Never write a live link, password, session or response body to CI logs.
  console.error('Hosted check failed while',step,error.name,error.message.split('\n')[0].replace(/https?:\S+/g,'[url]'));
  process.exitCode=1;
});
