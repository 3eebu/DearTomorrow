// Two browser sessions against the actual Next routes. Defaults to disposable
// PostgreSQL and simulated Auth, PostgREST and Storage. See --supabase below.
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
  const files=new Map();
  return createServer(async(req,res)=>{
    res.setHeader('Content-Type','application/json');
    const send=(value,status=200)=>{res.statusCode=status;res.end(JSON.stringify(value));};
    try{
      const url=new URL(req.url,'http://127.0.0.1');
      const parts=[];
      for await(const part of req)parts.push(part);
      const raw=Buffer.concat(parts);
      const prefix='/storage/v1/object/dear-tomorrow-private/';
      if(url.pathname.startsWith(prefix)){
        if(req.headers.authorization!=='Bearer local-test')return send({},403);
        const key=url.pathname.slice(prefix.length);
        assert.ok(key.startsWith(ids.a+'/journeys/'));
        if(req.method==='POST'){
          if(files.has(key))return send({statusCode:'409',message:'Already stored'},409);
          files.set(key,raw);
          return send({Key:key});
        }
        if(req.method!=='GET'||!files.has(key))return send({},404);
        res.setHeader('Content-Type','application/octet-stream');
        return res.end(files.get(key));
      }
      const body=raw.length?JSON.parse(raw.toString()):{};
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

const message='I saved you the window seat.';
const caption='The valley just before sunset';
const transcript='Two notes from the train.';
async function sample() {
  const {createJourney,createCheckpointLetter,resolveJourneyPlan,makeJourneyBackup}=load('./journey-letters');
  const {sealLetter}=load('./letters');
  const {voiceWav,VOICE_RATE}=load('./book-voice');
  const photo=await fs.readFile(path.join(__dirname,'../public/memory-tree/valley-small.webp'));
  const draft=await fs.readFile(path.join(__dirname,'../public/journeys/plane.webp'));
  const notes=Float32Array.from({length:VOICE_RATE},(_,i)=>
    .1*Math.sin(2*Math.PI*i*(i<VOICE_RATE/2?440:660)/VOICE_RATE)*Math.sin(2*Math.PI*i/VOICE_RATE)**2);
  const timing=hours=>({wall:new Date(Date.now()+hours*3600000).toISOString().slice(0,16),zone:'UTC',occurrence:'earlier'});
  const journey=createJourney(resolveJourneyPlan({name:'Postmarked at midnight',dedication:'For every mile.',
    from:{name:'London',point:{lat:51.5,lon:-.12}},to:{name:'Lisbon',point:{lat:38.72,lon:-9.14}},
    departure:timing(-1),arrival:timing(3)}));
  journey.checkpoints.forEach((stop,i)=>{
    const letter=createCheckpointLetter(journey,i);
    letter.pages[0].text='Letter number '+(i+1);
    if(i===1)letter.pages[0].photo={data:'data:image/webp;base64,'+draft.toString('base64'),caption:'Private draft photo',polaroid:true};
    if(i===3){
      letter.pages[0].text=message;
      letter.pages[0].photo={data:'data:image/webp;base64,'+photo.toString('base64'),caption,polaroid:true};
      letter.voice=voiceWav(notes,'Train chimes');
      letter.transcript=transcript;
    }
    stop.letter=i===1?letter:sealLetter(letter,Date.now());
  });
  return makeJourneyBackup(journey);
}

const button=(page,name)=>page.getByRole('button',{name,exact:true});
async function shot(page,name,fullPage=false){
  if(!process.env.JOURNEY_SHOTS)return;
  await fs.mkdir(process.env.JOURNEY_SHOTS,{recursive:true});
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:path.join(process.env.JOURNEY_SHOTS,name+'.png'),fullPage,animations:'disabled',
    style:'nextjs-portal {display:none!important}'});
}
async function run({ids,emails,request,connection,listing,read,confirmPrivate},origin,password) {
  const invitation=await request(ids.a,ids.c);
  await connection(ids.c,'accept',invitation.id);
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
    await page.getByLabel('Email address').fill(emails[name]);
    await page.getByLabel('Password',{exact:true}).fill(password);
    await button(page,'Sign in').click();
    await page.waitForURL('**/my-space');
    assert.equal((await (await page.request.get(origin+'/api/account-session')).json()).id,ids[name]);
    return page;
  }
  try {
    const sender=await session(chromium,1440,'a');
    const engine=process.argv.includes('--chrome-phone')?chromium:webkit;
    const recipient=await session(engine,390,'c');
    console.log('Independent sender and recipient sessions ready.');
    await sender.goto(origin+'/journey-letters?space=mine');
    await button(sender,'Import backup').waitFor();
    await sender.getByLabel('Import Journeys backup').setInputFiles({
      name:'sample.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(await sample()))});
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
    const fetchDocument=async(page,user,status=200)=>{
      const response=await page.request.post(origin+'/api/private-space',{headers:{origin,'x-dear-account':user},
        data:{action:'read',document:id}});
      assert.equal(response.status(),status);
      assert.match(response.headers()['cache-control'],/no-store/);
      return response.json();
    };
    function assertLocked(doc){
      for(const index of [1,3,4,5])assert.equal(doc.payload.checkpoints[index].letter,null);
      assert.doesNotMatch(JSON.stringify(doc),/Letter number [2456]|\$dearMedia|data:image|data:audio|window seat|valley just|Train chimes|Two notes/);
    }
    assertLocked(await read(ids.c,id));
    assertLocked(await fetchDocument(recipient,ids.c));
    const stored=(await read(ids.a,id)).payload;
    const draft=stored.checkpoints[1].letter,scheduled=stored.checkpoints[3].letter;
    for(const object of [draft.pages[0].photo.data,scheduled.pages[0].photo.data,scheduled.voice.data]){
      assert.ok(object.$dearMedia.startsWith(ids.a+'/journeys/'+stored.id+'/'));
      if(confirmPrivate)await confirmPrivate(object.$dearMedia);
    }
    assert.equal(await button(recipient,'Open envelope 2').count(),0);
    await shot(recipient,'Shared-overview');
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
    // Resave through the app with the full media values, never the storage keys.
    const {payload}=await fetchDocument(sender,ids.a);
    const {resolveRelease}=load('./letter-time');
    const opens=Math.ceil((Date.now()+15000)/60000)*60000;
    const original=payload.checkpoints[3].custom;
    const due=resolveRelease({wall:new Date(opens).toISOString().slice(0,16),zone:'UTC',occurrence:'earlier'});
    async function reschedule(expected,custom){
      payload.checkpoints[3].custom=custom;
      const result=await sender.request.post(origin+'/api/private-space',{headers:{origin,'x-dear-account':ids.a},
        data:{action:'save',kind:'journeys',expected,changes:[payload],removals:[],metadata:{}}});
      assert.equal(result.status(),200);
    }
    await reschedule(1,due);
    const pending=await fetchDocument(recipient,ids.c);
    assert.equal(pending.gates[3].instant,opens);
    assertLocked(pending);
    await recipient.evaluate(()=>{
      Object.defineProperty(document,'hidden',{value:true,configurable:true});
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await recipient.context().setOffline(true);
    console.log('Private photo and audio withheld. Waiting for the real release minute.');
    await new Promise(resolve=>setTimeout(resolve,opens-Date.now()+1200));
    await recipient.context().setOffline(false);
    await recipient.waitForFunction(()=>navigator.onLine);
    await recipient.evaluate(()=>{
      delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await button(recipient,'Release the seal').tap();
    await recipient.getByText(message,{exact:true}).waitFor();
    const released=await fetchDocument(recipient,ids.c);
    for(const index of [1,4,5])assert.equal(released.payload.checkpoints[index].letter,null);
    assert.doesNotMatch(JSON.stringify(released),/\$dearMedia|\/storage\/v1\//);
    const letter=payload.checkpoints[3].letter;
    assert.ok(await recipient.getByAltText(caption).evaluate(async(img,source)=>{
      await img.decode();
      return img.naturalWidth>0&&img.src===source;
    },letter.pages[0].photo.data));
    const audio=recipient.locator('.lt-voice-reader audio');
    assert.ok(await audio.evaluate((el,source)=>el.src===source,letter.voice.data));
    await shot(recipient,'Shared-open');
    const played=await audio.evaluate(async el=>{
      el.muted=true;
      try{await el.play();return true;}catch{return false;}
    });
    if(played){
      await recipient.waitForFunction(()=>document.querySelector('.lt-voice-reader audio')?.ended);
      await recipient.getByText('Read the transcript').tap();
      console.log('Played the complete one-second audio attachment in '+engine.name()+'.');
    }else{
      assert.equal(engine,webkit,'Chrome must play the audio attachment.');
      await button(recipient,'Try playing again').waitFor();
      console.log('WebKit lacks WAV playback here. Checking the transcript fallback.');
    }
    await recipient.getByText(transcript,{exact:true}).waitFor();
    await recipient.locator('.lt-voice-reader').scrollIntoViewIfNeeded();
    await shot(recipient,'Shared-attachments');
    if(process.env.JOURNEY_SHOTS){
      await recipient.setViewportSize({width:1440,height:960});
      await recipient.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
      await shot(recipient,'Shared-desktop',true);
      await recipient.setViewportSize({width:390,height:844});
    }
    if(played){
      await audio.evaluate(el=>el.dispatchEvent(new Event('error')));
      await button(recipient,'Try playing again').tap();
      await recipient.waitForFunction(()=>document.querySelector('.lt-voice-reader audio')?.ended);
      assert.equal(await button(recipient,'Try playing again').count(),0);
    }
    await button(recipient,'← Back to envelopes').tap();
    await recipient.locator('[data-route-index="3"]:focus').waitFor();
    await button(recipient,'Open envelope 4').tap();
    await button(recipient,'Release the seal').tap();
    await recipient.getByText(message,{exact:true}).waitFor();
    // An online back/forward cache restore can happen without a focus change.
    // The same envelope must now hide its photo, voice and writing again.
    await reschedule(2,original);
    await recipient.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
    await recipient.locator('[data-countdown]').waitFor();
    assert.equal(await recipient.locator('.lt-voice-reader,.lt-page-photo').count(),0);
    assert.equal(await recipient.getByText(message,{exact:true}).count(),0);
    assertLocked(await fetchDocument(recipient,ids.c));
    await reschedule(3,due);
    // Three signals from one wake should only download the attachments once.
    let reads=0;
    function countReads(request){
      if(request.url()===origin+'/api/private-space'&&request.method()==='POST'&&
        request.postDataJSON()?.action==='read')reads++;
    }
    recipient.on('request',countReads);
    await recipient.evaluate(()=>{
      window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new Event('online'));
    });
    await button(recipient,'Release the seal').tap();
    await recipient.getByAltText(caption).evaluate(img=>img.decode());
    assert.ok(await audio.evaluate((el,source)=>el.src===source,letter.voice.data));
    recipient.off('request',countReads);
    assert.equal(reads,1);
    if(confirmPrivate)await confirmPrivate(scheduled.pages[0].photo.data.$dearMedia);
    await button(sender,'Keep private').click();
    await button(sender,'Share with Casey').waitFor();
    await recipient.evaluate(()=>window.dispatchEvent(new Event('focus')));
    await recipient.getByText(/no longer shared with you/).waitFor();
    assert.equal(await recipient.getByText(message,{exact:true}).count(),0);
    assert.equal(await recipient.locator('.lt-voice-reader audio,.lt-page-photo img').count(),0);
    assert.equal(await read(ids.c,id),null);
    assert.doesNotMatch(JSON.stringify(await fetchDocument(recipient,ids.c,404)),/payload|data:|\$dearMedia/);
    await shot(recipient,'Shared-revoked');
    // The sender still has the original recipient's confirmation form open.
    await connection(ids.c,'disconnect',null);
    const changed=await request(ids.a,ids.b);
    await connection(ids.b,'accept',changed.id);
    await button(sender,'Share with Casey').click();
    await sender.waitForURL('**/my-space/memory/'+id+'?message=try');
    assert.deepEqual(await listing(ids.b,true),[]);
    assert.deepEqual(errors,[]);
    console.log('Offline release, reconnect, reading, restored focus, page restore, revocation and stale partner check passed.');
  } finally {await Promise.all(browsers.map(b=>b.close()));}
}

const password=randomUUID()+'!a9';
async function walkthrough(fixture,{url,key,secret}){
  const server=createServer();
  let app;
  try {
    const origin=await listen(server);
    Object.assign(process.env,{NEXT_PUBLIC_SUPABASE_URL:url,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:key,SUPABASE_SECRET_KEY:secret,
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
    server.close();
    await app?.close();
  }
}

async function main(){
  if(process.argv.includes('--supabase'))return require('./journey-supabase-fixture.cjs')(password,walkthrough);
  await sandbox(async fixture=>{
    const backend=localBackend(fixture,password);
    try {
      await fixture.db.exec('update public.dt_profiles set onboarded=true');
      await walkthrough({...fixture,emails:{a:'a@fictional.test',c:'c@fictional.test'},
        read:(id,document)=>fixture.fn(id,'dt_read_document',[document]),
        connection:(id,operation,reference)=>fixture.fn(id,'dt_connection_action',[operation,reference]),
      },{url:await listen(backend),key:'local-test',secret:'local-test'});
    } finally {backend.close();}
  });
}
main().then(()=>process.exit(0),error=>{console.error(error);process.exit(1);});
