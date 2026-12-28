const assert = require('node:assert/strict');
const {test} = require('node:test');
const {leaderboard, games} = require('./load-book-model.cjs')('./games');

const sample = {
  games: [{id:'one'}, {id:'two'}],
  players: [
    {alias:'Ann',region:'A',team:'ab'}, {alias:'Ben',region:'B',team:'ab'},
    {alias:'Cal',region:'A',team:'cd'}, {alias:'Dan',region:'A',team:'cd'},
    {alias:'Eli',region:'A',team:'e'},
  ],
  scores: [
    {alias:'Ann',game:'one',points:42}, {alias:'Ann',game:'one',points:10},
    {alias:'Ann',game:'two',points:8}, {alias:'Ben',game:'one',points:50},
    {alias:'Cal',game:'one',points:38}, {alias:'Dan',game:'two',points:3},
    {alias:'Eli',game:'one',points:80}, {alias:'Ann',game:'retired',points:900},
    {alias:'Mystery',game:'two',points:700}, {alias:'Cal',game:'two',points:NaN},
  ],
};
function ranks(category, game=null, data=sample) {
  return Array.from(leaderboard(data,{category,game,region:'A'}),row=>[row.rank,row.names.join('/'),row.points]);
}

test('overall totals use one best per released game with shared ranks for ties',()=>{
  assert.deepEqual(ranks('Worldwide'),[[1,'Eli',80],[2,'Ann',50],[2,'Ben',50],[4,'Cal',38],[5,'Dan',3]]);
  assert.deepEqual(ranks('Worldwide','two'),[[1,'Ann',8],[2,'Dan',3]]);
  assert.deepEqual(ranks('Worldwide','retired'),[]);
});
test('regional boards recalculate ranks within the chosen region',()=>{
  assert.deepEqual(ranks('Regional'),[[1,'Eli',80],[2,'Ann',50],[3,'Cal',38],[4,'Dan',3]]);
  assert.deepEqual(ranks('Regional','one'),[[1,'Eli',80],[2,'Ann',42],[3,'Cal',38]]);
});
test('couples need two participating partners and can be ranked overall or per game',()=>{
  assert.deepEqual(ranks('Couples'),[[1,'Ann/Ben',100],[2,'Cal/Dan',41]]);
  assert.deepEqual(ranks('Couples','one'),[[1,'Ann/Ben',92]]);
  assert.deepEqual(ranks('Couples','two'),[]);
  const players=sample.players.map(player=>player.alias==='Ben'?{...player,team:undefined}:player);
  assert.deepEqual(ranks('Couples',null,{...sample,players}),[[1,'Cal/Dan',41]]);
});
test('empty catalogues and empty score lists have no rankings',()=>{
  for(const category of ['Worldwide','Regional','Couples']){
    assert.deepEqual(ranks(category,null,{...sample,games:[]}),[]);
    assert.deepEqual(ranks(category,null,{games,players:[],scores:[]}),[]);
  }
});
