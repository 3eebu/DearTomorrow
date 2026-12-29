const assert = require('node:assert/strict');
const {test} = require('node:test');
const load = require('./load-book-model.cjs');
const {answerFor, newRound, grade, keyboardMarks, verdict} = load('./word-together');
const {games} = load('./games');

test('two players get the same answer, rematches get a new one', () => {
  assert.deepEqual(Array.from(games.find(game=>game.id === 'wordle-together').modes), ['Together']);
  assert.equal(answerFor('000000'), 'acorn');
  assert.equal(answerFor('123456'), 'chase');
  assert.throws(()=>answerFor('12345'));
  assert.throws(()=>answerFor('12345X'));
  let previous = '123456';
  for (let i=0;i<100;i++) {
    const code = newRound(previous);
    assert.match(code,/^\d{6}$/);
    assert.notEqual(answerFor(code),answerFor(previous));
    previous = code;
  }
});

test('exact matches reserve letters before other copies claim them', () => {
  assert.deepEqual(Array.from(grade('allee','apple')),['exact','near','absent','absent','exact']);
  assert.deepEqual(Array.from(grade('eerie','hello')),['absent','exact','absent','absent','absent']);
  assert.deepEqual(Array.from(grade('apple','apple')),Array(5).fill('exact'));
  const keys = keyboardMarks(['candy','actor','dance'],'cabin');
  assert.equal(keys.c,'exact');
  assert.equal(keys.n,'near');
  assert.equal(keys.y,'absent');
});

test('solve counts compare fairly, including ties and failed solves', () => {
  for (const [one,two,winner] of [[0,0,'word'],[3,3,'tie'],[0,6,'Player 2'],[6,0,'Player 1'],[6,2,'Player 2'],[1,5,'Player 1']]) {
    assert.ok(verdict(one,two).includes(winner));
  }
});
