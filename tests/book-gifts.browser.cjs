// Local UI + real route and PostgreSQL procedures. Substitute the account
// and transport only, so the browser never publishes a hosted gift.
const {chromium}=require(process.env.STUDY_PLAYWRIGHT || 'playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {sandbox}=require('./accounts-db-fixture.cjs');
const {loadServerModule}=require('./phase4-server-fixture.cjs');
const model=require('./load-book-model.cjs');
const url=new URL('/memory-books',process.env.STUDY_URL || 'http://127.0.0.1:3172');
assert.ok(['localhost','127.0.0.1'].includes(url.hostname));
process.env.DEAR_TOMORROW_APP_URL=url.origin;

async function run({ids,fn,db}) {
  const service=(name,...params)=>fn(null,name,params,'service_role');
  const store={async rpc(name,args){
    const params=name==='dt_read_cloud_chunk'
      ? [args.actor,args.transfer,args.ordinal,args.parts] : Object.values(args);
    return {data:await service(name,...params)};
  }};
  const routeFor=owner=>loadServerModule('src/app/api/book-gifts/route.ts',{
    '@/lib/accounts/server':{privateStorage:()=>store,account:async()=>owner?{user:{id:owner}}:null},
    '@/lib/accounts/config':loadServerModule('src/lib/accounts/config.ts',{},{URL}),
    '@/lib/accounts/request-body':loadServerModule('src/lib/accounts/request-body.ts'),
    '@/lib/accounts/cloud-transport':loadServerModule('src/lib/accounts/cloud-transport.ts'),
    '@/lib/accounts/documents':{uuidPattern:/^[a-f0-9-]{36}$/i},
    '@/lib/memory-books':model('./memory-books'),
    '@/lib/wrapped-book':model('./wrapped-book'),
  }).POST;
  const browser=await chromium.launch({executablePath:process.env.STUDY_CHROME});
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  const phone=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  let uploads=0;
  const button=(p,name)=>p.getByRole('button',{name,exact:true});
  const click=name=>button(page,name).click();
  const snap=async(p,name)=>{
    if(process.env.STUDY_SHOTS)await p.screenshot({path:path.join(process.env.STUDY_SHOTS,name+'.jpg'),fullPage:true});
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  };
  try {
    for(const p of [page,phone]){
      p.setDefaultTimeout(25000);
      p.on('pageerror',e=>errors.push(e.message));
      const post=routeFor(p===page?ids.a:null);
      await p.route('**/api/book-gifts',async route=>{
        const req=route.request();
        const result=await post(new Request(req.url(),{method:'POST',headers:req.headers(),body:req.postDataBuffer()}));
        assert.match(result.headers.get('cache-control'),/no-store/);
        await route.fulfill({status:result.status,headers:Object.fromEntries(result.headers),body:Buffer.from(await result.arrayBuffer())});
      });
      await p.route('**/api/private-space',async route=>{
        const req=route.request(),h=req.headers();
        if(!h['x-dear-transfer'])return route.fulfill({status:400,json:{}});
        assert.equal(h['x-dear-account'],ids.a);
        uploads++;
        await service('dt_stage_cloud_chunk',ids.a,h['x-dear-transfer'],+h['x-dear-part'],req.postDataBuffer().toString('base64'));
        await route.fulfill({json:{staged:true}});
      });
    }
    await page.goto(url.href);
    await click('＋ Create a book');
    await page.getByLabel('Book title',{exact:true}).fill('Our June');
    await click('Open my book');
    await click('Creative Studio');
    // A song whose encoded payload is larger than a single hosted request.
    const wav=require('node:child_process').execFileSync('ffmpeg',[
      '-loglevel','error','-f','lavfi','-i','sine=frequency=330','-t','45','-f','wav','pipe:1'
    ],{maxBuffer:5000000});
    await click('Pages');
    await click('Page 2');
    await click('Media');
    await click('Music card');
    await page.getByLabel('Song file').setInputFiles({name:'June.wav',mimeType:'audio/wav',buffer:wav});
    await click('Add to page');
    await page.getByLabel('Playback title').fill('June');
    await page.getByLabel('Book options',{exact:true}).click();
    await click('Wrap as a gift');
    await page.getByLabel('Recipient',{exact:true}).fill('Ari');
    const message='Our walks by the sea. '.repeat(25)+'Until next June.';
    await page.getByLabel('Opening message').fill(message);
    await page.getByLabel('Link expires').selectOption('7');
    await page.getByLabel('Password (optional)').fill('one summer');
    await click('Preview opening ↗');
    await click('Untie the ribbon');
    await click('← Gift Studio');
    assert.ok(await button(page,'Preview opening ↗').evaluate(el=>el===document.activeElement));
    assert.equal(await page.getByLabel('Link expires').inputValue(),'7');
    assert.equal(await page.getByLabel('Password (optional)').inputValue(),'one summer');
    await click('Create gift link');
    const field=page.getByLabel('Gift link',{exact:true});
    const locked=await field.inputValue();
    assert.ok(uploads>=3);
    await page.getByText(/Password required · Expires/).waitFor();
    await click('Preview opening ↗');
    await click('← Gift Studio');
    assert.equal(await field.inputValue(),locked);
    assert.equal(await button(page,'Create gift link').count(),0);
    assert.ok(locked.startsWith(url.origin+'/memory-books/gift#gift='));
    await snap(page,'gift-links');
    await page.getByLabel('Recipient',{exact:true}).fill('June');
    await page.getByText(/This link still opens the previous wrapping/).waitFor();
    await phone.goto(locked);
    const password=phone.getByLabel('Gift password');
    await password.fill('incorrect');
    await button(phone,'Open gift').tap();
    await phone.getByText(/password didn’t match/).waitFor();
    await snap(phone,'gift-lock');
    await password.fill('one summer');
    await button(phone,'Open gift').tap();
    await phone.getByRole('heading',{name:'For Ari'}).waitFor();
    await button(phone,'Untie the ribbon').tap();
    await button(phone,'Read full message').tap();
    await phone.getByRole('dialog').getByText(message,{exact:true}).waitFor();
    await button(phone,'Close message').tap();
    await button(phone,'Open Our June').tap();
    await button(phone,'Next →').tap();
    await button(phone,'Play June').tap();
    await phone.waitForFunction(()=>document.querySelector('audio[data-book-audio]')?.currentTime>.15);
    await button(phone,'Finish →').tap();
    await phone.getByRole('heading',{name:'The end'}).waitFor();
    await phone.waitForFunction(()=>document.querySelector('audio[data-book-audio]').paused);
    await button(phone,'Read again').tap();
    await button(phone,'Next →').waitFor();
    await button(phone,'Close gift').tap();
    await button(phone,'Choose gift file').waitFor();
    assert.equal(new URL(phone.url()).hash,'');
    await page.getByText('My active links (1)').click();
    await click('Turn off');
    await click('Turn off permanently');
    await page.getByText('My active links (0)').waitFor();
    await phone.goto(locked);
    await phone.getByText(/expired or been turned off/).waitFor();
    await page.setViewportSize({width:375,height:812});
    await page.getByLabel('Closing note (optional)').fill('One more summer.');
    await click('Share gift ↓');
    await click('Create gift link');
    const open=await field.inputValue();
    assert.notEqual(open,locked);
    await snap(page,'gift-links-phone');
    await phone.goto(open);
    await phone.getByRole('heading',{name:'For June'}).waitFor();
    await phone.emulateMedia({reducedMotion:'no-preference'});
    await button(phone,'Untie gift ribbon').tap();
    await button(phone,'Skip wrapping').tap();
    await button(phone,'Open book →').tap();
    await button(phone,'Next →').tap();
    await button(phone,'Last note →').tap();
    await phone.getByText('One more summer.',{exact:true}).waitFor();
    await db.exec("update dt_private.book_gifts set expires_at=now()-interval '1 second'");
    await phone.reload();
    await phone.getByText(/expired or been turned off/).waitFor();
    assert.deepEqual(errors,[]);
    console.log('Passed desktop and mobile sharing, immutable snapshot, unlock, close, revocation, anonymous access and expiry.');
  } catch(err){
    console.error((await page.locator('body').innerText()).slice(-750),(await phone.locator('body').innerText()).slice(-400));
    throw err;
  } finally {await browser.close();}
}
sandbox(run).catch(error=>{console.error(error);process.exitCode=1;});
