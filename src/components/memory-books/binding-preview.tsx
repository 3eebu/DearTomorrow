'use client';

import {useRef, type CSSProperties, type PointerEvent} from 'react';
import type {MemoryBookDocument} from '@/lib/memory-books';
import {BookSurface} from './cover-renderer';
import {BookSpine} from './valley-cover';
import binding from './binding.module.css';
import s from './binding-preview.module.css';

const angles={Front:0,Spine:68,Back:180,Edges:-68};
type View=keyof typeof angles;
export type Rotation={view:View;turn?:number};
type Drag={id:number;start:number;degrees:number;perPixel:number};
const views=Object.keys(angles) as View[];

export function BindingPreview({book,rotation,select}:{book:MemoryBookDocument;rotation:Rotation;select:(rotation:Rotation)=>void}) {
  const model=useRef<HTMLDivElement>(null);
  const gesture=useRef<Drag|null>(null);
  const {view,turn}=rotation;
  const angle=turn??angles[view];
  const design=book.cover.design!;
  // During a gesture move only the combined volume, without re-rendering
  // the surfaces or measuring the lettering on each pointer event.
  function start(e:PointerEvent<HTMLDivElement>) {
    if(!e.isPrimary||e.button!==0||!model.current)return;
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current={id:e.pointerId,start:e.clientX,degrees:angle,perPixel:270/e.currentTarget.clientWidth};
    model.current.dataset.dragging='true';
  }
  function move(e:PointerEvent<HTMLDivElement>) {
    const g=gesture.current;
    if(g?.id!==e.pointerId||!model.current)return;
    const degrees=g.degrees+(e.clientX-g.start)*g.perPixel;
    model.current.style.setProperty('--turn',degrees+'deg');
  }
  function finish(e:PointerEvent<HTMLDivElement>) {
    if(gesture.current?.id!==e.pointerId||!model.current)return;
    const current=parseFloat(model.current.style.getPropertyValue('--turn'));
    gesture.current=null;
    // Normalize whole revolutions before restoring the transition.
    const degrees=((current+120)%360+360)%360-120;
    model.current.style.setProperty('--turn',degrees+'deg');
    if(Math.abs(current-degrees)>180)void getComputedStyle(model.current).transform;
    select({view,turn:degrees});
    delete model.current.dataset.dragging;
  }
  return <div className={s.viewer} data-side={view}>
    <div className={s.stage} aria-hidden onPointerDown={start} onPointerMove={move} onLostPointerCapture={finish}>
      <div className={s.shadow}/>
      <div className={s.volume} ref={model} data-new-cover style={{
        '--turn':angle+'deg','--ratio':book.widthMm/book.heightMm,'--dye':book.cover.color,
        '--stock':book.pages[0]?.paper,'--ribbon':design.ribbon,
        '--size':Math.min(1.08,.58+Math.max(book.widthMm,book.heightMm)/605),
      } as CSSProperties}>
        <div className={s.front}><BookSurface book={book}/></div>
        <div className={s.back}><BookSurface book={book} surface="back"/></div>
        <div className={s.spine}><BookSpine book={book} vertical/></div>
        <div className={s.edge} data-clasp={design.clasp}/>
        <div className={s.top}/><div className={s.foot}/>
        {design.ribbon && <div className={binding.ribbon}/>}
      </div>
    </div>
    {view==='Spine' && <div className={s.proof} aria-hidden><BookSpine book={book}/></div>}
    <div className={s.views} role="group" aria-label="Turn the book">
      {views.map(name=><button key={name} type="button" aria-label={'View '+name.toLowerCase()} aria-pressed={angle===angles[name]}
        onClick={()=>select({view:name})}>{name}</button>)}
    </div>
  </div>;
}
