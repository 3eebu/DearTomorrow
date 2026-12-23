import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { BookShelfEntry } from '@/lib/book-shelf';
import type { MemoryBookDocument } from '@/lib/memory-books';
import { BookReader } from '../book-reader';
import {liftBook,type ClosedBook} from '../desk-opening';
import { Cover } from '../cover-renderer';
import { place, sample } from './study-model';
import binding from '../binding.module.css';
import s from './study.module.css';

type Props = {
  active:boolean;
  book: BookShelfEntry;
  opening: boolean;
  paused:boolean;
  back: ()=>void;
  edit: (doc?:MemoryBookDocument)=>void;
  remember: ()=>void;
  shelve: ()=>void;
  options: ()=>void;
  tea:boolean;
  pour:()=>void;
  create:()=>void;
  preview:(book:BookShelfEntry)=>Promise<MemoryBookDocument>;
};

// The sample builds its voice track and page contents on the main thread.
// Share that work between the resting desk and the first click. Never cache
// a visitor's book here, and allow a failed chunk load to be retried.
let exampleReady:Promise<MemoryBookDocument>|undefined;
function prepareExample(){
  return exampleReady??=import('@/lib/book-showcase').then(m=>m.newShowcase()).catch(error=>{
    exampleReady=undefined;
    throw error;
  });
}

export function TableBook({book,inspect}:{book?:BookShelfEntry;inspect:()=>void}) {
  // Decode the desk paintings at low priority while the room is at rest.
  // User books already carry their own cover and never need the sample art.
  const hasBook=!!book;
  const example=book===sample;
  useEffect(()=>{
    if(!hasBook)return;
    const images=['desktop','tea','pen'];
    if(example)images.push('heirloom');
    for(const name of images){
      const image=new Image();
      image.fetchPriority='low';
      image.src='/study/'+name+'.webp';
      void image.decode().catch(()=>{/* The CSS background can retry on demand. */});
    }
    if(!example)return;
    const warm=()=>void prepareExample().catch(()=>{/* Retry on click. */});
    if(typeof window.requestIdleCallback==='function'){
      const handle=window.requestIdleCallback(warm);
      return ()=>window.cancelIdleCallback(handle);
    }
    const timer=window.setTimeout(warm,350);
    return ()=>window.clearTimeout(timer);
  },[hasBook,example]);
  if(!book)return <button className={s.vacant} style={place([277,541,208,50])}
    onClick={inspect} aria-label="Choose a book from the shelf">Choose a book</button>;
  const ratio=book.widthMm/book.heightMm;
  const width=book===sample?302:Math.min(295,190*ratio);
  return <button data-desk-book className={s.album} aria-label={'View '+book.title+' on desk'}
    title={'Look closer · '+book.title} style={place([379-width/2,513,width,100])} onClick={inspect}>
    {book===sample?<span className={s.miniature}/>:<div className={s.smallBinding}>
      {book.cover.design?.ribbon && <i className={binding.ribbon} style={{'--ribbon':book.cover.design.ribbon} as CSSProperties}/>}
      <div inert><Cover book={book}/></div>
    </div>}
  </button>;
}

// Animate only the moving item. The source and destination may be in different
// scroll positions on a phone, so both measurements use viewport coordinates.
export function flyBook(from:DOMRect,to:HTMLElement,paused:boolean) {
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  if(paused||motion.matches)return;
  const rect=to.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  const dx=from.x+from.width/2-rect.x-rect.width/2;
  const dy=from.y+from.height/2-rect.y-rect.height/2;
  // Lift the album off the desktop, keeping its binding in proportion.
  const zoom=to.hasAttribute('data-close-book');
  const size=zoom ? Math.min(from.width/rect.width,1) : Math.min(from.width/rect.width,from.height/rect.height,1.25);
  const animation=to.animate(zoom?[
    {transform:`translate3d(${dx}px,${dy}px,0) rotateX(53deg) rotate(-5deg) scale(${size})`},
    {transform:'translate3d(0,0,0) rotateX(0deg) rotate(-5deg) scale(1)'},
  ]:[
    {translate:dx+'px '+dy+'px',scale:String(size),rotate:'-6deg',opacity:.1},
    {opacity:1,offset:.26},
    {translate:'0px 0px',scale:'1',rotate:'0deg',opacity:1},
  ],{duration:430,easing:'cubic-bezier(.21,.76,.23,1)'});
  const cancel=()=>animation.cancel();
  motion.addEventListener('change',cancel);
  animation.onfinish=animation.oncancel=()=>motion.removeEventListener('change',cancel);
}

export function DeskView({active,book,back,opening,paused,edit,remember,shelve,options,tea,pour,create,preview}:Props) {
  const backButton=useRef<HTMLButtonElement>(null);
  const example=book===sample;
  const [document,setDocument]=useState(book.document);
  const [reading,setReading]=useState(false);
  const [prepared,setPrepared]=useState(false);
  const [source,setSource]=useState<ClosedBook>();
  const [failed,setFailed]=useState(false);
  const [attempt,retry]=useState(0);
  const cover=useRef<HTMLButtonElement>(null);
  const returning=useRef(false);
  useLayoutEffect(()=>{
    if(!active||reading)return;
    (returning.current?cover:backButton).current?.focus({preventScroll:true});
  },[active,reading]);
  // Lay out just the saved spread after the desk comes to rest. Keep it inert
  // until opened, so the click needn't synchronously shape text or size photos.
  useEffect(()=>{
    if(!active||!document||reading||prepared)return;
    const timer=window.setTimeout(()=>setPrepared(true),paused?0:480);
    return ()=>window.clearTimeout(timer);
  },[active,document,reading,prepared,paused]);
  // Resolve the exact volume once, while the camera is approaching the desk.
  useEffect(()=>{
    if(!active||book.document)return;
    let cancelled=false;
    const request=example ? prepareExample() : preview(book);
    request.then(doc=>{
      if(!example && doc.id!==book.id)throw new Error('Book changed');
      if(!cancelled)setDocument(doc);
    }).catch(()=>{if(!cancelled)setFailed(true);});
    return ()=>{cancelled=true;};
  },[active,book,example,preview,attempt]);
  function unfold(){
    if(failed){setFailed(false);retry(n=>n+1);return;}
    if(!document)return;
    liftBook(cover.current?.parentElement,paused,from=>{
      setSource(from);
      if(!example)remember();
      setReading(true);
    });
  }
  function close(){
    returning.current=true;
    setPrepared(false);
    setSource(undefined);
    setReading(false);
  }
  const ratio=example?1499/1049:book.widthMm/book.heightMm;
  return <>
  <section className={s.closeup} data-reading={reading} inert={reading} aria-label={'At the desk · '+book.title}>
    <div className={s.tabletop} aria-hidden/>
    <div className={s.tools}>
      <button ref={backButton} onClick={back}>← Back to room</button>
      <h2 data-example={example}>{example?<>Adventure <em>Book.</em></>:book.title}</h2>
      <p>{book.pageCount} pages{example?' · Example':''}</p>
      <div>
        <button className={s.filled} disabled={opening||(!document&&!failed)} onClick={unfold}>{failed?'Retry opening':document?'Open book':'Opening…'}</button>
        {!example && <button disabled={opening} onClick={()=>edit()}>Edit book</button>}
      </div>
      <button onClick={shelve}>Return to shelf</button>
      {!example && <button onClick={options}>Book options</button>}
    </div>
    {failed && <p className={s.status} role="alert">Couldn’t load this book. Try opening it again.</p>}
    <div className={s.focusArea} style={{'--aspect':example?ratio:ratio*.96} as CSSProperties}>
      <div data-close-book={active||undefined} data-ribbon={!!book.cover.design?.ribbon} className={s.volume}>
        {example ? <div data-board className={s.heirloom}><span>{book.title}</span></div> :
          <div className={s.binding} style={{'--cloth':book.cover.color} as CSSProperties}>
            <div className={binding.block} style={{'--stock':document?.pages[0]?.paper} as CSSProperties} aria-hidden/>
            {book.cover.design?.ribbon && <i className={binding.ribbon} style={{'--ribbon':book.cover.design.ribbon} as CSSProperties}/>}
            <div data-board inert><Cover book={document?.id===book.id?document:book}/></div>
          </div>}
        <button ref={cover} disabled={opening||(!document&&!failed)} aria-label={'Read '+book.title} onClick={unfold}/>
      </div>
    </div>
    <button className={s.deskTea} aria-label="Hot tea" aria-pressed={tea} title={tea?'Let the tea cool':'Pour hot tea'} onClick={pour}>
      {tea && <><i/><i/></>}
    </button>
    <button className={s.deskPen} aria-label="Start a new book" title="Start a new book" onClick={create}/>
  </section>
  {(reading||prepared) && document && <BookReader book={document} preparing={!reading} source={source} pauseMotion={paused} onDeskClose={close} onExit={back}
    onEdit={()=>edit(example?document:undefined)} editLabel={example?'Make an editable copy ↗':undefined}/>}
  </>;
}
