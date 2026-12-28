// Two isolated browser sessions against the actual Next routes and disposable
// PostgreSQL migrations. Only the Auth and PostgREST HTTP interfaces are simulated.
const assert = require('node:assert/strict');
const {randomUUID} = require('node:crypto');
const {createServer} = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const {sandbox} = require('./accounts-db-fixture.cjs');
const load = require('./load-book-model.cjs');
const {chromium,webkit} = require(process.env.JOURNEY_PLAYWRIGHT || 'playwright');

async function listen(server) {
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  return 'http://127.0.0.1:'+server.address().port;
}

function localBackend({ids,fn,profile,commit},password) {
  const users=[ids.a,ids.c].map((id,i)=>({id,email:['a','c'][i]+'@fictional.test',
    email_confirmed_at:new Date().toISOString(),role:'authenticated',aud:'authenticated'}));
  const sessions=new Map();
  return createServer(async(req,res)=>{
    res.setHeader('Content-Type','application/json');
    const send=(value,status=200)=>{res.statusCode=status;res.end(JSON.stringify(value));};
    try{
      const url=new URL(req.url,'http://127.0.0.1');
      let raw='';
      for await(const part of req)raw+=part;
      const body=JSON.parse(raw||'{}');
      if(url.pathname==='/auth/v1/token'&&body.password===password){
        const user=users.find(u=>u.email===body.email);
        if(user){
          const token=randomUUID();
          sessions.set(token,user);
          return send({user,access_token:token,expires_in:3600,token_type:'bearer',refresh_token:randomUUID()});
        }
      }
      const actor=sessions.get(req.headers.authorization?.slice(7));
      if(!actor)return send({message:'Unknown test session'},401);
      const id=actor.id;
      switch(url.pathname){
        case '/auth/v1/user':return send(actor);
        case '/rest/v1/dt_profiles':{
          const data=await profile(id);
          return send(req.headers.accept?.includes('vnd.pgrst.object')?data:[data]);
        }
        case '/rest/v1/rpc/dt_connection_view':return send(await fn(id,'dt_connection_view'));
        case '/rest/v1/rpc/dt_library':return send(await fn(id,'dt_library',[body.include_shared??false]));
        case '/rest/v1/rpc/dt_read_document':return send(await fn(id,'dt_read_document',[body.document]));
        case '/rest/v1/rpc/dt_scope':return send(await fn(id,'dt_scope',[body.kind_name,body.include_content,body.entry_id??null]));
        case '/rest/v1/rpc/dt_commit_scope':
          assert.equal(body.kind_name,'journeys');
          assert.deepEqual(body.removals,[]);
          return send(await commit(id,body.kind_name,body.expected,body.changes));
        case '/rest/v1/rpc/dt_share':
          await fn(id,'dt_share',[body.document,body.allow_share]);
          return send(null,204);
        default:throw Error('Unexpected local request '+url.pathname);
      }
    }catch(error){console.error(error.message);send({message:'Fixture request failed'},500);}
  });
}

function sample() {
  const {createJourney,createCheckpointLetter,resolveJourneyPlan,makeJourneyBackup}=load('./journey-letters');
  const {sealLetter}=load('./letters');
  const timing=hours=>({wall:new Date(Date.now()+hours*3600000).toISOString().slice(0,16),zone:'UTC',occurrence:'earlier'});
  const journey=createJourney(resolveJourneyPlan({name:'Postmarked at midnight',dedication:'For every mile.',
    from:{name:'London',point:{lat:51.5,lon:-.12}},to:{name:'Lisbon',point:{lat:38.72,lon:-9.14}},
    departure:timing(-1),arrival:timing(3)}));
  journey.checkpoints.forEach((stop,i)=>{
    const letter=createCheckpointLetter(journey,i);
    letter.pages[0].text='Letter number '+(i+1);
    stop.letter=i===1?letter:sealLetter(letter,Date.now());
  });
  return makeJourneyBackup(journey);
}

const button=(page,name)=>page.getByRole('button',{name,exact:true});
async function shot(page,name){
  if(!process.env.JOURNEY_SHOTS)return;
  await fs.mkdir(process.env.JOURNEY_SHOTS,{recursive:true});
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:path.join(process.env.JOURNEY_SHOTS,name+'.png'),animations:'disabled',
    style:'nextjs-portal {display:none!important}'});
}
async function run({ids,fn,request,db,listing},origin,password) {
  const invitation=await request(ids.a,ids.c);
  await fn(ids.c,'dt_connection_action',['accept',invitation.id]);
  await db.exec('update public.dt_profiles set onboarded=true');
  const browsers=[];
  const errors=[];
  async function session(engine,width,name){
    const browser=await engine.launch(engine===chromium?{executablePath:process.env.JOURNEY_CHROMIUM}:{});
    browsers.push(browser);
    const page=await browser.newPage({viewport:{width,height:width===390?844:960},
      hasTouch:width===390,isMobile:width===390,reducedMotion:'reduce'});
    page.setDefaultTimeout(20000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(origin+'/login');
    await page.getByLabel('Email address').fill(name+'@fictional.test');
    await page.getByLabel('Password',{exact:true}).fill(password);
    await button(page,'Sign in').click();
    await page.waitForURL('**/my-space');
    assert.equal((await (await page.request.get(origin+'/api/account-session')).json()).id,ids[name]);
    return page;
  }
  try {
    const sender=await session(chromium,1440,'a');
    const recipient=await session(webkit,390,'c');
    console.log('Independent sender and recipient sessions ready.');
    await sender.goto(origin+'/journey-letters?space=mine');
    await button(sender,'Import backup').waitFor();
    await sender.getByLabel('Import Journeys backup').setInputFiles({
      name:'sample.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(sample()))});
    const review=button(sender,'Review sharing ↗');
    await review.waitFor();
    const [{id}]=await listing(ids.a);
    assert.deepEqual(await listing(ids.c,true),[]);
    await review.click();
    await sender.waitForURL('**/my-space/memory/'+id);
    await sender.getByText(/Sharing lets Casey/).waitFor();
    await sender.getByText('Private draft',{exact:true}).waitFor();
    await shot(sender,'Sharing');
    await button(sender,'Share with Casey').click();
    await button(sender,'Keep private').waitFor();
    await sender.getByRole('link',{name:'Return to this journey'}).click();
    await sender.locator('.jl-saved-title h1',{hasText:'Postmarked at midnight'}).waitFor();
    await review.click();
    await button(sender,'Keep private').waitFor();
    await recipient.goto(origin+'/our-space');
    await recipient.getByRole('link',{name:/Open Postmarked at midnight/}).tap();
    await recipient.waitForURL('**/our-space/memory/'+id);
    await button(recipient,'Open envelope 1').waitFor();
    const shared=await fn(ids.c,'dt_read_document',[id]);
    assert.doesNotMatch(JSON.stringify(shared),/Letter number [2456]/);
    assert.equal(await button(recipient,'Open envelope 2').count(),0);
    await recipient.locator('[data-route-index="3"]').tap();
    await recipient.locator('[data-countdown]').waitFor();
    await recipient.setViewportSize({width:320,height:740});
    assert.equal(await recipient.evaluate(()=>document.documentElement.scrollWidth),320);
    await recipient.setViewportSize({width:390,height:844});
    const top=(await recipient.locator('.jr-nav').boundingBox()).y;
    assert.ok(top>=60&&top<=84,'Reader should sit just below the fixed mobile header, got '+top);
    await shot(recipient,'Shared-waiting');
    assert.equal(await recipient.evaluate(()=>document.documentElement.scrollWidth),390);
    console.log('Sender review, sharing, workspace return, recipient map and locked envelope passed.');
    await recipient.context().setOffline(true);
    // Move the real database schedule forward while the recipient is away.
    const {payload}=await fn(ids.a,'dt_read_document',[id]);
    const {resolveRelease}=load('./letter-time');
    payload.checkpoints[3].custom=resolveRelease({wall:new Date(Date.now()-300000).toISOString().slice(0,16),
      zone:'UTC',occurrence:'earlier'});
    const result=await sender.request.post(origin+'/api/private-space',{headers:{origin,'x-dear-account':ids.a},
      data:{action:'save',kind:'journeys',expected:1,changes:[payload],removals:[],metadata:{}}});
    assert.equal(result.status(),200);
    await recipient.context().setOffline(false);
    await button(recipient,'Release the seal').tap();
    await recipient.getByText('Letter number 4',{exact:true}).waitFor();
    await shot(recipient,'Shared-open');
    await button(recipient,'← Back to envelopes').tap();
    await recipient.locator('[data-route-index="3"]:focus').waitFor();
    await button(recipient,'Open envelope 4').tap();
    await button(recipient,'Release the seal').tap();
    await recipient.getByText('Letter number 4',{exact:true}).waitFor();
    await button(sender,'Keep private').click();
    await button(sender,'Share with Casey').waitFor();
    await recipient.evaluate(()=>window.dispatchEvent(new Event('focus')));
    await recipient.getByText(/no longer shared with you/).waitFor();
    assert.equal(await recipient.getByText('Letter number 4',{exact:true}).count(),0);
    assert.equal(await fn(ids.c,'dt_read_document',[id]),null);
    // The sender still has the original recipient's confirmation form open.
    await fn(ids.c,'dt_connection_action',['disconnect',null]);
    const changed=await request(ids.a,ids.b);
    await fn(ids.b,'dt_connection_action',['accept',changed.id]);
    await button(sender,'Share with Casey').click();
    await sender.waitForURL('**/my-space/memory/'+id+'?message=try');
    assert.deepEqual(await listing(ids.b,true),[]);
    assert.deepEqual(errors,[]);
    console.log('Offline release, reconnect, reading, restored focus, revocation and stale partner check passed.');
  } finally {await Promise.all(browsers.map(b=>b.close()));}
}

sandbox(async fixture=>{
  const password=randomUUID();
  const backend=localBackend(fixture,password);
  const server=createServer();
  let app;
  try {
    const origin=await listen(server);
    Object.assign(process.env,{NEXT_PUBLIC_SUPABASE_URL:await listen(backend),
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'local-test',SUPABASE_SECRET_KEY:'local-test',
      DEAR_TOMORROW_APP_URL:origin,NEXT_TELEMETRY_DISABLED:'1',NODE_ENV:'development'});
    app=require('next')({dev:true,hostname:'127.0.0.1',port:server.address().port,webpack:true});
    await app.prepare();
    server.on('request',app.getRequestHandler());
    server.on('upgrade',app.getUpgradeHandler());
    // Compile the routes before opening a browser to avoid dev-server reloads.
    for(const route of ['/login','/my-space','/my-space/memory/'+fixture.ids.a,
      '/our-space','/our-space/memory/'+fixture.ids.a,'/journey-letters','/api/account-session','/api/private-space']){
      await fetch(origin+route,{redirect:'manual'});
    }
    await run(fixture,origin,password);
  } finally {
    server.close();backend.close();
    await app?.close();
  }
}).then(()=>process.exit(0),error=>{console.error(error);process.exit(1);});
