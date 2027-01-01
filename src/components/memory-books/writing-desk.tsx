'use client';

import { useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { nextDeskPage } from '@/lib/bookmaking';
import { LIMITS, type MemoryBookDocument } from '@/lib/memory-books';
import { BookSurface } from './cover-renderer';
import { openAtSpine,type ClosedBook } from './desk-opening';
import { Flyleaf } from './flyleaf';
import { VoicePlayer } from './voice-memory';
import { MemoryPage } from './memory-page';
import { bindPage, TurningPage } from './turning-page';
import setup from './create-book.module.css';
import details from './binding.module.css';
import room from './study/study.module.css';
import s from './writing-desk.module.css';

type Props={
  preparing:boolean;
  book:MemoryBookDocument; from?:ClosedBook; opened:()=>void; status:string; simple:boolean; paused:boolean; tea:boolean;
  pour:()=>void; change:(next:MemoryBookDocument)=>void; error:(message:string)=>void;
  leave:()=>void; tools:()=>void; read:(index:number)=>void;
};
const narrow='(max-width:970px), (max-aspect-ratio:6/5)';
const reduce='(prefers-reduced-motion:reduce)';

export function WritingDesk({book,preparing,from,opened,status,simple,paused,tea,pour,change,error,leave,tools,read}:Props) {
  const [single,setSingle]=useState(()=>matchMedia(narrow).matches);
  const [busy,setBusy]=useState(false);
  const [turn,setTurn]=useState<{direction:number;old:number;next:number}>();
  const paper=useRef<HTMLDivElement>(null);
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
  const opening=!!from;

  useLayoutEffect(()=>{
    const query=matchMedia(narrow);
    const resize=()=>{setSingle(query.matches);setTurn(undefined);};
    query.addEventListener('change',resize);
    if(!preparing)desk.current?.focus({preventScroll:true});
    return ()=>query.removeEventListener('change',resize);
  },[preparing]);
  useLayoutEffect(()=>{
    const el=binding.current;
    if(!el||!from)return;
    return openAtSpine(from,el,matchMedia(narrow).matches,opened);
  },[from,opened]);
  useLayoutEffect(()=>{
    if(!turn||!paper.current)return;
    const leaf=bindPage(paper.current);
    const reverse=!single&&turn.direction<0;
    const motion=matchMedia(reduce);
    const finish=()=>setTurn(undefined);
    leaf.settle(reverse?1:0,reverse?0:1,.65,quiet||motion.matches?0:540,finish);
    motion.addEventListener('change',finish);
    window.addEventListener('resize',finish);
    return ()=>{
      leaf.cancel();
      motion.removeEventListener('change',finish);
      window.removeEventListener('resize',finish);
    };
  },[turn,single,quiet]);
  const pageId=book.pages[Math.max(0,number-1)]?.id;
  useLayoutEffect(()=>{
    try {if(!preparing&&pageId)localStorage.setItem(positionKey,pageId);} catch { /* Optional position. */ }
  },[pageId,positionKey,preparing]);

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
    if(busy||opening||turn)return;
    if(book.pages.length>=LIMITS.pages){error('This book has reached 200 pages.');return;}
    const next=nextDeskPage(book.pages.at(-1));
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
  function sheet(index:number,covered=false,strip?:[number,number]) {
    const page=book.pages[index-1];
    return <div key={index} inert={covered} className={s.sheet} data-inside-board={index%2?undefined:true} data-side={index%2?'right':'left'}
      onFocus={()=>setNumber(Math.min(index,book.pages.length))} onPointerDown={()=>setNumber(Math.min(index,book.pages.length))}>
      {index===0 ? book.cover.design?.surfaces.insideFront ? <BookSurface book={book} surface="insideFront"/> :
        <Flyleaf book={book} write={strip?undefined:dedication=>change({...book,dedication})}/>
        : page ? <MemoryPage book={book} page={page} number={index} strip={strip} update={change} busy={setBusy} tools={()=>{try{localStorage.setItem(positionKey,page.id);}catch{/* Storage is optional. */}tools();}} error={error}/>
        : <button className={s.another} onClick={add}>＋ Add a page</button>}
      {!strip&&(single||index%2===1)&&<i aria-hidden data-cover-shadow className={details.coverShadow}/>}
    </div>;
  }
  const reverse=turn && !single && turn.direction<0;
  const range=single?(number?'Page '+number:'Title page'):first===0?'Page 1':last>book.pages.length?'Page '+first:'Pages '+first+'–'+last;
  function navigate(fn:()=>void) {
    window.scrollTo({top:0,behavior:'instant'});
    fn();
  }
  return <VoicePlayer scope={turn ? 'turning' : range}><section ref={desk} data-book-desk tabIndex={-1} className={setup.creator+' '+s.desk} data-simple={simple}
    data-preparing={preparing} inert={preparing} aria-hidden={preparing||undefined}
    style={{'--ratio':book.widthMm/book.heightMm} as CSSProperties}
    data-quiet={quiet} aria-label={'Writing in '+book.title} data-opening={opening}
    onKeyDown={e=>{
      if((e.target as HTMLElement).closest('textarea,input,dialog,select')||e.altKey||e.metaKey||e.ctrlKey)return;
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1);}
    }}>
    <div className={(simple?'':room.closeup+' ')+setup.workspace+' '+s.surface}>
      {!simple && <div className={room.tabletop+' '+setup.wood} aria-hidden/>}
      <div className={s.space} style={{'--cloth':book.cover.color,'--ribbon':book.cover.design?.ribbon} as CSSProperties}>
        <div ref={binding} className={s.book} inert={busy||opening} aria-hidden={opening||undefined}
          onPointerDown={start} onPointerUp={end} onPointerCancel={()=>{gesture.current=null;}}
          onClickCapture={e=>{if(suppressClick.current&&e.detail){e.preventDefault();e.stopPropagation();suppressClick.current=false;}}}>
          {book.cover.design?.ribbon && <i aria-hidden className={details.ribbon+' '+s.bookmark}/>}
          {!single&&turn?.direction===1?sheet(turn.old-1,true):sheet(first)}
          {!single&&(turn?.direction===-1?sheet(turn.old+1,true):sheet(last))}

          {turn && <TurningPage sheet={paper} single={single} backwards={turn.direction<0}
            front={reverse?turn.next:turn.old} back={reverse?turn.old:turn.next}
            render={(index,strip)=>sheet(index,true,strip)}/>}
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
    <div data-book-tools className={s.bar} inert={busy||opening} aria-hidden={opening||undefined}>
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
        Creative Studio
      </button>
      <button className={s.add} disabled={!!turn} onClick={add} aria-label="Add page">＋ Add page</button>
      <button className={s.read} onClick={()=>navigate(()=>read(Math.max(0,number-1)))}>Read my book →</button>
    </div>
  </section></VoicePlayer>;
}
