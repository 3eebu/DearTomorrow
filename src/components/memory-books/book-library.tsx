'use client';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { StationeryConfirm, StationeryDialog } from '@/components/stationery-dialog';
import {cloudBooks} from '@/lib/accounts/cloud-client';
import type {CloudScope} from '@/lib/accounts/documents';
import { createBook, formats, LIMITS, uid, validateBook, type MemoryBookDocument } from '@/lib/memory-books';
import { exportBook, loadLibrary, saveLibrary } from '@/lib/memory-book-storage';
import { bookShelfEntry, type BookShelfEntry } from '@/lib/book-shelf';
import { Cover } from './cover-renderer';
import { BookStudio } from './book-studio';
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

function fullBook(entry:BookShelfEntry) {
  if(!entry.document)throw new Error('This book could not be opened.');
  return entry.document;
}
const localBooks = {
  loadLibrary:async()=>(await loadLibrary()).map(bookShelfEntry),
  loadBook:async(entry:BookShelfEntry)=>fullBook(entry),
  saveLibrary:(next:BookShelfEntry[],previous:BookShelfEntry[])=>saveLibrary(next.map(fullBook),previous.map(fullBook)),
};

export function BookLibrary({scope,displayName}:{scope?:CloudScope;displayName?:string}={}) {
  const {room,update:updateRoom,issue}=useStudy(scope?.owner??'guest');
  const [destination,setDestination]=useState('shelf');
  const store=useMemo(()=>scope?cloudBooks(scope):localBooks,[scope]);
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
  const [mode, setMode] = useState<'library' | 'studio' | 'read' | 'cover' | 'organize' | 'gift' | 'example'>('library');
  const [readingFromLibrary,setReadingFromLibrary]=useState(false);
  const light=useLight(!room?.simple && (mode==='library'||readingFromLibrary));
  const desk=readingFromLibrary && room && !room.simple && (mode==='read'||(mode==='example'&&room.featured===sample.id))
    ? <ReadingDesk room={room} light={light}/> : undefined;
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<BookShelfEntry | null>(null);
  const [guide, setGuide] = useState(false);
  const inStudy=mode==='library' && room && !room.simple;
  const studyDialog=inStudy && (guide||creating);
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
  const [fromStudio, setFromStudio] = useState(false);
  const [filters,filter]=useState(initialFilters);
  const [locateId,setLocateId]=useState<string>();
  const revision = useRef(0);
  const savedRevision = useRef(0);
  const queuedRevision = useRef(0);
  const drafts = useRef<BookShelfEntry[]>([]);
  const savedBooks = useRef<BookShelfEntry[]>([]);
  const saveQueue = useRef(Promise.resolve());
  const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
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
      clearTimeout(saveTimer.current);
    };
  }, [save]);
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
    setMode(next);
    if(next==='library')setOpenedBook(undefined);
  }
  function open(book: MemoryBookDocument, next: 'read' | 'studio' | 'cover' | 'organize' | 'gift') {
    if ((next==='read'||next==='studio') && !book.archived) updateRoom({lastBook:book.id});
    setActiveId(book.id);
    setOpenedBook(book);
    setFromStudio(false);
    if (status !== 'Unable to save') setNotice('');
    go(next);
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
  function add(book: MemoryBookDocument, next: 'studio' | 'read' = 'read') {
    if (!loaded) { setNotice('Your library is unavailable. You can still read the example.'); return; }
    if (drafts.current.length >= LIMITS.books) { setNotice('Your library is full. Export a backup before making room for another book.'); return; }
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
  return <div className={s.app} style={inStudy?{minHeight:0}:undefined}>
    <FrameProbe/>
    {inStudy && <Study key={scope?.owner??'guest'} room={room} update={updateRoom} books={books} light={light}
      displayName={displayName} status={status} locateId={locateId} library={()=>{
        filter({...initialFilters,archive:books.length>0 && books.every(b=>b.archived)});
        setLocateId(undefined);updateRoom({simple:true});window.scrollTo({top:0,behavior:'instant'});
      }}
      ready={loaded} opening={opening||exampleLoading} error={loadError||issue} preview={store.loadBook} copyExample={copyExample}
      create={(where='desk')=>{setDestination(where);setCreating(true);}} example={browseExample} guide={()=>setGuide(true)}
      read={(entry,edit)=>void withBook(entry,doc=>open(doc,edit?'studio':'read'))}/>}
    {mode === 'library' && room?.simple && <LibraryCatalogue room={room} updateRoom={updateRoom} books={books}
      filters={filters} filter={filter} action={libraryAction}
      details={(entry,title,collection)=>void withBook(entry,doc=>{
        update({...doc,title,bookmaking:{...doc.bookmaking,version:1,collection:collection||undefined}});
        filter({...initialFilters,archive:doc.archived,sort:filters.sort});
      })}
      enterRoom={book=>{setLocateId(book?.id);updateRoom({simple:false});window.scrollTo({top:0,behavior:'instant'});}}
      create={()=>setCreating(true)} example={browseExample} guide={()=>setGuide(true)}
      importBackup={()=>importRef.current?.click()} cloud={!!scope} loaded={loaded} opening={opening||exampleLoading}
      loadMs={profileBook()?loadMs:undefined} issue={issue} loadError={loadError} status={status}/>}
    {active && mode === 'studio' && <BookStudio key={active.id} book={active} onChange={update} status={status} cloud={!!scope}
      onCover={() => { setFromStudio(true); go('cover'); }} onGift={() => { setFromStudio(true); go('gift'); }}
      onRead={() => go('read')} onDone={() => go('library')} onError={setNotice}/>}
    {active && mode === 'read' && <BookReader key={active.id} book={active} desk={desk} onEdit={() => go('studio')} onExit={() => go('library')}/>}
    {active && mode === 'cover' && <CoverStudio book={active} onChange={update} status={status} cloud={!!scope}
      exitLabel={fromStudio ? '← Studio' : undefined} onDone={() => go(fromStudio ? 'studio' : 'library')} onError={setNotice}/>}
    {active && mode === 'organize' && <ChapterOrganizer book={active} onChange={update} onDone={() => go('library')} onError={setNotice}/>}
    {active && mode === 'gift' && <GiftStudio book={active} onChange={update} status={status}
      exitLabel={fromStudio ? '← Studio' : undefined} onDone={() => go(fromStudio ? 'studio' : 'library')}/>}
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
    {creating && <CreateBook onCreate={book => {
      if(room && loaded && books.length<LIMITS.books && destination!=='shelf'){
        updateRoom(moveBook(room,book.id,destination));
      }
      setDestination('shelf');add(book,'studio');
    }} onClose={() => {setCreating(false);setDestination('shelf');}}/>}
    {guide && <BookGuide onClose={() => setGuide(false)} onExample={() => void browseExample()} onCreate={loaded ? () => {
      setGuide(false); setCreating(true);
    } : undefined}/>}
  </div>;
}

function BookGuide({ onClose, onExample, onCreate }: { onClose: () => void; onExample: () => void; onCreate?: () => void }) {
  return <StationeryDialog className={s.guide} size="small" title="Make your first Adventure Book"
    closeLabel="Close first book guide" onClose={onClose}>
    <ol>
      <li><strong>Give it a shape.</strong> Name the book and choose a size for each page.</li>
      <li><strong>Make the cover yours.</strong> Open Cover Studio to add initials, a message or a ribbon.</li>
      <li><strong>Start with one memory.</strong> In Studio, choose Photographs to add a picture and Writing to tell its story.</li>
      <li><strong>Turn the page.</strong> Choose Add page to keep going, then Read my book to open the finished cover.</li>
    </ol>
    <div className={s.dialogActions}><button className="dt-tactile-secondary" onClick={onExample}>Explore the example</button>{onCreate &&
      <button className="dt-tactile-primary" onClick={onCreate}>Make a book ↗</button>}</div>
  </StationeryDialog>;
}

function CreateBook({ onCreate, onClose }: { onCreate: (book: MemoryBookDocument) => void; onClose: () => void }) {
  const form = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState(0);
  const [title, setTitle] = useState('Our Little Forever');
  const [subtitle, setSubtitle] = useState('A book of moments');
  const [width, setWidth] = useState(203.2), [height, setHeight] = useState(203.2);
  const [unit, setUnit] = useState('mm');
  const [format, setFormat] = useState('Classic square');
  const [color, setColor] = useState('#643e4a');
  const [material, setMaterial] = useState<MemoryBookDocument['cover']['material']>('linen');
  const [blank, setBlank] = useState(false);
  const preview = { title, subtitle, cover: { color, material } } as MemoryBookDocument;
  function moveStep(next: number) {
    setStep(next);
    requestAnimationFrame(() => {
      const element = form.current?.closest('dialog');
      element?.querySelector('.dt-sheet-scroll')?.scrollTo(0, 0);
      element?.querySelector('h2')?.focus({ preventScroll: true });
    });
  }
  function submit(event: FormEvent) { event.preventDefault(); if (step < 2) moveStep(step + 1); else { const book = createBook(title, width, height, color, material, blank); book.subtitle = subtitle; onCreate(book); } }
  const ratio = Math.max(100, width) / Math.max(100, height);
  return <StationeryDialog className={s.createDialog} size="wide" closeLabel="Close book setup" onClose={onClose}
    title={['Begin with a feeling.', 'Give your story a shape.', 'Make it yours.'][step]}
    eyebrow={<span className={s.eyebrow}>A NEW LITTLE FOREVER · {step + 1} OF 3</span>}>
    <form ref={form} className={s.setupForm} onSubmit={submit}>
    <div className={s.setupFields}>
      {step === 0 && <><label>Book title<input required maxLength={120} value={title} onChange={e => setTitle(e.target.value)}/></label><label>Subtitle (optional)<input maxLength={200} value={subtitle} onChange={e => setSubtitle(e.target.value)}/></label><div className={s.startChoices}><button className="dt-relief-card" type="button" aria-pressed={!blank} onClick={() => setBlank(false)}><span>A gentle starting layout<small>Editable words & an empty Polaroid</small></span><span className="dt-option-mark" aria-hidden="true">✓</span></button><button className="dt-relief-card" type="button" aria-pressed={blank} onClick={() => setBlank(true)}><span>A beautifully blank book<small>Room for your own beginning</small></span><span className="dt-option-mark" aria-hidden="true">✓</span></button></div></>}
      {step === 1 && <><label>Format<select value={format} onChange={e => { const f = formats.find(v => v[0] === e.target.value)!; setFormat(f[0]); setWidth(f[1]); setHeight(f[2]); }}>{formats.map(f => <option key={f[0]}>{f[0]}</option>)}</select></label><label>Units<select value={unit} onChange={e => setUnit(e.target.value)}><option value="mm">Millimetres</option><option value="in">Inches</option></select></label><div className={s.twoFields}>{([['Width', width, setWidth], ['Height', height, setHeight]] as const).map(([name, value, setter]) => <label key={name}>{name} ({unit})<input type="number" min={unit === 'mm' ? 100 : 3.94} max={unit === 'mm' ? 320 : 12.59} step="0.01" required value={Number((value / (unit === 'in' ? 25.4 : 1)).toFixed(2))} onChange={e => { setter(Number(e.target.value) * (unit === 'in' ? 25.4 : 1)); setFormat('Custom'); }}/></label>)}</div><p className={s.help}>Dimensions describe one page. Supported: 100–320 mm per side. The canvas and reading book use these exact proportions.</p></>}
      {step === 2 && <><label>Cover material<select value={material} onChange={e => setMaterial(e.target.value as typeof material)}><option value="linen">Woven linen</option><option value="leather">Leather inspired</option><option value="smooth">Smooth hardcover</option></select></label><label>Cover colour<input type="color" value={color} onChange={e => setColor(e.target.value)}/></label><p className={s.help}>Your book begins with two pages. Add more whenever a memory needs a home.</p></>}
      <div className={s.dialogActions}>{step > 0 && <button className="dt-tactile-secondary" type="button" onClick={() => moveStep(step - 1)}>Back</button>}<button className="dt-tactile-primary" type="submit">{step === 2 ? 'Create & edit my book ↗' : 'Continue ↗'}</button></div>
    </div><div className={s.setupPreview}><div style={{ aspectRatio: ratio, width: `min(100%, ${340 * ratio}px)` }}><Cover book={preview}/></div><span>{Math.round(width)} × {Math.round(height)} mm per page · 2 pages</span></div>
  </form></StationeryDialog>;
}
