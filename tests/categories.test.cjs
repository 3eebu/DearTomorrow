const assert=require('node:assert/strict');
const {test}=require('node:test');
const load=require('./load-book-model.cjs');
const {classic,lobby,nextRound,review,target,finish,validMatch,validPoints,strings,topics}=load('./categories');
const players=['Ada','Mo','Ali'].map((name,i)=>({name,id:String(i).repeat(24)}));
const room={...lobby(players[0],classic),players};

test('Each other assigns one other sheet to everyone, while self review keeps your own',()=>{
  assert.equal(topics.length,14);
  assert.deepEqual(players.map((_,i)=>target(room,i)),[1,2,0]);
  assert.equal(target({...room,rules:{...classic,self:true}},2),2);
});

test('New letters, timed turns, running totals and a fresh rematch',()=>{
  let game=room;
  for (let i=0;i<5;i++) {
    game=nextRound(game,500,()=>0);
    assert.equal(game.deadline,60500);
    assert.equal(game.letters,'ABCDE'.slice(0,i+1));
    assert.ok(validMatch(game));
    const sheets=review(game,new Map([[players[0].id,[game.letters.at(-1)+'va']]]));
    game=finish(sheets);
    assert.equal(game.totals[0],(i+1)*10);
    assert.ok(validMatch(game));
  }
  const again=nextRound(game,1000);
  assert.equal(again.turn,1);
  assert.equal(again.totals[0],0);
  assert.notEqual(again.letters,'E');
});

test('Duplicates ignore case, whitespace and accents within the same category only',()=>{
  const game=nextRound(room,0,()=>0);
  const checked=review(game,new Map([
    [players[0].id,['Àda','Athens','Ape','']],
    [players[1].id,[' ada ','Paris','Ant','Ape']],
  ]));
  assert.deepEqual(Array.from(checked.sheets[0].points),[5,10,10,0]);
  assert.deepEqual(Array.from(checked.sheets[1].points),[5,0,10,10]);
  assert.deepEqual(Array.from(checked.sheets[2].points),[0,0,0,0]);
});

test('Reject malformed scores, blank bonuses and invalid room snapshots',()=>{
  assert.ok(!validPoints([10],['']));
  assert.ok(!validPoints([50],['Ada']));
  assert.ok(!strings(['x'.repeat(49)],1,48));
  for(const bad of [null,{}, {...room,players:[]},{...room,phase:'write'}, {...room,rules:{...classic,categories:[null]}}]){
    assert.ok(!validMatch(bad));
  }
});
