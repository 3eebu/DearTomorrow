const {test}=require('node:test');
const assert=require('node:assert/strict');
const {orchard,fruit,fruits,advance,drop,swap,aimAt,floor,brim,step,last,left,right,swapGoal}=require('./load-book-model.cjs')('./watermelon');

function run(s,seconds){
  for(let i=0;i<Math.round(seconds/step);i++)advance(s);
}
function basket(...items){
  return {...orchard(()=>0),items,sleep:false,quiet:0};
}

test('the empty board offers two cherries and no phantom matches',()=>{
  for(const value of [0,.4,.85]){
    const s=orchard(()=>value);
    assert.equal(s.items.length,0);
    assert.equal(s.current,0);
    assert.equal(s.next,0);
    assert.equal(swap(s),false);
    aimAt(s,139);
    assert.equal(drop(s),true);
    assert.equal(drop(s),false);
    assert.equal(swap(s),false);
    run(s,1.5);
    assert.equal(s.score,0);
    assert.equal(drop(s),true);
    run(s,1.5);
    assert.equal(s.merges,1);
    assert.equal(s.score,5);
    assert.equal(s.items.length,1);
    assert.equal(fruits[s.items[0].level].name,'Strawberry');
    assert.equal(s.drops,2);
    assert.equal(s.warning,0);
  }
});

test('every pair produces the next portrait and matching collision diameter',()=>{
  const diameters=[47,68,97,107,137,164,165,231,276,388,450];
  assert.deepEqual(Array.from(fruits,f=>2*f.r),diameters);
  for(let i=0;i<last;i++){
    const s=basket(fruit(i,280,600),fruit(i,280+fruits[i].r,600));
    advance(s);
    assert.equal(s.items.length,1);
    assert.equal(s.items[0].level,i+1);
  }
});

test('swap exchanges the queue, respects the wall and recharges after five matches',()=>{
  const s=orchard(()=>0);
  drop(s);
  run(s,1);
  const {current,next}=s;
  aimAt(s,-100);
  assert.equal(s.aim,left+fruits[current].r);
  assert.equal(swap(s),true);
  assert.equal(s.aim,left+fruits[next].r);
  assert.equal(s.current,next);
  assert.equal(s.next,current);
  assert.equal(swap(s),false);
  aimAt(s,999);
  assert.equal(s.aim,right-fruits[next].r);
  for(let n=1;n<=swapGoal;n++){
    s.items=[fruit(0,150,325),fruit(0,150,350)];
    s.sleep=false;
    advance(s);
    assert.equal(s.charge,n);
    assert.equal(swap(s),n===swapGoal);
  }
});

test('a growing fruit can chain immediately without duplicating points',()=>{
  const s=basket(fruit(0,160,320),fruit(0,192,320),fruit(1,176,360));
  advance(s);
  assert.equal(s.items.length,1);
  assert.equal(s.items[0].level,2);
  assert.equal(s.score,20);
  run(s,2);
  assert.equal(s.score,20);
  assert.equal(s.sleep,true);
});

test('growing a watermelon counts it and a pair clears for a bonus',()=>{
  const s=basket(fruit(last-1,120,330),fruit(last-1,247,330));
  advance(s);
  assert.equal(s.watermelons,1);
  assert.equal(s.items[0].level,last);
  s.items.push(fruit(last,305,330));
  const before=s.score;
  advance(s);
  assert.equal(s.items.length,0);
  assert.equal(s.score,before+1000);
});

test('a falling fruit can enter the basket and a rescued stack resets the warning',()=>{
  const s=basket(fruit(1,100,50,false));
  run(s,.2);
  assert.equal(s.warning,0);
  s.items=[fruit(1,100,brim)];
  s.sleep=true;
  run(s,1.8);
  assert.ok(s.warning>0&&!s.over);
  s.items[0].y=floor-21;
  advance(s);
  assert.equal(s.warning,0);
  s.items[0].y=brim;
  run(s,2.1);
  assert.equal(s.over,true);
  assert.equal(swap(s),false);
  assert.equal(drop(s),false);
});

test('a loaded column at rest puts the simulation to sleep',()=>{
  let base=floor;
  const s=basket(...[4,3,2,1,0].map(i=>{
    const f=fruit(i,200,base-fruits[i].r);
    base-=2*fruits[i].r;
    return f;
  }));
  run(s,2);
  assert.equal(s.sleep,true);
  assert.equal(drop(s),true);
  assert.equal(s.sleep,false);
});

test('seeded full rounds stay inside the walls, score and finish',()=>{
  for(let seed=1;seed<=4;seed++){
    let k=seed;
    const random=()=>((k=Math.imul(1664525,k)+1013904223>>>0)/4294967296);
    const s=orchard(random);
    for(let n=0;n<500&&!s.over;n++){
      aimAt(s,random()*right);
      drop(s);
      run(s,.68);
      for(const f of s.items){
        const r=fruits[f.level].r;
        assert.ok(f.x>=left+r&&f.x<=right-r&&f.y<=floor-r);
      }
    }
    assert.ok(s.over&&s.merges>0&&s.score>0);
  }
});
