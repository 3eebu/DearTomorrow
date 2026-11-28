const assert=require('node:assert/strict');
const {chromium}=require(process.env.ACCOUNTS_PLAYWRIGHT||'playwright');
const fs=require('node:fs/promises');
const path=require('node:path');

const base=process.env.ACCOUNTS_URL||'http://127.0.0.1:3002';
const shots=process.env.ACCOUNTS_SHOTS;
const expectGoogle=process.env.ACCOUNTS_EXPECT_GOOGLE==='true';
const oldActionId='00'+'a'.repeat(40);

async function checkSignupSubmission(browser) {
  const page=await browser.newPage();
  let submissions=0;
  let releaseRequest;
  const waitForRelease=new Promise(resolve=>{releaseRequest=resolve;});
  const isSignupPost=request=>request.url()===base+'/signup/submit'&&request.method()==='POST';
  await page.route(base+'/signup/submit',async route=>{
    if(route.request().method()!=='POST')return route.continue();
    submissions++;
    assert.equal(route.request().isNavigationRequest(),true);
    assert.equal(route.request().headers()['next-action'],undefined);
    await waitForRelease;
    await route.continue();
  });
  try {
    await page.goto(base+'/signup',{waitUntil:'networkidle'});
    // Whitespace passes native required-field checks and fails server validation before any email is sent.
    await page.getByLabel('Display name').fill(' ');
    await page.getByLabel('Email address').fill('fictional@example.test');
    await page.getByLabel('Password',{exact:true}).fill('fictional-password');
    const form=page.locator('main .dt-account-form');
    const firstRequest=page.waitForRequest(isSignupPost);
    const pending=await form.evaluate(async element=>{
      element.requestSubmit();
      element.requestSubmit();
      await new Promise(resolve=>setTimeout(resolve,0));
      const button=element.querySelector('button[type=submit]');
      element.requestSubmit();
      return {disabled:button.disabled,label:button.textContent.trim()};
    });
    assert.equal(pending.disabled,true);
    assert.match(pending.label,/^Creating account…/);
    await firstRequest;
    await page.waitForRequest(isSignupPost,{timeout:500})
      .then(()=>assert.fail('Another signup POST was sent while the first was pending.'),error=>{
        if(error.name!=='TimeoutError')throw error;
      });
    assert.equal(submissions,1);
    releaseRequest();
    await page.waitForURL(base+'/signup?message=details');
    assert.ok(await page.getByRole('button',{name:'Create account'}).isEnabled());
    await page.goto(base+'/signup?message=signup-rate');
    assert.ok(await page.getByText('If you just requested a confirmation email',{exact:false}).isVisible());
  } finally {
    releaseRequest();
    await page.close();
  }
}

async function checkOldActionRecovery(browser,{path,button,pendingLabel,heading,credentials=false}) {
  const page=await browser.newPage();
  const url=base+path;
  let posts=0;
  let releaseRequest;
  const waitForRelease=new Promise(resolve=>{releaseRequest=resolve;});
  await page.route(url,async route=>{
    const request=route.request();
    if(request.method()!=='POST')return route.continue();
    posts++;
    await waitForRelease;
    return route.continue({headers:{...request.headers(),'next-action':oldActionId}});
  });
  try {
    await page.goto(url,{waitUntil:'networkidle'});
    if(credentials)await page.getByLabel('Email address').fill('fictional@example.test');
    if(credentials==='password')await page.getByLabel('Password',{exact:true}).fill('fictional-password');
    const response=page.waitForResponse(result=>result.url()===url&&result.request().method()==='POST');
    const started=performance.now();
    await page.getByRole('button',{name:button,exact:true}).click();
    const pending=page.getByRole('button',{name:pendingLabel,exact:true});
    await pending.waitFor();
    assert.ok(await pending.isDisabled());
    assert.equal(await pending.getAttribute('aria-busy'),'true');
    console.log(`${button} pending feedback in ${Math.round(performance.now()-started)} ms with its response held.`);
    releaseRequest();
    const rejected=await response;
    assert.equal(rejected.status(),409);
    assert.equal(rejected.headers()['x-nextjs-action-not-found'],'1');
    await page.getByText('Reload this page to get the latest version, then try again.',{exact:true}).waitFor();
    const retry=page.getByRole('button',{name:'Try again',exact:true});
    assert.ok(await retry.evaluate(button=>button.getBoundingClientRect().height>=44));
    const refreshed=page.waitForNavigation();
    await retry.click();
    assert.equal((await refreshed).request().method(),'GET');
    await page.getByRole('heading',{name:heading,exact:true}).waitFor();
    assert.equal(posts,1);
  } finally {
    releaseRequest();
    await page.close();
  }
}

async function checkAccountNavRestore(browser) {
  const page=await browser.newPage();
  const sessionUrl=base+'/api/account-session';
  let requests=0;
  page.on('request',request=>{if(request.url()===sessionUrl)requests++;});
  try {
    await page.goto(base+'/login',{waitUntil:'networkidle'});
    assert.ok(requests>0);
    const before=requests;
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:false})));
    const restored=page.waitForResponse(response=>response.url()===sessionUrl);
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
    assert.equal((await restored).status(),200);
    assert.equal(requests,before+1);
  } finally {await page.close();}
}

async function run() {
  const browser=await chromium.launch({executablePath:process.env.ACCOUNTS_CHROMIUM});
  const errors=[];
  try {
    await checkSignupSubmission(browser);
    await checkAccountNavRestore(browser);
    await checkOldActionRecovery(browser,{path:'/login',button:'Sign in',pendingLabel:'Signing in…',heading:'Welcome back.',credentials:'password'});
    await checkOldActionRecovery(browser,{path:'/forgot-password',button:'Send recovery link',pendingLabel:'Sending recovery link…',heading:'Find your way back.',credentials:'email'});
    if(expectGoogle) {
      await checkOldActionRecovery(browser,{path:'/login',button:'Continue with Google',pendingLabel:'Connecting to Google…',heading:'Welcome back.'});
      await checkOldActionRecovery(browser,{path:'/signup',button:'Continue with Google',pendingLabel:'Connecting to Google…',heading:'Create your account'});
    }
    const noJs=await browser.newContext({javaScriptEnabled:false});
    const signup=await noJs.newPage();
    await signup.goto(base+'/signup');
    await signup.getByLabel('Display name').fill(' ');
    await signup.getByLabel('Email address').fill('fictional@example.test');
    await signup.getByLabel('Password',{exact:true}).fill('fictional-password');
    await signup.getByRole('button',{name:'Create account',exact:true}).click();
    await signup.waitForURL(base+'/signup?message=details');
    await noJs.close();
    for(const [width,height] of [[1440,1050],[820,1180],[390,844],[320,760]]) {
      const profile=await browser.newContext({viewport:{width,height},isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce'});
      const page=await profile.newPage();
      page.on('pageerror',error=>errors.push(error.message));
      for(const [route,title] of [['/signup','Create your account'],['/login','Welcome back.'],['/forgot-password','Find your way back.']]) {
        const response=await page.goto(base+route,{waitUntil:'networkidle'});
        assert.equal(response.status(),200);
        await page.getByRole('heading',{name:title,exact:true}).waitFor();
        await page.getByLabel('Email address').focus();
        assert.equal(await page.getByLabel('Email address').evaluate(element=>element===document.activeElement),true);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
        assert.equal(await page.locator('main input[name=username]').count(),0);
        const google=page.getByRole('button',{name:'Continue with Google',exact:true});
        assert.equal(await google.count(),expectGoogle&&route!=='/forgot-password'?1:0);
        const divider=page.getByText('or continue with',{exact:true});
        assert.equal(await divider.count(),await google.count());
        if(expectGoogle&&route!=='/forgot-password') {
          assert.ok(await google.isVisible());
          const primary=page.locator('main .dt-account-form button[type=submit]');
          assert.ok(await primary.evaluate(button=>{
            const provider=document.querySelector('.dt-social-google');
            return button.form!==provider.form && Boolean(button.compareDocumentPosition(provider)&Node.DOCUMENT_POSITION_FOLLOWING);
          }));
        }
        assert.equal(await page.getByRole('button',{name:'Continue with Apple',exact:true}).count(),0);
        if(shots&&route!=='/forgot-password') {
          await fs.mkdir(shots,{recursive:true});
          await page.evaluate(()=>{document.activeElement?.blur();return document.fonts.ready;});
          await page.screenshot({path:path.join(shots,route.slice(1)+'-'+width+'.png'),fullPage:true});
        }
      }
      await page.goto(base+'/signup');
      for (const [name,route,title] of [
        ['privacy information','/privacy','Privacy'],
        ['service information','/terms','Service information'],
      ]) {
        await page.getByRole('main').getByRole('link',{name,exact:true}).click();
        await page.waitForURL(base+route);
        await page.getByRole('heading',{name:title,exact:true}).waitFor();
        assert.ok(await page.getByText('Draft for review.',{exact:true}).isVisible());
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
        await page.getByRole('link',{name:'Go to registration'}).click();
        await page.waitForURL(base+'/signup');
      }
      for(const route of ['/my-space','/our-space','/settings','/connect','/welcome',
        '/my-space/memory/396cf2e5-0ad2-4cbb-8d48-7587ee731dfe','/our-space/memory/396cf2e5-0ad2-4cbb-8d48-7587ee731dfe',
        '/letters?space=mine','/memory-books?space=mine','/memory-tree?space=mine','/journey-letters?space=mine']) {
        await page.goto(base+route);
        await page.waitForURL('**/login');
      }
      await profile.close();
    }
    const page=await browser.newPage({viewport:{width:1440,height:1050},reducedMotion:'reduce'});
    page.on('pageerror',error=>errors.push(error.message));
    for(const route of ['/','/about','/how-it-works','/letters','/memory-books','/memory-tree','/journey-letters']) {
      assert.equal((await page.goto(base+route)).status(),200,route);
      await page.locator('main h1').first().waitFor();
      if(route==='/'||route==='/about') {
        const footer=page.getByRole('navigation',{name:'Footer navigation'});
        assert.equal(await footer.getByRole('link',{name:'Privacy',exact:true}).getAttribute('href'),'/privacy');
        assert.equal(await footer.getByRole('link',{name:'Service information',exact:true}).getAttribute('href'),'/terms');
      }
    }
    const unauthorized=await page.request.post(base+'/api/private-space',{
      headers:{origin:new URL(base).origin,'x-dear-account':'396cf2e5-0ad2-4cbb-8d48-7587ee731dfe'},
      data:{action:'scope',kind:'letters',content:true},
    });
    assert.equal(unauthorized.status(),401);
    assert.match(unauthorized.headers()['cache-control'],/no-store/);
    assert.equal((await page.request.post(base+'/api/private-space',{headers:{origin:'https://example.test'},data:{action:'scope'}})).status(),403);
    const callback=await page.request.get(base+'/auth/confirm?type=unsupported&token_hash=fictional&next=https://example.test',{maxRedirects:0});
    assert.equal(new URL(callback.headers().location).origin,new URL(base).origin);
    assert.equal(new URL(callback.headers().location).pathname,'/login');
    for(const [query,message] of [
      ['next=https://example.test','social-expired'],
      ['code=one&code=two','social-expired'],
      ['error=access_denied&error_description=untrusted&next=https://example.test','social-cancelled'],
      ['error_code=server_error','social-failed'],
    ]) {
      const result=await page.request.get(base+'/auth/callback?'+query,{maxRedirects:0});
      assert.equal(result.status(),307);
      assert.equal(result.headers().location,base+'/login?message='+message);
      assert.match(result.headers()['cache-control'],/no-store/);
      assert.equal(result.headers()['referrer-policy'],'no-referrer');
      assert.equal(result.headers()['set-cookie'],undefined);
    }
    const withoutVerifier=await page.request.get(base+'/auth/callback?code=00000000-0000-4000-8000-000000000000',{
      maxRedirects:0,
    });
    assert.equal(withoutVerifier.status(),307);
    assert.match(withoutVerifier.headers().location,/\/login\?message=social-(expired|unavailable)$/);
    assert.equal(new URL(withoutVerifier.headers().location).origin,new URL(base).origin);
    assert.equal(withoutVerifier.headers()['set-cookie'],undefined);
    assert.deepEqual(errors,[]);
    console.log('Native signup, duplicate submission prevention, stale action recovery, private route boundaries, and responsive account pages checked.');
  } finally {await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
