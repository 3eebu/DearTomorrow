'use client';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { StationeryConfirm, StationeryDialog } from '@/components/stationery-dialog';
import {cloudBooks} from '@/lib/accounts/cloud-client';
import type {CloudScope} from '@/lib/accounts/documents';
import { LIMITS, uid, validateBook, type MemoryBookDocument } from '@/lib/memory-books';
import { exportBook } from '@/lib/memory-book-storage';
import { guestBooks } from '@/lib/guest-books';
import { bookShelfEntry, type BookShelfEntry } from '@/lib/book-shelf';
import { WritingDesk } from './writing-desk';
import type { ClosedBook } from './desk-opening';
import { CreateBook } from './create-book';
import { BookStudio, type StudioSession } from './book-studio';
import {CoverStudio} from './cover-studio';
import {ChapterOrganizer} from './chapter-organizer';
import { BookReader } from './book-reader';
import { GiftStudio } from './gift-studio';
import { pruneVoiceAssets } from '@/lib/studio-document';
import { profileBook } from '@/lib/book-perf';
import { FrameProbe } from './frame-probe';
import { Study, useStudy } from './study/study';
import { moveBook, sample } from './study/study-model';
import { LibraryCatalogue, initialFilters, type LibraryAction } from './library-catalogue';
import { ReadingDesk, useLight } from './study/lighting';
import s from './memory-books.module.css';

export function BookLibrary({scope,displayName}:{scope?:CloudScope;displayName?:string}={}) {
  const {room,update:updateRoom,issue}=useStudy(scope?.owner??'guest');
  const [destination,setDestination]=useState('shelf');
  const store=useMemo<ReturnType<typeof cloudBooks> & {close?:()=>void}>(()=>scope?cloudBooks(scope):guestBooks(),[scope]);
  const savedLabel=scope?'Saved to My Space':'Saved on this device';
  const [books, setBooks] = useState<BookShelfEntry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [loadMs, setLoadMs] = useState<number | undefined>();
  const [notice, setNotice] = useState('');
  const [status, setStatus] = useState(scope?'Loading My Space…':'Loading local drafts…');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [openedBook, setOpenedBook] = useState<MemoryBookDocument>();
  const [opening, setOpening] = useState(false);
  const pendingOpen=useRef(false);
  const [mode, setMode] = useState<'library' | 'writing' | 'studio' | 'read' | 'cover' | 'organize' | 'gift' | 'example'>('library');
  const [coverStart,setCoverStart]=useState<ClosedBook>();
  const [prepared,setPrepared]=useState<MemoryBookDocument>();
  const finishOpening=useCallback(()=>setCoverStart(undefined),[]);
  const [deskTools,setDeskTools]=useState(false);
  const [readingFromDesk,setReadingFromDesk]=useState(false);
  const [readingFromLibrary,setReadingFromLibrary]=useState(false);
  const [previewPage,setPreviewPage]=useState(0);
  const [session,setSession]=useState<StudioSession>();
  const [studioPreview,setStudioPreview]=useState(false);
  const light=useLight(!room?.simple && (mode==='library'||mode==='writing'||mode==='studio'||readingFromDesk||readingFromLibrary||studioPreview));
  const desk=(readingFromLibrary||readingFromDesk||studioPreview) && room && !room.simple && (mode==='read'||(mode==='example'&&room.featured===sample.id))
    ? <ReadingDesk room={room} light={light}/> : undefined;
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<BookShelfEntry | null>(null);
  const [guide, setGuide] = useState(false);
  const inStudy=(mode==='library'||mode==='writing'||mode==='studio') && room && !room.simple;
  const studyDialog=inStudy && guide;
  const createTrigger=useRef<HTMLElement|null>(null);
  // Native dialogs lock root scrolling. Reserve only an existing scrollbar
  // during that lock, leaving touch and overlay scrollbars edge-to-edge.
  useLayoutEffect(()=>{
    const root=document.documentElement;
    if(!studyDialog || root.clientWidth>=window.innerWidth)return;
    const previous=root.style.scrollbarGutter;
    root.style.scrollbarGutter='stable';
    return ()=>{root.style.scrollbarGutter=previous;};
  },[studyDialog]);
  const [example, setExample] = useState<MemoryBookDocument>();
  const [exampleLoading, setExampleLoading] = useState(false);
  const [returnMode,setReturnMode]=useState<'studio'|'writing'|'library'>('library');
  const [filters,filter]=useState(initialFilters);
  const [locateId,setLocateId]=useState<string>();
  const revision = useRef(0);
  const savedRevision = useRef(0);
  const queuedRevision = useRef(0);
  const drafts = useRef<BookShelfEntry[]>([]);
  const savedBooks = useRef<BookShelfEntry[]>([]);
  const saveQueue = useRef(Promise.resolve());
  const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const mountedStore=useRef<typeof store | null>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const save = useCallback(() => {
    clearTimeout(saveTimer.current);
    const current = revision.current;
    if (current <= savedRevision.current || current <= queuedRevision.current) return;
    const snapshot = drafts.current;
    queuedRevision.current = current;
    setStatus(scope?'Syncing…':'Saving…');
    saveQueue.current = saveQueue.current.then(() => store.saveLibrary(snapshot, savedBooks.current)).then(() => {
      savedBooks.current = snapshot;
      savedRevision.current = current;
      if (revision.current === current) setStatus(savedLabel);
    }).catch(error => {
      if (queuedRevision.current === current) queuedRevision.current = savedRevision.current;
      if (revision.current === current) { setStatus('Unable to save'); setNotice(error.message); }
    });
  }, [store,scope,savedLabel]);
  useEffect(() => {
    let cancelled = false;
    const began = performance.now();
    store.loadLibrary().then(data => { if (!cancelled) { setLoadMs(performance.now() - began); drafts.current = data; savedBooks.current = data; setBooks(data); setLoaded(true); setLoadError(''); setStatus(savedLabel); } }).catch(error => { if (!cancelled) setLoadError(String(error.message)); });
    return () => { cancelled = true; };
  }, [store,savedLabel]);
  useEffect(() => {
    mountedStore.current=store;
    const leave = (event: BeforeUnloadEvent) => {
      if (revision.current === savedRevision.current) return;
      save();
      event.preventDefault();
      event.returnValue = '';
    };
    const hide = () => { if (document.visibilityState === 'hidden') save(); };
    window.addEventListener('beforeunload', leave);
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', save);
    return () => {
      window.removeEventListener('beforeunload', leave);
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pagehide', save);
      // Client-side navigation can unmount the desk before the debounce expires.
      save();
      mountedStore.current=null;
      void saveQueue.current.then(()=>{
        if(mountedStore.current!==store) store.close?.();
      });
    };
  }, [save,store]);
  function change(next: (current: BookShelfEntry[]) => BookShelfEntry[]) {
    drafts.current = next(drafts.current);
    revision.current++;
    setBooks(drafts.current);
    setStatus('Unsaved changes');
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(save, 230);
  }
  function update(book: MemoryBookDocument) {
    const draft = pruneVoiceAssets(book);
    change(current => current.map(b => b.id === book.id ? bookShelfEntry({ ...draft, updatedAt: new Date().toISOString() }) : b));
  }
  function go(next: typeof mode) {
    save();
    setLocateId(undefined);
    setReadingFromLibrary(mode==='library' && (next==='read'||next==='example'));
    setStudioPreview(mode==='studio' && next==='read');
    if (next!=='studio' && next!=='read' && next!=='gift') setSession(undefined);
    setReadingFromDesk(mode==='writing' && next==='read');
    if(next!=='writing')setCoverStart(undefined);
    if(next==='library')setDeskTools(false);
    setMode(next);
    if(next==='library')setOpenedBook(undefined);
  }
  function open(book: MemoryBookDocument, next: 'read' | 'studio' | 'cover' | 'organize' | 'gift') {
    if ((next==='read'||next==='studio') && !book.archived) updateRoom({lastBook:book.id});
    setActiveId(book.id);
    setOpenedBook(book);
    setReturnMode('library');
    if (status !== 'Unable to save') setNotice('');
    go(next==='studio' && book.bookmaking?.desk?'writing':next);
  }
  async function withBook(entry:BookShelfEntry,action:(book:MemoryBookDocument)=>void) {
    if(pendingOpen.current)return;
    pendingOpen.current=true;
    setOpening(true);
    try {
      save();
      await saveQueue.current;
      const latest=drafts.current.find(book=>book.id===entry.id);
      if(!latest)throw new Error('This book is unavailable.');
      action(latest.document??await store.loadBook(latest));
    } catch(error) {
      setNotice(error instanceof Error?error.message:'This book could not be opened.');
    } finally {
      pendingOpen.current=false;
      setOpening(false);
    }
  }
  function canAdd() {
    if (!loaded) { setNotice('Your library is unavailable. You can still read the example.'); return false; }
    if (drafts.current.length >= LIMITS.books) { setNotice('Your library is full. Export a backup before making room for another book.'); return false; }
    return true;
  }
  function begin(where='shelf') {
    if(!canAdd())return;
    createTrigger.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
    setDestination(where);
    setCreating(true);
    window.scrollTo({top:0,behavior:'instant'});
  }
  function cancelCreation() {
    setPrepared(undefined);
    setCreating(false);
    requestAnimationFrame(()=>{
      const target=createTrigger.current?.isConnected?createTrigger.current:
        document.querySelector<HTMLElement>('[aria-label="＋ Create a book"], [data-create-book]');
      target?.focus();
    });
  }
  function add(book: MemoryBookDocument, next: 'studio' | 'read' = 'read') {
    if(!canAdd())return;
    filter(initialFilters);
    change(current => [...current, bookShelfEntry(book)]); setCreating(false); open(book, next);
  }
  function libraryAction(entry:BookShelfEntry,command:LibraryAction) {
    if(command==='delete'){setDeleting(entry);return;}
    void withBook(entry,doc=>{
      if(command==='export'){exportBook(doc);return;}
      if(command==='duplicate'){
        const now=new Date().toISOString();
        add({...structuredClone(doc),id:uid(),title:doc.title.slice(0,113)+' — copy',archived:false,createdAt:now,updatedAt:now});
        return;
      }
      if(command==='archive'){
        update({...doc,archived:!doc.archived});
        filter({...initialFilters,sort:filters.sort,archive:!doc.archived && !books.some(b=>!b.archived && b.id!==entry.id)});
        return;
      }
      open(doc,command);
    });
  }
  async function browseExample() {
    setExampleLoading(true);
    setGuide(false);
    try {
      const { newShowcase } = await import('@/lib/book-showcase');
      setExample(newShowcase());
      go('example');
    } catch {
      setNotice('The example could not open. Try again in a moment.');
    } finally { setExampleLoading(false); }
  }
  function copyExample(source:MemoryBookDocument) {
    const now = new Date().toISOString();
    add({...structuredClone(source),id:uid(),title:source.title+' — copy',createdAt:now,updatedAt:now},'studio');
  }
  const active = books.find(b => b.id === activeId)?.document ?? openedBook;
  const writing=creating?prepared:active;
  const creation=room && (creating||mode==='writing'||mode==='studio') && <>
    {active && mode === 'studio' && <BookStudio key={active.id} inRoom={!room.simple} book={active} onChange={update} status={status} cloud={!!scope} deskMode={deskTools}
      onCover={() => { setReturnMode('studio'); go('cover'); }} onGift={state=>{setSession(state);setReturnMode('studio');go('gift');}}
      resume={session} onRead={(index,state)=>{setSession(state);setPreviewPage(index);go('read');}} onDone={() => go(deskTools?'writing':'library')} onError={setNotice}/>}
    {(creating||coverStart) && <CreateBook prepare={setPrepared} handingOff={!!coverStart} simple={room.simple} paused={room.paused}
    tea={room.tea} pour={()=>updateRoom({tea:!room.tea})} onClose={cancelCreation} onCreate={(book,from)=>{
      if(!canAdd()){cancelCreation();return;}
      setPrepared(undefined);
      setCoverStart(from);
      if(destination!=='shelf')updateRoom(moveBook(room,book.id,destination));
      add(book,'studio');
    }}/>}
    {mode!=='studio' && writing && <WritingDesk key={writing.id} preparing={creating} book={writing} from={coverStart} opened={finishOpening} simple={room.simple} paused={room.paused}
        tea={room.tea} pour={()=>updateRoom({tea:!room.tea})} status={status} change={update} error={setNotice}
        tools={()=>{setDeskTools(true);go('studio');}} read={index=>{setPreviewPage(index);go('read');}} leave={()=>go('library')}/>}
  </>;
  return <div className={s.app} style={inStudy?{minHeight:0}:undefined}>
    <FrameProbe/>
    {inStudy && <Study key={scope?.owner??'guest'} room={room} update={updateRoom} books={books} light={light}
      displayName={displayName} status={status} locateId={locateId} library={()=>{
        filter({...initialFilters,archive:books.length>0 && books.every(b=>b.archived)});
        setLocateId(undefined);updateRoom({simple:true});window.scrollTo({top:0,behavior:'instant'});
      }}
      ready={loaded} opening={opening||exampleLoading} error={loadError||issue} preview={store.loadBook} copyExample={copyExample}
      creation={creation} create={(where='desk')=>begin(where)} example={browseExample} guide={()=>setGuide(true)}
      read={(entry,edit)=>void withBook(entry,doc=>open(doc,edit?'studio':'read'))}/>}
    {room?.simple && creation}
    {mode === 'library' && room?.simple && !creating && <LibraryCatalogue room={room} updateRoom={updateRoom} books={books}
      filters={filters} filter={filter} action={libraryAction}
      details={(entry,title,collection)=>void withBook(entry,doc=>{
        update({...doc,title,bookmaking:{...doc.bookmaking,version:1,collection:collection||undefined}});
        filter({...initialFilters,archive:doc.archived,sort:filters.sort});
      })}
      enterRoom={book=>{setLocateId(book?.id);updateRoom({simple:false});window.scrollTo({top:0,behavior:'instant'});}}
      create={()=>begin()} example={browseExample} guide={()=>setGuide(true)}
      importBackup={()=>importRef.current?.click()} cloud={!!scope} loaded={loaded} opening={opening||exampleLoading}
      loadMs={profileBook()?loadMs:undefined} issue={issue} loadError={loadError} status={status}/>}
    {active && mode === 'read' && <BookReader key={active.id} book={active} desk={desk} previewPage={studioPreview||readingFromDesk?previewPage:undefined} exitLabel={studioPreview?'← Back to Studio':readingFromDesk?'← Back to writing':undefined}
      onWrap={readingFromDesk?()=>{setReturnMode('writing');go('gift');window.scrollTo({top:0,behavior:'instant'});}:undefined}
      onEdit={studioPreview?undefined:() => {if(readingFromDesk)setDeskTools(true);go('studio');}} onExit={() => go(studioPreview?'studio':readingFromDesk?'writing':'library')}/>}
    {active && mode === 'cover' && <CoverStudio book={active} onChange={update} status={status} cloud={!!scope}
      exitLabel={returnMode==='studio' ? '← Studio' : undefined} onDone={() => go(returnMode)} onError={setNotice}/>}
    {active && mode === 'organize' && <ChapterOrganizer book={active} onChange={update} onDone={() => go('library')} onError={setNotice}/>}
    {active && mode === 'gift' && <GiftStudio book={active} onChange={update} status={status} owner={scope?.owner}
      exitLabel={returnMode==='studio'?'← Studio':returnMode==='writing'?'← Back to writing':undefined}
      onDone={()=>{go(returnMode);if(returnMode==='writing')window.scrollTo({top:0,behavior:'instant'});}}/>}
    {example && mode === 'example' && <BookReader book={example} desk={desk} editLabel="Make an editable copy ↗" onExit={() => go('library')} onEdit={()=>copyExample(example)}/>}
    {notice && <div className={s.toast} role="alert"><span>{notice}</span><button onClick={() => setNotice('')}>Dismiss</button>{status === 'Unable to save' && <><button onClick={save}>Retry saving</button>{active && <button onClick={() => exportBook(active)}>Export current book</button>}</>}</div>}
    <input hidden ref={importRef} type="file" accept=".json,application/json" onChange={async event => { const file = event.target.files?.[0]; event.target.value = ''; if (!file) return; try { if (file.size > LIMITS.projectBytes) throw new Error('Choose a project smaller than 30 MB.'); const book = structuredClone(validateBook(JSON.parse(await file.text()))); book.id = uid(); book.title = (book.title + ' — imported').slice(0, 120); book.archived = false; book.createdAt = book.updatedAt = new Date().toISOString(); add(book); } catch (error) { setNotice(error instanceof Error ? error.message : 'Unable to import this project.'); } }}/>
    {deleting && <StationeryConfirm title={`Delete “${deleting.title}”?`}
      message={scope ? 'This removes the book from My Space. Export a backup first if you want to keep a copy.' :
        'This removes the book from this device. Export a backup first if you want to keep a copy.'}
      action="Delete book" onClose={() => setDeleting(null)} onConfirm={() => {
        change(current => current.filter(book => book.id !== deleting.id));
        filter({...initialFilters,sort:filters.sort,archive:filters.archive && books.some(b=>b.archived && b.id!==deleting.id)});
        setDeleting(null);
      }}/>}
    {guide && <BookGuide onClose={() => setGuide(false)} onExample={() => void browseExample()} onCreate={loaded ? () => {
      setGuide(false); begin(room?.simple?'shelf':'desk');
    } : undefined}/>}
  </div>;
}

function BookGuide({ onClose, onExample, onCreate }: { onClose: () => void; onExample: () => void; onCreate?: () => void }) {
  return <StationeryDialog className={s.guide} size="small" title="Make your first Adventure Book"
    closeLabel="Close first book guide" onClose={onClose}>
    <ol>
      <li><strong>Give it a shape.</strong> Name the book and choose a shape. Page options lets you set an exact size or start with blank pages.</li>
      <li><strong>Make the cover yours.</strong> Choose Design cover for colour and fabric. Choose Open my book to save it and begin writing.</li>
      <li><strong>Start with one memory.</strong> Tap the photo frame or write on the page. Choose Creative Studio for detailed edits.</li>
      <li><strong>Turn the page.</strong> Choose Add page to keep going, then Read my book to preview the current page.</li>
    </ol>
    <div className={s.dialogActions}><button className="dt-tactile-secondary" onClick={onExample}>Explore the example</button>{onCreate &&
      <button className="dt-tactile-primary" onClick={onCreate}>Make a book ↗</button>}</div>
  </StationeryDialog>;
}
