// Use a fresh guest context. No real account, shelf or hosted service.
const {chromium}=require(process.env.STUDY_PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict');
const url=new URL('/memory-books',process.env.STUDY_URL||'http://127.0.0.1:3172');
assert.ok(['localhost','127.0.0.1'].includes(url.hostname));

async function run(browser) {
  const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  context.setDefaultTimeout(10000);
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  const click=name=>page.getByRole('button',{name,exact:true}).click();
  const note=p=>p.getByLabel('Write a memory on page 5',{exact:true});
  const saved=()=>page.locator('[data-book-tools] [role=status]').filter({hasText:'Saved on this device'}).waitFor();
  await page.goto(url.href);
  await click('＋ Create a book');
  await click('Browse templates');
  await click('Travel');
  await click('Use template');
  await click('Open my book');
  await click('Next page');
  await click('Next page');
  await note(page).fill('Fifth page');
  await click('Read my book →');
  await page.getByText('Page 4–5 of 7',{exact:true}).waitFor();
  await click('← Back to writing');
  await saved();

  // Simulate eight other books with 3 MiB of image data each. These assets
  // exercise storage only, so they are never decoded as photographs.
  await page.evaluate(()=>new Promise((resolve,reject)=>{
    const request=indexedDB.open('dear-tomorrow-memory-books');
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{
      const db=request.result, tx=db.transaction('library','readwrite');
      const store=tx.objectStore('library'),read=store.get('books');
      read.onsuccess=()=>{
        const original=read.result[0],books=[original];
        for(let i=1;i<=8;i++)books.push({...original,id:crypto.randomUUID(),title:'A trip '+i,
          updatedAt:'2026-01-01T00:00:00.000Z',
          assets:{coast:{name:'coast',data:'data:image/png;base64,'+'A'.repeat(3*1024*1024)}}});
        store.put(books,'books');
      };
      tx.oncomplete=()=>{db.close();resolve();};
      tx.onabort=()=>reject(tx.error);
    };
  }));
  await page.reload();
  await click('Continue editing');
  await note(page).waitFor();
  await page.evaluate(()=>{
    window.measures={longTasks:[],changes:[],mainWrites:0};
    new PerformanceObserver(list=>list.getEntries().forEach(e=>measures.longTasks.push(Math.round(e.duration))))
      .observe({type:'longtask'});
    const {put}=IDBObjectStore.prototype;
    IDBObjectStore.prototype.put=function(v,k){
      if(k==='books')measures.mainWrites++;
      return put.call(this,v,k);
    };
    const {postMessage}=Worker.prototype;
    Worker.prototype.postMessage=function(message,...rest){
      if(Array.isArray(message))measures.changes.push(message.filter(v=>typeof v!=='number').length);
      return postMessage.call(this,message,...rest);
    };
  });
  for(let i=0;i<4;i++){
    await note(page).fill('Our story '+i);
    await saved();
  }
  const measures=await page.evaluate(()=>measures);
  console.log('24 MiB guest shelf',measures);
  assert.equal(measures.mainWrites,0);
  assert.deepEqual(measures.changes,[1,1,1,1]);
  const other=await context.newPage();
  await other.addInitScript(()=>{window.Worker=undefined;});
  await other.goto(url.href);
  await other.getByRole('button',{name:'Continue editing'}).click();
  assert.equal(await note(other).inputValue(),'Our story 3');
  await note(page).fill('This version must survive');
  await saved();
  await note(other).fill('Stale edit');
  await other.getByText(/Another tab changed this library/).waitFor();
  await page.reload();
  await click('Continue editing');
  assert.equal(await note(page).inputValue(),'This version must survive');
  assert.deepEqual(errors,[]);
  console.log('Desk preview, autosave, worker fallback and stale tab protection passed');
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.STUDY_CHROME});
  try { await run(browser); } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
