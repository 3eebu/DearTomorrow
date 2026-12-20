import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { BookShelfEntry } from '@/lib/book-shelf';
import type { MemoryBookDocument } from '@/lib/memory-books';
import { Cover } from '../cover-renderer';
import { place, sample } from './study-model';
import s from './study.module.css';

type Props = {
  book: BookShelfEntry;
  opening: boolean;
  back: ()=>void;
  read: (edit?:boolean)=>void;
  shelve: ()=>void;
  options: ()=>void;
  tea:boolean;
  pour:()=>void;
  create:()=>void;
  preview:(book:BookShelfEntry)=>Promise<MemoryBookDocument>;
};

export function TableBook({book,inspect}:{book?:BookShelfEntry;inspect:()=>void}) {
  if(!book)return <button className={s.vacant} style={place([277,541,208,50])}
    onClick={inspect} aria-label="Choose a book from the shelf">Choose a book</button>;
  const ratio=book.widthMm/book.heightMm;
  const width=book===sample?302:Math.min(295,190*ratio);
  return <button data-desk-book className={s.album} aria-label={'View '+book.title+' on desk'}
    title={'Look closer · '+book.title} style={place([379-width/2,513,width,100])} onClick={inspect}>
    {book===sample?<span className={s.miniature}/>:<div className={s.smallBinding}>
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
  const size=Math.min(from.width/rect.width,from.height/rect.height,1.65);
  const animation=to.animate([
    {translate:dx+'px '+dy+'px',scale:String(size),rotate:'-12deg',opacity:.12},
    {opacity:1,offset:.26},
    {translate:'0px 0px',scale:'1',rotate:'0deg',opacity:1},
  ],{duration:570,easing:'cubic-bezier(.18,.77,.22,1)'});
  const cancel=()=>animation.cancel();
  motion.addEventListener('change',cancel);
  animation.onfinish=animation.oncancel=()=>motion.removeEventListener('change',cancel);
}

export function DeskView({book,back,opening,read,shelve,options,tea,pour,create,preview}:Props) {
  const backButton=useRef<HTMLButtonElement>(null);
  useLayoutEffect(()=>{backButton.current?.focus({preventScroll:true});},[]);
  const example=book===sample;
  const [document,setDocument]=useState<MemoryBookDocument>();
  // Remote shelves only carry metadata. Request the full custom cover just
  // for the book being inspected. Its title and binding can render immediately.
  useEffect(()=>{
    if(example||book.document)return;
    let cancelled=false;
    preview(book).then(doc=>{if(!cancelled)setDocument(doc);}).catch(()=>{/* Keep the shelf cover. */});
    return ()=>{cancelled=true;};
  },[book,example,preview]);
  const ratio=example?1499/1049:book.widthMm/book.heightMm;
  return <section className={s.closeup} aria-label={'At the desk · '+book.title}>
    <div className={s.tabletop} aria-hidden/>
    <div className={s.tools}>
      <button ref={backButton} onClick={back}>← Back to room</button>
      <h2 data-example={example}>{example?<>Adventure <em>Book.</em></>:book.title}</h2>
      <p>{book.pageCount} pages{example?' · Example':''}</p>
      <div>
        <button className={s.filled} disabled={opening} onClick={()=>read()}>Open book ↗</button>
        {!example && <button disabled={opening} onClick={()=>read(true)}>Edit book</button>}
      </div>
      <button onClick={shelve}>Return to shelf</button>
      {!example && <button onClick={options}>Book options</button>}
    </div>
    <div className={s.focusArea} style={{'--aspect':ratio} as CSSProperties}>
      <div data-close-book className={s.volume}>
        {example ? <div className={s.heirloom}><span>{book.title}</span></div> :
          <div className={s.binding} style={{'--cloth':book.cover.color} as CSSProperties}>
            <div inert><Cover book={document?.id===book.id?document:book}/></div>
          </div>}
        <button disabled={opening} aria-label={'Read '+book.title} onClick={()=>read()}/>
      </div>
    </div>
    <button className={s.deskTea} aria-label="Hot tea" aria-pressed={tea} title={tea?'Let the tea cool':'Pour hot tea'} onClick={pour}>
      {tea && <><i/><i/></>}
    </button>
    <button className={s.deskPen} aria-label="Start a new book" title="Start a new book" onClick={create}/>
  </section>;
}
