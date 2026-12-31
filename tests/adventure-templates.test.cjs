const test=require('node:test');
const assert=require('node:assert/strict');
const load=require('./load-book-model.cjs');
const {adventures,templatePages,templateCover,guidedLayout}=load('./adventure-templates');
const {createBook,validateBook}=load('./memory-books');
const {wrapBook,unwrapBook}=load('./wrapped-book');

test('every Adventure Book template is an independent editable book with seven guided pages',()=>{
  assert.equal(new Set(adventures.map(t=>t.occasion)).size,5);
  const ids=new Set();
  for(const theme of adventures) for(const [w,h] of [[100,320],[152,203],[203,203],[254,203],[320,100]]) {
    const ratio=w/h;
    const book=validateBook({...createBook(theme.title,w,h,theme.colour,'linen',true),
      cover:templateCover(theme),...templatePages(theme,ratio),bookmaking:{version:1,desk:'memory'}});
    assert.equal(book.chapters.length,4);
    assert.equal(book.pages.length,7);
    const copy=unwrapBook(JSON.parse(JSON.stringify(wrapBook(book))));
    for(const [i,page] of book.pages.entries()) {
      assert.ok(page.deskGuide.prompt);
      assert.equal(copy.pages[i].deskGuide,undefined);
      assert.equal(copy.pages[i].elements[0].text,theme.leaves[i][0]);
      assert.equal(copy.pages[i].elements[1].sticker,theme.leaves[i][2]);
      const boxes=guidedLayout(ratio,page.deskGuide.layout==='photo');
      for(const element of [page,...page.elements]) {
        assert.ok(!ids.has(element.id));
        ids.add(element.id);
      }
      for(const box of [...page.elements,boxes.photo,boxes.writing]) {
        assert.ok(box.x>=0 && box.y>=0 && box.x+box.width<=100 && box.y+box.height<=100);
      }
    }
  }
});

test('invalid desk hints are rejected before display',()=>{
  const book=createBook('Notes',200,200,'#123123','linen',true);
  for(const deskGuide of [null,{layout:'poster',prompt:'Hi'},{layout:'letter',prompt:42}]){
    book.pages[0].deskGuide=deskGuide;
    assert.throws(()=>validateBook(book));
  }
});
