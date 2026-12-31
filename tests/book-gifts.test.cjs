const {test}=require('node:test');
const assert=require('node:assert/strict');
const {randomUUID,createHash}=require('node:crypto');
const {sandbox}=require('./accounts-db-fixture.cjs');

test('book gifts use validated immutable chunks and isolate owners, attempts, expiry and revocation',()=>sandbox(async({fn,act,ids,db})=>{
  const rpc=(name,...params)=>fn(null,name,params,'service_role');
  const chunks=['a 👋',' gift'];
  const digests=chunks.map(chunk=>createHash('sha256').update(chunk).digest('hex'));
  async function publish(password=null){
    const upload=randomUUID();
    for(const [i,chunk] of chunks.entries())await rpc('dt_stage_cloud_chunk',ids.a,upload,i,Buffer.from(chunk).toString('base64'));
    await assert.rejects(rpc('dt_publish_book_gift',ids.a,upload,digests.slice().reverse(),'Test',7,password),/Incomplete gift/);
    return rpc('dt_publish_book_gift',ids.a,upload,digests,'Test',7,password);
  }
  const link=await publish('verifier');
  for(const role of ['anon','authenticated']){
    await assert.rejects(act(ids.a,'select * from dt_private.book_gifts',[],role),/permission denied/);
    for(const [name,params] of [['dt_manage_book_gifts',[ids.a,null]],['dt_book_gift_access',[link,true]],
      ['dt_book_gift_part',[link,0]],['dt_publish_book_gift',[ids.a,randomUUID(),digests,'Test',7,null]]]){
      await assert.rejects(fn(ids.a,name,params,role),/permission denied/);
    }
  }
  assert.deepEqual(await rpc('dt_manage_book_gifts',ids.b,link),[]);
  const list=await rpc('dt_manage_book_gifts',ids.a,null);
  assert.equal(list[0].token,link);
  assert.equal(list[0].locked,true);
  assert.ok(!JSON.stringify(list).includes('verifier'));
  assert.deepEqual(await rpc('dt_book_gift_access',link,false),{locked:true});
  for(let i=0;i<8;i++) assert.equal((await rpc('dt_book_gift_access',link,true)).verifier,'verifier');
  assert.deepEqual(await rpc('dt_book_gift_access',link,true),{limited:true});
  await db.exec("update dt_private.book_gifts set window_start=now()-interval '6 minutes'");
  assert.equal((await rpc('dt_book_gift_access',link,true)).parts,2);
  assert.equal(Buffer.from(await rpc('dt_book_gift_part',link,0),'base64').toString(),chunks[0]);
  await rpc('dt_manage_book_gifts',ids.a,link);
  assert.equal(await rpc('dt_book_gift_access',link,true),null);
  assert.equal(await rpc('dt_book_gift_part',link,1),null);
  const expired=await publish();
  await db.exec("update dt_private.book_gifts set expires_at=now()-interval '1 second'");
  assert.equal(await rpc('dt_book_gift_part',expired,0),null);
  assert.equal(await rpc('dt_book_gift_access',expired,false),null);
  assert.equal((await db.query('select * from dt_private.book_gift_parts')).rows.length,0);
}));
