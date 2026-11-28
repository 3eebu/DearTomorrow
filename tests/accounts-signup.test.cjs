const assert=require('node:assert/strict');
const {test}=require('node:test');
const {loadServerModule}=require('./phase4-server-fixture.cjs');

const origin='https://preview.example.test';
const endpoint=origin+'/signup/submit';
const form=new URLSearchParams({name:'Fictional Reader',email:'fictional@example.test',password:'fictional-password'});

function route(signUp,recordAuthError=()=>{}) {
  return loadServerModule('src/app/signup/submit/route.ts',{
    'next/server':{NextResponse:{redirect:(destination,init)=>new Response(null,{
      ...init,headers:{...init.headers,Location:destination.href},
    })}},
    '@/lib/accounts/config':{
      appOrigin:()=>origin,
      matchesHostedOrigin:host=>host===new URL(origin).host,
      supabaseConfig:()=>({}),
    },
    '@/lib/accounts/form-fields':loadServerModule('src/lib/accounts/form-fields.ts'),
    '@/lib/accounts/identity':loadServerModule('src/lib/accounts/identity.ts'),
    '@/lib/accounts/request-body':loadServerModule('src/lib/accounts/request-body.ts'),
    '@/lib/accounts/server':{accountClient:async()=>({auth:{signUp}})},
    '@/lib/accounts/service-events':{recordAuthError},
  },{URL,URLSearchParams}).POST;
}

function request(headers={},body=form) {
  return new Request(endpoint,{method:'POST',headers:{host:new URL(origin).host,origin,...headers},body});
}

test('native signup uses the canonical email callback even with a previous build action header',async()=>{
  let calls=0;
  const send=route(async input=>{
    calls++;
    assert.equal(input.email,'fictional@example.test');
    assert.equal(input.options.data.display_name,'Fictional Reader');
    assert.equal(input.options.emailRedirectTo,origin+'/auth/confirm');
    return {data:{session:null,user:null},error:null};
  });
  const result=await send(request({'next-action':'00'+'a'.repeat(40)}));
  assert.equal(result.status,303);
  assert.equal(result.headers.get('location'),origin+'/login?message=verification');
  assert.equal(result.headers.get('cache-control'),'private, no-store');
  assert.equal(calls,1);
});

test('signup rejects wrong origins, non-form requests, and oversized bodies before Auth',async()=>{
  const send=route(()=>assert.fail('Invalid request reached Supabase.'));
  assert.equal((await send(request({origin:'https://unrelated.example.test'}))).status,403);
  assert.equal((await send(request({origin:'null'}))).status,403);
  assert.equal((await send(request({host:'unrelated.example.test'}))).status,403);
  assert.equal((await send(request({'content-type':'text/plain'},'details'))).status,415);
  assert.equal((await send(request({},new URLSearchParams({name:'x'.repeat(8192)})))).status,413);
});

test('signup returns safe redirects on provider rejection, rate limit, and an unexpected failure',async()=>{
  for(const [status,destination] of [
    [422,'/login?message=verification'],
    [429,'/signup?message=signup-rate'],
    [500,'/signup?message=try'],
    [undefined,'/signup?message=try'],
  ]) {
    const recorded=[];
    const send=route(async()=>{
      if(status===undefined)throw new Error('private provider details');
      return {data:null,error:{status}};
    },value=>recorded.push(value));
    const result=await send(request());
    assert.equal(result.status,303);
    assert.equal(result.headers.get('location'),origin+destination);
    assert.deepEqual(recorded,[status]);
  }
});
