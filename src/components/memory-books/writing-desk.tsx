'use client';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { blankPage, LIMITS, type MemoryBookDocument } from '@/lib/memory-books';
import { BookSurface } from './cover-renderer';
import { Flyleaf } from './flyleaf';
import { MemoryPage } from './memory-page';
import { PageContent } from './page-content';
import setup from './create-book.module.css';
import room from './study/study.module.css';
import s from './writing-desk.module.css';

type Props={
  book:MemoryBookDocument; from?:DOMRect; status:string; simple:boolean; paused:boolean; tea:boolean;
  pour:()=>void; change:(next:MemoryBookDocument)=>void; error:(message:string)=>void;
  leave:()=>void; tools:()=>void; read:()=>void;
};
const narrow='(max-width:970px), (max-aspect-ratio:6/5)';
const reduce='(prefers-reduced-motion:reduce)';

export function WritingDesk({book,from,status,simple,paused,tea,pour,change,error,leave,tools,read}:Props) {
  const [single,setSingle]=useState(()=>matchMedia(narrow).matches);
  const [busy,setBusy]=useState(false);
  const [turn,setTurn]=useState<{direction:number;old:number;next:number}>();
  const binding=useRef<HTMLDivElement>(null);
  const desk=useRef<HTMLElement>(null);
  const gesture=useRef<{x:number;y:number;corner:boolean}|null>(null);
  const suppressClick=useRef(false);
  const positionKey='dt-editing:'+book.id;
  const [number,setNumber]=useState(()=>{
    try {
      const id=localStorage.getItem(positionKey);
      return Math.max(1,book.pages.findIndex(p=>p.id===id)+1);
    } catch {return 1;}
  });
  const quiet=simple||paused;
  const first=single?number:2*Math.floor(number/2);
  const last=single?first:first+1;
  const [opening,setOpening]=useState(()=>!!from&&!quiet&&!matchMedia(reduce).matches);

  useLayoutEffect(()=>{
    const query=matchMedia(narrow);
    const resize=()=>{setSingle(query.matches);setTurn(undefined);};
    query.addEventListener('change',resize);
    desk.current?.focus({preventScroll:true});
    return ()=>query.removeEventListener('change',resize);
  },[]);
  useLayoutEffect(()=>{
    const el=binding.current;
    if(!el||!opening||!from)return;
    const box=el.getBoundingClientRect();
    const pageWidth=box.width/(matchMedia(narrow).matches?1:2);
    const dx=from.left+from.width/2-(box.right-pageWidth/2);
    const dy=from.top+from.height/2-(box.top+box.height/2);
    const animation=el.animate([
      {transform:'translate('+dx+'px,'+dy+'px) rotate(-4deg) scale('+from.width/pageWidth+')'},
      {transform:'none'}
    ],{duration:695,easing:'cubic-bezier(.24,.72,.24,1)'});
    const timer=window.setTimeout(()=>setOpening(false),780);
    return ()=>{animation.cancel();window.clearTimeout(timer);};
  },[from,opening]);
  useEffect(()=>{
    if(!turn)return;
    const timer=window.setTimeout(()=>setTurn(undefined),440);
    return ()=>window.clearTimeout(timer);
  },[turn]);
  const pageId=book.pages[Math.max(0,number-1)]?.id;
  useLayoutEffect(()=>{
    try {if(pageId)localStorage.setItem(positionKey,pageId);} catch { /* Optional position. */ }
  },[pageId,positionKey]);

  function jump(target:number) {
    const next=single?target:2*Math.floor(target/2);
    if(!quiet&&!matchMedia(reduce).matches&&next!==first) {
      const forward=next>first;
      setTurn({direction:forward?1:-1,old:forward?last:first,next:forward||single?next:next+1});
    }
    setNumber(target);
  }
  function move(direction:number) {
    if(busy||opening||turn)return;
    if(direction>0&&last<book.pages.length)jump(last+1);
    if(direction<0&&first>0)jump(first-1);
  }
  function add() {
    if(book.pages.length>=LIMITS.pages){error('This book has reached 200 pages.');return;}
    const next=blankPage(book.pages.at(-1)?.chapterId);
    change({...book,pages:[...book.pages,next]});
    jump(book.pages.length+1);
  }
  function start(e:PointerEvent<HTMLDivElement>) {
    suppressClick.current=false;
    const target=e.target as HTMLElement;
    if(!e.isPrimary||e.button!==0||target.closest('input,dialog'))return;
    if(target instanceof HTMLTextAreaElement &&
      (e.pointerType!=='touch'||target.selectionStart!==target.selectionEnd))return;
    const bounds=e.currentTarget.getBoundingClientRect();
    const corner=e.clientY>bounds.bottom-65 && (e.clientX<bounds.left+60||e.clientX>bounds.right-60);
    if(corner||e.pointerType==='touch'){
      gesture.current={x:e.clientX,y:e.clientY,corner};
      if(corner)e.currentTarget.setPointerCapture(e.pointerId);
    }
  }
  function end(e:PointerEvent<HTMLDivElement>) {
    const drag=gesture.current;
    gesture.current=null;
    if(!drag)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.abs(dx)>38 && Math.abs(dx)>Math.abs(dy)*1.3){
      suppressClick.current=true;
      move(dx<0?1:-1);
    } else if(drag.corner&&Math.abs(dx)<8&&Math.abs(dy)<8){
      const box=e.currentTarget.getBoundingClientRect();
      move(drag.x<box.left+box.width/2?-1:1);
    }
  }
  function snapshot(index:number) {
    return index===0?<BookSurface book={book} surface="insideFront"/>:
      <PageContent book={book} page={book.pages[index-1]}/>;
  }
  function sheet(index:number) {
    const page=book.pages[index-1];
    return <div key={index} className={s.sheet} data-side={index%2?'right':'left'}
      onFocus={()=>setNumber(Math.min(index,book.pages.length))} onPointerDown={()=>setNumber(Math.min(index,book.pages.length))}>
      {index===0 ? book.cover.design?.surfaces.insideFront ? snapshot(0) :
        <Flyleaf book={book} write={dedication=>change({...book,dedication})}/>
        : page ? <MemoryPage book={book} page={page} number={index} update={change} busy={setBusy} tools={tools} error={error}/>
        : <button className={s.another} onClick={add}>＋ Add a page</button>}
    </div>;
  }
  const range=single?(number?'Page '+number:'Title page'):first===0?'Page 1':last>book.pages.length?'Page '+first:'Pages '+first+'–'+last;
  function navigate(fn:()=>void) {
    window.scrollTo({top:0,behavior:'instant'});
    fn();
  }
  return <section ref={desk} tabIndex={-1} className={setup.creator+' '+s.desk} data-simple={simple}
    style={{'--ratio':book.widthMm/book.heightMm} as CSSProperties}
    data-quiet={quiet} aria-label={'Writing in '+book.title} data-opening={opening}
    onKeyDown={e=>{
      if((e.target as HTMLElement).closest('textarea,input,dialog,select')||e.altKey||e.metaKey||e.ctrlKey)return;
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1);}
    }}>
    <div className={(simple?'':room.closeup+' ')+setup.workspace+' '+s.surface}>
      {!simple && <div className={room.tabletop+' '+setup.wood} aria-hidden/>}
      <div className={s.space} style={{'--cloth':book.cover.color} as CSSProperties}>
        <div ref={binding} className={s.book} inert={busy||opening} aria-hidden={opening||undefined}
          onPointerDown={start} onPointerUp={end} onPointerCancel={()=>{gesture.current=null;}}
          onClickCapture={e=>{if(suppressClick.current&&e.detail){e.preventDefault();e.stopPropagation();suppressClick.current=false;}}}>
          {sheet(first)}
          {!single&&sheet(last)}
          {opening && <div inert className={s.opening}>
            <div className={s.front}><BookSurface book={book}/></div>
            <div className={s.reverse}>{snapshot(0)}</div>
          </div>}
          {turn && <div key={turn.next} inert className={s.turn} data-back={turn.direction<0}>
            <div className={s.front}>{snapshot(turn.old)}</div>
            <div className={s.reverse}>{snapshot(turn.next)}</div>
          </div>}
        </div>
      </div>
      {!simple&&<>
        <button className={room.deskTea} aria-label="Tea steam" aria-pressed={tea} onClick={pour}><i/><i/></button>
        <button className={room.deskPen} aria-label="Start writing" onClick={()=>{
          const note=desk.current?.querySelector<HTMLTextAreaElement>('textarea[data-writing]')??
            desk.current?.querySelector<HTMLTextAreaElement>('textarea[aria-label="Dedication"]');
          if(note)note.focus();else navigate(tools);
        }}/>
      </>}
    </div>
    <div className={s.bar} inert={busy||opening} aria-hidden={opening||undefined}>
      <button className={s.back} aria-label="Back to library" onClick={()=>navigate(leave)}>← {simple?'Library':'Back to study'}</button>
      <span className={s.status} role="status">{busy?'Preparing photo…':status}</span>
      <div className={s.nav}>
        <button disabled={!first||!!turn} aria-label="Previous page" onClick={()=>move(-1)}>‹</button>
        <span aria-live="polite">{range}</span>
        <button disabled={last>=book.pages.length||!!turn} aria-label="Next page" onClick={()=>move(1)}>›</button>
      </div>
      <div className={s.mobileName}>{book.title}</div>
      <button className={s.tools} onClick={()=>navigate(tools)}>
        <svg viewBox="0 0 24 24" aria-hidden width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 21l1-5L17 3q2-2 4 0t0 4L8 20zM15 5l4 4M4 16l4 4"/></svg>
        More tools
      </button>
      <button className={s.add} onClick={add} aria-label="Add page">＋ Add page</button>
      <button className={s.read} onClick={()=>navigate(read)}>Read my book →</button>
    </div>
  </section>;
}
