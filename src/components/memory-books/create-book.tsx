'use client';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { createBook, formats, valleyDesign, type MemoryBookDocument } from '@/lib/memory-books';
import { BookSurface } from './cover-renderer';
import {liftBook,type ClosedBook} from './desk-opening';
import room from './study/study.module.css';
import s from './create-book.module.css';

type Props = {
  simple:boolean; paused:boolean; tea:boolean; pour:()=>void;
  prepare:(seed:MemoryBookDocument)=>void;
  onCreate:(book:MemoryBookDocument,from?:ClosedBook)=>void; onClose:()=>void; handingOff:boolean;
};
type Panel='name'|'pages'|'design';
type Format=typeof formats[number];
const shapes=[['Square',formats[1]],['Portrait',formats[2]],['Landscape',formats[4]]] as const;
const colours=[['Mulberry','#691c31'],['Pine','#244e40'],['Midnight','#243555'],['Chestnut','#78402a'],['Plum','#512a4a']];
const sampleTitle='The Long Way Home';
const clamp=(mm:number)=>Math.min(320,Math.max(100,mm));

function Binding({book,canOpen}:{book:MemoryBookDocument;canOpen:boolean}) {
  const ratio=book.widthMm/book.heightMm;
  return <div className={s.display}>
    <div data-new-cover className={s.volume} style={{'--ratio':ratio,'--cloth':book.cover.color} as CSSProperties}>
      <div className={s.pages} aria-hidden/>
      <div className={s.ribbon}/>
      <div className={s.hinge} data-board aria-hidden>
        <div className={s.board}><BookSurface book={book}/></div>
      </div>
      <button type="submit" hidden={!canOpen} form="new-adventure" className={s.unseal} aria-label="Open the cover"/>
    </div>
  </div>;
}

export function CreateBook({simple,paused,tea,pour,onCreate,onClose,handingOff,prepare}:Props) {
  const [panel,setPanel]=useState<Panel>('name');
  const [title,setTitle]=useState(sampleTitle);
  const [subtitle,setSubtitle]=useState('');
  const [fabric,setFabric]=useState<MemoryBookDocument['cover']['material']>('linen');
  const [colour,setColour]=useState(colours[0][1]);
  const [blank,setBlank]=useState(false);
  const [format,setFormat]=useState<Format>(formats[4]);
  const [unit,setUnit]=useState<'mm'|'in'>('mm');
  const [dimensions,setDimensions]=useState<number[]>([format[1],format[2]]);
  const [seed]=useState(()=>createBook(sampleTitle,format[1],format[2],colour,fabric,true));
  useEffect(()=>{
    if(handingOff||simple)return;
    // Warm the paper and writing controls only after the camera has settled.
    const timer=window.setTimeout(()=>prepare(seed),540);
    return ()=>window.clearTimeout(timer);
  },[seed,handingOff,prepare,simple]);
  const heading=useRef<HTMLHeadingElement>(null);
  const input=useRef<HTMLInputElement>(null);
  const returning=useRef<HTMLButtonElement|null>(null);
  const submitted=useRef(false);
  const [widthMm,heightMm]=dimensions.map(clamp);
  const shape=widthMm===heightMm?'Square':widthMm>heightMm?'Landscape':'Portrait';
  const valid=dimensions.every(n=>n>=100&&n<=320);

  function choose(next:Format) {
    setFormat(next);
    setDimensions([next[1],next[2]]);
  }
  function show(next:Panel,trigger?:HTMLButtonElement) {
    if(trigger)returning.current=trigger;
    setPanel(next);
  }
  useLayoutEffect(()=>{
    if(panel==='name' && returning.current) {
      returning.current.focus({preventScroll:true});
      returning.current=null;
    } else heading.current?.focus({preventScroll:true});
  },[panel]);
  useEffect(()=>{
    function escape(e:KeyboardEvent) {
      if(e.key!=='Escape'||e.defaultPrevented||submitted.current)return;
      if(panel==='name')onClose();
      else setPanel('name');
    }
    document.addEventListener('keydown',escape);
    return ()=>document.removeEventListener('keydown',escape);
  },[panel,onClose]);

  const book:MemoryBookDocument={
    ...seed,title:title.trim(),subtitle:subtitle.trim(),widthMm,heightMm,
    cover:{color:colour,material:fabric,design:valleyDesign(title.trim(),fabric)},
    bookmaking:{version:1,desk:blank?'blank':'memory'},
  };

  function submit(event:FormEvent) {
    event.preventDefault();
    if(submitted.current)return;
    if(panel!=='name'){show('name');return;}
    if(!valid){show('pages');return;}
    if(!book.title){input.current?.focus();return;}
    submitted.current=true;
    const now=new Date().toISOString();
    const volume=event.currentTarget.parentElement?.querySelector<HTMLElement>('[data-new-cover]');
    liftBook(volume,simple||paused,from=>{
      window.scrollTo({top:0,behavior:'instant'});
      onCreate({...book,createdAt:now,updatedAt:now},from);
    });
  }
  const divisor=unit==='in'?25.4:1;
  const back=panel==='name'?onClose:()=>show('name');
  return <section className={s.creator} data-simple={simple} data-quiet={simple||paused} inert={handingOff} data-handoff={handingOff}
    aria-labelledby="book-setup-heading">
    <div className={(simple?'':room.closeup+' ')+s.workspace}>
      {!simple && <div className={room.tabletop+' '+s.wood} aria-hidden/>}
      <Binding book={book} canOpen={panel==='name'}/>
      <form id="new-adventure" className={s.form} onSubmit={submit}>
        <button type="button" className={s.back} onClick={back}>
          ← {panel!=='name'?'Back to title':simple?'Back to library':'Back to study'}
        </button>
        <h1 id="book-setup-heading" ref={heading} tabIndex={-1}>
          {panel==='name'?'Name your adventure.':panel==='pages'?'Page options':'Design cover'}
        </h1>
        <div className={s.fields} hidden={panel!=='name'}>
          <label className={s.title}>Book title
            <input type="text" ref={input} value={title} maxLength={120} required={panel==='name'} pattern=".*\S.*"
              placeholder="Your book title" title="Enter a title for your book" autoComplete="off"
              onFocus={e=>{if(title===sampleTitle)e.currentTarget.select();}} onChange={e=>setTitle(e.target.value)}/>
          </label>
          <div className={s.label}>Book shape
            <button type="button" className={s.options} onClick={e=>show('pages',e.currentTarget)}>Page options</button>
          </div>
          <div className={s.shapes} role="group" aria-label="Book shape">
            {shapes.map(([name,size])=>
              <button key={name} type="button" aria-pressed={shape===name} onClick={()=>choose(size)}>
                <span aria-hidden style={{aspectRatio:size[1]/size[2]}}/>{name}
              </button>)}
          </div>
          {format[0]==='Custom' && <small>{valid?dimensions.map(v=>Number(v.toFixed(2))).join(' × ')+' mm':'Choose a valid size in Page options.'}</small>}
          <div className={s.actions}>
            <button type="submit" className={s.primary}>Open my book <span aria-hidden>→</span></button>
            <button type="button" className={s.link} onClick={e=>show('design',e.currentTarget)}>Design cover</button>
          </div>
        </div>
        {panel==='pages' && <div className={s.details}>
          <label>Format<select value={format[0]} onChange={e=>choose(formats[e.target.selectedIndex])}>
            {formats.map(([name])=><option key={name}>{name}</option>)}
          </select></label>
          <label>Units<select value={unit} onChange={e=>setUnit(e.target.value==='in'?'in':'mm')}>
            <option value="mm">Millimetres</option><option value="in">Inches</option>
          </select></label>
          <div className={s.pair}>{['Width','Height'].map((label,index)=>
            <label key={label}>{label} ({unit})
              <input type="number" required step="any" min={unit==='in'?3.937:100} max={unit==='in'?12.599:320}
                value={dimensions[index]===0?'':Number((dimensions[index]/divisor).toFixed(3))}
                onChange={e=>{
                  const next=[...dimensions];
                  const value=Number(e.target.value);
                  next[index]=unit==='in' && value>=3.937 && value<=12.599 ? clamp(value*divisor) : value*divisor;
                  setDimensions(next);
                  setFormat(formats[5]);
                }}/>
            </label>)}</div>
          <small>{unit==='mm'?'100–320 mm':'3.94–12.59 inches'} per side</small>
          <label>Start with<select value={blank?'blank':'starter'} onChange={e=>setBlank(e.target.value==='blank')}>
            <option value="starter">Photo and writing prompts</option><option value="blank">Two blank pages</option>
          </select></label>
          <button className={s.primary} type="submit">Done</button>
        </div>}
        {panel==='design' && <div className={s.details}>
          <label>Subtitle (optional)<input type="text" maxLength={200} value={subtitle} onChange={e=>setSubtitle(e.target.value)}/></label>
          <label>Cover material<select value={fabric} onChange={e=>setFabric(e.target.value as typeof fabric)}>
            <option value="linen">Woven linen</option><option value="leather">Leather inspired</option><option value="smooth">Smooth hardcover</option>
          </select></label>
          <div>Cover colour</div>
          <div className={s.swatches}>{colours.map(([name,hex])=>
            <button type="button" key={name} title={name} aria-label={name} aria-pressed={colour===hex}
              onClick={()=>setColour(hex)} style={{'--swatch':hex} as CSSProperties}/>)}
            <input type="color" aria-label="Custom cover colour" value={colour} onChange={e=>setColour(e.target.value)}/>
          </div>
          <button className={s.primary} type="submit">Done</button>
        </div>}
      </form>
      {!simple && <>
        <button type="button" className={room.deskTea} aria-label="Tea steam" aria-pressed={tea} onClick={pour}><i/><i/></button>
        <button type="button" className={room.deskPen} aria-label="Write the book title"
          onClick={()=>{show('name');requestAnimationFrame(()=>input.current?.focus());}}/>
      </>}
    </div>
  </section>;
}
