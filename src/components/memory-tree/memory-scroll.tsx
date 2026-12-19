'use client';

import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { displayDay, type Memory } from '@/lib/memory-tree';
import type { LeafOrigin } from './tree-stage';

type Props = {
  memory: Memory;
  chapter?: string;
  origin: LeafOrigin | {opener:HTMLElement};
  paused: boolean;
  close: () => void;
  children: ReactNode;
  actions?: ReactNode;
};

const weekday = new Intl.DateTimeFormat('en-US', { weekday:'long' });

export function MemoryScroll({memory,chapter,origin,paused,close,children,actions}:Props) {
  const dialog=useRef<HTMLDialogElement>(null);
  const heading=useId();
  const timer=useRef<number>(undefined);
  const pressed=useRef(false);
  const place=[memory.time,memory.location].filter(Boolean).join(' · ');
  const details=[chapter, memory.favorite && 'Favorite', memory.milestone && 'Milestone',
    memory.annual && 'Yearly', ...memory.tags].filter(Boolean).join('  ·  ');

  useLayoutEffect(()=>{
    const node=dialog.current!;
    node.showModal();
    // A modal occupies the top layer, so the leaf and the paper share
    // viewport coordinates even inside a panned or zoomed canopy.
    if('x' in origin){
      const rect=node.getBoundingClientRect();
      node.style.setProperty('--leaf-x',origin.x-rect.left-rect.width/2+'px');
      node.style.setProperty('--leaf-y',origin.y-rect.top-rect.height/2+'px');
      node.style.setProperty('--leaf-angle',origin.angle+'deg');
      node.style.setProperty('--leaf-size',String(origin.size/80));
    }
    return ()=>{
      window.clearTimeout(timer.current);
      node.close();
      if(origin.opener.isConnected) origin.opener.focus({preventScroll:true});
    };
  },[origin]);

  function dismiss(){
    const node=dialog.current;
    if(!node || node.dataset.closing)return;
    if(paused||window.matchMedia('(prefers-reduced-motion: reduce)').matches){close();return;}
    node.dataset.closing='true';
    timer.current=window.setTimeout(close,190);
  }

  return <dialog ref={dialog} className="mt-scroll" aria-labelledby={heading} data-paused={paused}
    onCancel={event=>{event.preventDefault();dismiss();}}
    onPointerDown={event=>{pressed.current=event.target===event.currentTarget;}}
    onClick={event=>{
      if(pressed.current && event.target===event.currentTarget)dismiss();
      pressed.current=false;
    }}>
    {'palette' in origin && <span aria-hidden="true" className="mt-scroll-leaf" style={{backgroundImage:'url(/memory-tree/blade-'+origin.palette+'.webp)'}}/>}
    <div className="mt-scroll-paper">
      <button className="mt-scroll-close" aria-label="Close memory" type="button" onClick={dismiss}>
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M3 3L17 17M17 3L3 17" fill="none" stroke="currentColor" strokeWidth="1.6"/></svg>
      </button>
      <article className="mt-scroll-body" tabIndex={0} aria-labelledby={heading}>
        <time dateTime={memory.date+(memory.time?'T'+memory.time:'')}>
          {weekday.format(new Date(memory.date+'T12:00:00'))} · {displayDay(memory.date)}
        </time>
        <h2 id={heading}>{memory.title}</h2>
        {place&&<p className="mt-scroll-place">{place}</p>}
        <svg aria-hidden="true" className="mt-scroll-flourish" width="126" height="24" viewBox="0 0 126 24" fill="currentColor">
          <path d="M1 13Q34 12 49 13Q34 14 1 13M77 13Q97 12 125 13Q97 14 77 13"/>
          <path d="M54 19C60 17 56 6 75 5C71 10 72 17 60 16L70 8Q62 12 54 19"/>
        </svg>
        {children}
        {memory.story&&<p className="mt-story">{memory.story}</p>}
        {details&&<p className="mt-scroll-details">{details}</p>}
        {actions&&<div className="mt-reader-actions">{actions}</div>}
      </article>
    </div>
  </dialog>;
}
