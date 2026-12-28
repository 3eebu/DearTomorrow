const assert = require('node:assert/strict');
const {randomUUID} = require('node:crypto');
const {createClient} = require('@supabase/supabase-js');
const {integrationTarget} = require('./accounts-supabase-target.cjs');

// Only called by the explicit --supabase walkthrough. Never accept an existing
// account, storage prefix or document ID from the environment.
module.exports = async function withSupabase(password, work) {
  const target=integrationTarget();
  assert.ok(target,'Specify an isolated test target as described in docs/ACCOUNTS.md.');
  const {url,key,secret}=target;
  const connect=token=>createClient(url,token,{auth:{persistSession:false,autoRefreshToken:false}});
  const admin=connect(secret);
  const bucket='dear-tomorrow-private';
  const storage=admin.storage.from(bucket);
  const clients=new Map();
  const ids={},emails={};
  async function checked(operation) {
    const {error,data}=await operation;
    if(error)throw new Error(error.message);
    return data;
  }
  const rpc=(id,name,args={})=>checked(clients.get(id).rpc(name,args));
  async function request(from,to) {
    const {dear_id}=await checked(clients.get(to).from('dt_profiles').select('dear_id').eq('id',to).single());
    const {match}=await rpc(from,'dt_find_account',{code:dear_id});
    assert.ok(match);
    assert.ok((await rpc(from,'dt_connection_action',{operation:'send',reference:match})).ok);
    return (await rpc(to,'dt_connection_view')).requests.find(row=>row.incoming&&row.status==='pending');
  }
  async function confirmPrivate(object) {
    assert.ok(object.startsWith(ids.a+'/journeys/'));
    assert.ok((await checked(storage.download(object))).size>0);
    for(const client of [clients.get(ids.c),connect(key)]) {
      const {data,error}=await client.storage.from(bucket).download(object);
      assert.ok(!data&&error&&[400,401,403,404].includes(Number(error.statusCode??error.status)),
        'Direct access to a private attachment must be refused.');
    }
  }
  async function cleanup([name,id]) {
    const {user}=await checked(admin.auth.admin.getUserById(id));
    assert.equal(user.email,emails[name]);
    const root=id+'/journeys';
    for(const folder of await checked(storage.list(root))) {
      assert.match(folder.name,/^[a-f0-9-]+$/);
      const prefix=root+'/'+folder.name;
      const files=await checked(storage.list(prefix));
      const paths=files.map(file=>{
        assert.match(file.name,/^[a-f0-9]{64}$/);
        return prefix+'/'+file.name;
      });
      if(paths.length)await checked(storage.remove(paths));
    }
    assert.deepEqual(await checked(storage.list(root)),[]);
    await checked(admin.rpc('dt_begin_delete',{actor:id}));
    await checked(admin.auth.admin.deleteUser(id));
  }
  try {
    for(const name of ['a','c','b']){
      const display=name==='c'?'Casey':name==='a'?'Sam':'Robin';
      const email=emails[name]='journey-'+randomUUID()+'@example.test';
      const {user}=await checked(admin.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{display_name:display}}));
      ids[name]=user.id;
      const client=connect(key);
      clients.set(user.id,client);
      assert.equal((await checked(client.auth.signInWithPassword({email,password}))).user.id,user.id);
      await rpc(user.id,'dt_profile_name',{name:display,finish:true});
    }
    await work({ids,emails,request,confirmPrivate,
      listing:(id,shared=false)=>rpc(id,'dt_library',{include_shared:shared}),
      read:(id,document)=>rpc(id,'dt_read_document',{document}),
      connection:(id,operation,reference)=>rpc(id,'dt_connection_action',{operation,reference}),
    },target);
  } finally {
    const results=await Promise.allSettled(Object.entries(ids).map(cleanup));
    const failures=results.filter(result=>result.status==='rejected');
    if(failures.length)throw new AggregateError(failures.map(result=>result.reason),'Fictional account cleanup failed');
    console.log('Removed test attachments and fictional accounts.');
  }
};
