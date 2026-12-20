'use client';

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { displayDay, type Memory, type Tree } from '@/lib/memory-tree';
import { useMemoryPhotos, usePageSwipe, type PhotoSource } from './tree-journal';
import { TreeIcon } from './tree-icons';
import type { LeafOrigin } from './tree-stage';
import './memory-scroll.css';

type Props = {
  tree: Tree;
  ids: string[];
  start: number;
  currentPage: ReturnType<typeof useMemoryPhotos>;
  photoSource?: PhotoSource;
  origin: LeafOrigin | {opener:HTMLElement};
  paused: boolean;
  close: () => void;
  findLeaf: (memory:Memory) => void;
  busy: boolean;
  error: ReactNode;
  controls?: {
    favorite: (memory:Memory) => void;
    actions: (memory:Memory,waiting:boolean) => ReactNode;
  };
};

const weekday = new Intl.DateTimeFormat('en-US', {weekday:'long'});
const motionAllowed=()=>!window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function locateLeaf(node:HTMLDialogElement,origin:LeafOrigin){
  // The wind and a viewport resize can move the blade while the journal is open.
  const rect=node.getBoundingClientRect();
  const blade=origin.opener.getBoundingClientRect();
  const x=blade.width?blade.left+blade.width/2:origin.x;
  const y=blade.height?blade.top+blade.height/2:origin.y;
  node.style.setProperty('--leaf-x',x-rect.left-rect.width/2+'px');
  node.style.setProperty('--leaf-y',y-rect.top-rect.height/2+'px');
  node.style.setProperty('--leaf-angle',origin.angle+'deg');
  node.style.setProperty('--mt-light',getComputedStyle(origin.opener).getPropertyValue('--mt-light')||'none');
  node.style.setProperty('--leaf-size',String(origin.size/80));
}

export function MemoryScroll({tree,ids,start,currentPage,photoSource,origin,paused,close,findLeaf,busy,error,controls}:Props){
  const [position,setPosition]=useState(start);
  const entry=tree.memories.find(item=>item.id===ids[position])!;
  const additional=useMemoryPhotos(entry.id===currentPage.memory?.id?undefined:entry,photoSource);
  const page=additional.memory?additional:currentPage;
  const memory=page.memory??entry;
  const chapter=tree.chapters.find(item=>item.id===memory.chapterId)?.name;
  const place=[memory.time,memory.location].filter(Boolean).join(' · ');
  const details=[chapter,!controls&&memory.favorite&&'Favorite',memory.milestone&&'Milestone',
    memory.annual&&'Yearly',...memory.tags].filter(Boolean).join('  ·  ');
  const dialog=useRef<HTMLDialogElement>(null);
  const body=useRef<HTMLElement>(null);
  const crease=useRef<HTMLDivElement>(null);
  const menu=useRef<HTMLDetailsElement>(null);
  const heading=useId();
  const timer=useRef<number>(undefined);
  const pressed=useRef(false);
  usePageSwipe(body,true,turn);
  const previous=useRef(start);
  const fromLeaf='x' in origin;
  const canFind=!fromLeaf||position!==start;

  useLayoutEffect(()=>{
    const node=dialog.current!;
    const fallback=origin.opener.closest('.mt-workspace')?.querySelector<HTMLElement>('.mt-search input');
    node.showModal();
    body.current?.querySelector('h2')?.focus({preventScroll:true});
    if('x' in origin&&motionAllowed())locateLeaf(node,origin);
    return ()=>{
      window.clearTimeout(timer.current);
      node.close();
      (origin.opener.isConnected?origin.opener:fallback)?.focus({preventScroll:true});
    };
  },[origin]);

  useLayoutEffect(()=>{
    const sheet=body.current!;
    const direction=Math.sign(position-previous.current);
    previous.current=position;
    if(!direction)return;
    sheet.scrollTop=0;
    if(!dialog.current?.contains(document.activeElement)||document.activeElement?.matches(':disabled')){
      sheet.querySelector('h2')?.focus({preventScroll:true});
    }
    if(paused||!motionAllowed())return;
    // Only the current sheet moves. The binding and controls stay in place.
    const edge=direction===1?'left':'right';
    const timing={duration:305,easing:'cubic-bezier(.2,.68,.3,1)'};
    const movement=sheet.animate([
      {transformOrigin:edge,transform:'perspective(1050px) translateX('+direction*8+'%) rotateY('+direction*29+'deg)',opacity:.15},
      {transformOrigin:edge,transform:'perspective(1050px) translateX(0) rotateY(0)',opacity:1}
    ],timing);
    const fold=crease.current!.animate([
      {transform:'translateX('+direction*88+'%)',opacity:0},
      {opacity:.75,offset:.4},
      {transform:'translateX('+direction*-74+'%)',opacity:0}
    ],timing);
    return ()=>{movement.cancel();fold.cancel();};
  },[position,paused]);

  function turn(delta:number){
    if(dialog.current?.dataset.closing)return;
    if(menu.current)menu.current.open=false;
    setPosition(index=>Math.max(0,Math.min(ids.length-1,index+delta)));
  }
  function dismiss(){
    const node=dialog.current;
    if(!node||node.dataset.closing)return;
    if(paused||!motionAllowed()){close();return;}
    if(fromLeaf)locateLeaf(node,origin);
    node.dataset.closing='true';
    timer.current=window.setTimeout(close,fromLeaf?310:165);
  }
  function closeOptions(){
    if(!menu.current?.open)return false;
    menu.current.open=false;
    menu.current.querySelector('summary')?.focus({preventScroll:true});
    return true;
  }

  return <dialog ref={dialog} className="mt-scroll" aria-labelledby={heading} data-paused={paused} data-leaf={fromLeaf}
    onCancel={event=>{event.preventDefault();if(!closeOptions())dismiss();}}
    onKeyDown={event=>{
      if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||
        (event.target as Element).closest('dialog')!==event.currentTarget)return;
      if(event.key==='ArrowRight'||event.key==='ArrowLeft'){
        event.preventDefault();
        turn(event.key==='ArrowRight'?1:-1);
      }
    }}
    onPointerDown={event=>{
      pressed.current=event.target===event.currentTarget;
      if(menu.current?.open&&!menu.current.contains(event.target as Node)){
        menu.current.open=false;
        pressed.current=false;
      }
    }}
    onClick={event=>{
      if(pressed.current&&event.target===event.currentTarget)dismiss();
      pressed.current=false;
    }}>
    {fromLeaf&&<span aria-hidden="true" className="mt-scroll-leaf" style={{backgroundImage:'url(/memory-tree/blade-'+origin.palette+'.webp)'}}/>}
    <div className="mt-scroll-paper">
      <div className="mt-reader-tools">
        {canFind&&<button className="mt-reader-find" onClick={()=>findLeaf(entry)}><TreeIcon name="leaf" size={17}/>Find this leaf ↗</button>}
        {controls&&<>
          <button className="mt-reader-heart" aria-label="Favorite" aria-pressed={memory.favorite}
            title={memory.favorite?'Remove from favorites':'Add to favorites'} disabled={busy}
            onClick={()=>controls.favorite(entry)}><TreeIcon name="heart" size={19}/></button>
          <details className="mt-menu" ref={menu} onBlur={event=>{
            if(event.relatedTarget&&!event.currentTarget.contains(event.relatedTarget))event.currentTarget.open=false;
          }}>
            <summary aria-label="More options" title="More options"><TreeIcon name="more" size={20}/></summary>
            <div className="mt-menu-actions">{controls.actions(memory,page.waiting)}</div>
          </details>
        </>}
        <button className="mt-scroll-close" aria-label="Close memory" onClick={dismiss}><TreeIcon name="close" size={22}/></button>
      </div>
      {error}
      <article className="mt-scroll-body" ref={body} tabIndex={0} aria-labelledby={heading}>
        <div className="mt-reader-entry" key={memory.id}>
          <time dateTime={memory.date+(memory.time?'T'+memory.time:'')}>
            {weekday.format(new Date(memory.date+'T12:00:00'))} · {displayDay(memory.date)}
          </time>
          <h2 id={heading} tabIndex={-1}>{memory.title}</h2>
          {place&&<p className="mt-scroll-place">{place}</p>}
          <div className="mt-reader-rule" aria-hidden="true"><TreeIcon name="leaf" size={18}/></div>
          {page.photographs}
          {memory.story&&<p className="mt-story">{memory.story}</p>}
          {details&&<p className="mt-scroll-details">{details}</p>}
        </div>
      </article>
      <div className="mt-reader-fold" ref={crease} aria-hidden="true"/>
      <div className="mt-reader-nav">
        <button aria-label="Earlier memory" aria-keyshortcuts="ArrowLeft" disabled={position===0} onClick={()=>turn(-1)}><TreeIcon name="previous" size={15}/>Earlier</button>
        <span aria-live="polite" aria-atomic="true">
          <span className="mt-visually-hidden">{memory.title}, memory </span>
          {(position+1).toLocaleString('en-US')} of {ids.length.toLocaleString('en-US')}
        </span>
        <button aria-label="Later memory" aria-keyshortcuts="ArrowRight" disabled={position===ids.length-1} onClick={()=>turn(1)}>Later<TreeIcon name="next" size={15}/></button>
      </div>
    </div>
  </dialog>;
}
