const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const load=require('../scripts/living-world-l2/read-model.cjs');
const {collect,initial,volumes,rows,bookWidth,bookPositions,moveVolume,visible,belongs,textureUrl}=load('./model');
const {omissions}=load('./presets');
const scene=collect(initial), byId=new Map(scene.map(n=>[n.id,n]));
const ids=(nodes)=>Array.from(nodes,n=>n.id);
test('all room instances have complete painted sources or named optical passes, and acyclic mounts',()=>{
  assert.equal(scene.length,byId.size);
  for(const n of scene){
    assert.ok(n.group||n.art||n.effect,n.id);assert.ok(n.box.every(Number.isFinite)&&n.box[2]>0&&n.box[3]>0,n.id);
    if(n.art)assert.ok(fs.existsSync('public'+textureUrl(n.art)),n.art);
    const chain=new Set([n.id]);let child=n;
    while(child.parent){assert.ok(!chain.has(child.parent),n.id);chain.add(child.parent);child=byId.get(child.parent);assert.ok(child,n.id);}
    if(n.surface)assert.ok(byId.has(n.surface),n.id);
    assert.equal(visible(n,new Set([n.id]),byId),false);
  }
  assert.ok(!scene.some(n=>n.art==='l1:room'));
});
test('shelf backing, surfaces, volumes and occluding front edges are independent',()=>{
  const empty=omissions('Empty bookshelf',scene,byId),stack=ids(scene);
  assert.equal(scene.filter(n=>n.tag==='volume').length,volumes.length);
  for(const r of rows){
    assert.ok(visible(byId.get('surface-'+r),empty,byId));assert.ok(visible(byId.get('edge-'+r),empty,byId));
    for(const {book} of bookPositions(volumes,r)){
      const n=byId.get(book.id);assert.ok(!visible(n,empty,byId));assert.equal(n.title,book.title);
      assert.equal(n.box[2],bookWidth(book));assert.ok(stack.indexOf(n.surface)<stack.indexOf(n.id)&&stack.indexOf(n.id)<stack.indexOf('edge-'+r));
    }
  }
  const moved=moveVolume(volumes,'volume-1','middle');assert.equal(moved[0].id,volumes[0].id);
  assert.equal(moved[0].row,'middle');assert.equal(volumes[0].row,'upper');
  const full=[...volumes,...Array.from({length:20},(_,i)=>({...volumes[0],id:'extra'+i,row:'lower'}))];
  assert.equal(moveVolume(full,'volume-1','lower'),full);
});
test('chest and gift contents sit behind front walls, and cabinets and drawers move independently',()=>{
  for(const [id,rear,front] of [['chest','chest-body','chest-front'],['gift','gift-body','gift-front']]){
    const stack=ids(scene);
    assert.ok(stack.indexOf(rear)<stack.indexOf(id+'-lining')&&stack.indexOf(id+'-space')<stack.indexOf(front));
    assert.ok(stack.indexOf(front)<stack.indexOf(id+'-lid'));
  }
  assert.ok(!visible(byId.get('gift-ribbon'),new Set(['gift-lid']),byId));
  const opened=collect({...initial,openFurniture:['drawer-top','cabinet-center'],chest:true,gift:true});
  const get=id=>opened.find(n=>n.id===id);
  assert.equal(get('cabinet-left-door').art,'door');assert.equal(get('cabinet-center-door').art,'door-open');
  assert.equal(get('drawer-middle-lining').opacity,0);assert.equal(get('drawer-top-lining').opacity,1);
  assert.equal(get('chest-lid').joint.kind,'hinge');assert.equal(get('gift-lid').joint.kind,'lift');
  assert.equal(get('drawer-top-front').joint.kind,'slide');
  assert.equal(get('chest-lid').art,'chest-lid-open');assert.equal(get('gift-lid').art,'gift-open-lid');
  assert.ok(belongs(get('drawer-top-pull'),'drawer-top-front',byId));
});
test('room removal presets expose the original supports under objects',()=>{
  const rooms=preset=>scene.filter(n=>!n.group&&visible(n,omissions(preset,scene,byId),byId));
  assert.ok(rooms('Empty architecture').every(n=>n.category==='Architecture'));
  assert.ok(!rooms('Without chair').some(n=>belongs(n,'chair',byId)));
  assert.ok(rooms('Bare bench').some(n=>n.id==='bench-base'));
  assert.ok(!rooms('Bare desktop').some(n=>n.id==='desk-bouquet'));
  assert.ok(rooms('Without rugs').some(n=>n.id==='ginger'));
  assert.ok(!rooms('Without cats').some(n=>n.category==='Pets'));
});
