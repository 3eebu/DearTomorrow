const { test } = require('node:test');
const assert = require('node:assert/strict');
const load = require('./load-book-model.cjs');
const { createBook, newElement, validateBook } = load('./memory-books');
const { wrapBook, unwrapBook } = load('./wrapped-book');
const { voiceWav } = load('./book-voice');
const { newSurprise } = load('./book-surprises');

const make=()=>createBook('Us',180,240,'#643e4a','linen',false);
const wav=voiceWav(new Float32Array(320),'Tune');
test('closing notes are optional, bounded and independent of the opening message',()=>{
  const gift=wrapBook(make());
  assert.equal(unwrapBook(gift).gift.closing,undefined);
  const withNote=closing=>({...gift,book:{...gift.book,gift:{...gift.book.gift,message:'Welcome',closing}}});
  const book=unwrapBook(withNote('x'.repeat(1000)));
  const copy=unwrapBook(JSON.parse(JSON.stringify(wrapBook(book))));
  assert.equal(copy.gift.message,'Welcome');
  assert.equal(copy.gift.closing,'x'.repeat(1000));
  for(const bad of [null,[],123,'x'.repeat(1001)])assert.throws(()=>unwrapBook(withNote(bad)));
});
test('gift is a separate snapshot and includes deliberate surprises but no hidden layers or template assets',()=>{
  const book=make();
  const page=book.pages[1];
  const surprise=newSurprise('envelope');
  surprise.message.assetId='keepsake';
  page.elements.push({...newElement('surprise'),surprise},
    {...newElement('photo'),assetId:'private',hidden:true,text:'private note'},
    {...newElement('clip'),clipId:'deleted',opacity:0},
    {...newElement('clip'),clipId:'song',playerStyle:'waveform',assetId:'oldLabel'});
  for(const name of ['private','keepsake','oldLabel','unused'])book.assets[name]={name,data:'data:image/png;base64,AAAA'};
  book.templates=[{id:'draft',title:'Draft',page:{...page,elements:[{...newElement('clip'),clipId:'temp'}]}}];
  book.clips={song:wav.data,deleted:wav.data,temp:wav.data};
  book.voiceAssets={unused:wav};
  const before=JSON.stringify(book);
  const wrapped=wrapBook(book);
  const copy=unwrapBook(JSON.parse(JSON.stringify(wrapped)));
  assert.equal(JSON.stringify(book),before);
  assert.notEqual(copy.id,book.id);
  assert.equal(copy.gift.tag,'Something for you');
  assert.equal(copy.pages[1].elements.length,2);
  assert.ok(!copy.voiceAssets && !copy.templates);
  assert.deepEqual(Object.keys(copy.assets),['keepsake']);
  assert.deepEqual(Object.keys(copy.clips),['song']);
  assert.doesNotMatch(JSON.stringify(wrapped),/private note/);
  assert.throws(()=>unwrapBook(book));
  assert.throws(()=>unwrapBook({...wrapped,book:{...copy,gift:undefined}}));
});
test('film edit points and caption survive gifting and invalid cuts are rejected',()=>{
  const book=make();
  const film={start:.3,end:1.5,poster:.5,caption:'On the pier'};
  const card={...newElement('clip'),clipId:'clip',film};
  book.clips={clip:'data:video/webm;base64,GkXfowAAAAAA'};
  book.pages[1].elements.push(card);
  assert.deepEqual(unwrapBook(wrapBook(book)).pages[1].elements[0].film,film);
  for(const bad of [{start:-1},{end:.3},{poster:Infinity},{caption:'a'.repeat(501)}]){
    card.film={...film,...bad};
    assert.throws(()=>validateBook(book));
  }
  card.film=film;
  book.clips.clip=wav.data;
  assert.throws(()=>validateBook(book));
});
