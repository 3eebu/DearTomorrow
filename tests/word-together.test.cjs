const assert = require('node:assert/strict');
const {test} = require('node:test');
const load = require('./load-book-model.cjs');
const {answerFor, newRound, grade, keyboardMarks, verdict} = load('./word-together');
const {games} = load('./games');
const {partyCode,readCode,isSeat,pattern,result} = load('./word-party');

test('party invitations avoid ambiguous characters and tolerate pasted separators', () => {
  const code = partyCode();
  assert.match(code,/^[A-HJ-NP-Z2-9]{8}$/);
  assert.equal(readCode(' '+code.slice(0,4).toLowerCase()+'-'+code.slice(4)),code);
  for (const invalid of ['','ABC','ABCDIO01','ABCDEFGHIJ']) assert.equal(readCode(invalid),'');
});

test('party snapshots accept only valid colour rows and terminal results', () => {
  const row = pattern(grade('allee','apple'));
  assert.equal(row,'21002');
  const seat = {id:'a'.repeat(32),peer:'b'.repeat(32),round:'123456',host:false,rows:[row]};
  assert.ok(isSeat(seat));
  assert.ok(!isSeat({...seat,round:''}));
  for (const rows of [['apple'],['00003'],['0'],Array(7).fill(row),['22222',row],[null]]) {
    assert.ok(!isSeat({...seat,rows}));
  }
  assert.equal(result([row]),null);
  assert.equal(result([row,'22222']),2);
  assert.equal(result(Array(6).fill(row)),0);
});

test('the host retries an unacknowledged rematch and stops after the guest switches rounds', () => {
  const ts = require('typescript');
  const source = require('node:fs').readFileSync(require.resolve('../src/app/games/wordle-together/party.ts'),'utf8');
  const {outputText} = ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
  const timers = new Map();
  const sent = [];
  const guest = {id:'1'.repeat(32),host:false,peer:'',round:'',rows:[]};
  const channel = {
    on(_,__,fn) { this.sync = fn; return this; },
    subscribe(fn) { fn('SUBSCRIBED'); },
    presenceState: () => ({guest:[guest]}),
    track: async state => { sent.push(state); return 'ok'; },
    send: async message => { sent.push(message.payload); return 'ok'; },
  };
  const exports = {};
  const mocks = {
    '@supabase/supabase-js': {createClient:()=>({channel:()=>channel})},
    '@/lib/accounts/config': {supabaseConfig:()=>({})},
    '@/lib/word-party': load('./word-party'),
    '@/lib/word-together': load('./word-together'),
  };
  require('node:vm').runInNewContext(outputText,{
    exports,require:name=>mocks[name],crypto:require('node:crypto').webcrypto,
    window:{setTimeout(fn,ms) { timers.set(ms,fn); return ms; },clearTimeout:ms=>timers.delete(ms)},
  });
  const room = exports.connect({host:true,code:partyCode()},()=>{},assert.fail);
  room.start();
  assert.equal(sent.at(-1).round,'');
  guest.peer = sent.at(-1).id;
  channel.sync();
  room.start();
  guest.round = sent.at(-1).round;
  guest.rows = ['22222'];
  channel.sync();
  room.submit(guest.round,['22222']);
  room.start();
  const rematch = sent.at(-1);
  assert.notEqual(guest.round,rematch.round);
  const count = sent.length;
  timers.get(2000)();
  assert.equal(sent.length,count+1);
  assert.deepEqual(sent.at(-1),rematch);
  guest.round = rematch.round;
  guest.rows = [];
  channel.sync();
  assert.equal(timers.size,0);
});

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
  assert.equal(verdict(2,3,true),'You win!');
  assert.equal(verdict(0,6,true),'Opponent wins!');
  for (const [one,two,winner] of [[0,0,'word'],[3,3,'tie'],[0,6,'Player 2'],[6,0,'Player 1'],[6,2,'Player 2'],[1,5,'Player 1']]) {
    assert.ok(verdict(one,two).includes(winner));
  }
});
