'use client';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { createBook, formats, valleyDesign, type CoverDesign, type MemoryBookDocument } from '@/lib/memory-books';
import { deskPapers } from '@/lib/bookmaking';
import { paperStyle, PaperBackground } from './creative-objects';
import { BookSpine, lightCloth } from './valley-cover';
import { BookSurface } from './cover-renderer';
import {liftBook,type ClosedBook} from './desk-opening';
import room from './study/study.module.css';
import binding from './binding.module.css';
import s from './create-book.module.css';

type Props = {
  simple:boolean; paused:boolean; tea:boolean; pour:()=>void;
  prepare:(seed:MemoryBookDocument)=>void;
  onCreate:(book:MemoryBookDocument,from?:ClosedBook)=>void; onClose:()=>void; handingOff:boolean;
};
const sections=[['design','Cover'],['spine','Spine'],['paper','Paper'],['pages','Size']] as const;
type Panel='name'|typeof sections[number][0];
type Format=typeof formats[number];
const shapes=[['Square',formats[1]],['Portrait',formats[2]],['Landscape',formats[4]]] as const;
const colours=[['Mulberry','#691c31'],['Pine','#244e40'],['Midnight','#243555'],['Chestnut','#78402a'],['Plum','#512a4a']];
const ribbons=[['Honey','#d59430'],['Rose','#ae4254'],['Sage','#828e63'],['Blue','#506898'],['Ivory','#eee2c8']];
const sampleTitle='The Long Way Home';
const clamp=(mm:number)=>Math.min(320,Math.max(100,mm));

function Swatches({palette,value,change,label}:{palette:string[][];value:string;change:(value:string)=>void;label:string}) {
  return <div className={s.swatches} role="group" aria-label={label}>
    {palette.map(([name,hex])=>
      <button type="button" key={name} title={name} aria-label={name} aria-pressed={value===hex}
        onClick={()=>change(hex)} style={{'--swatch':hex} as CSSProperties}/>)}
    <input type="color" aria-label={'Custom '+label.toLowerCase()} title={'Custom '+label.toLowerCase()}
      value={value} onChange={e=>change(e.target.value)}/>
  </div>;
}

function Binding({book,panel}:{book:MemoryBookDocument;panel:Panel}) {
  const ratio=book.widthMm/book.heightMm;
  const ribbon=book.cover.design?.ribbon;
  // Leave room to compare the spine with the cover. Scale the longest side
  // within a readable range, so even two square sizes look different.
  const size=Math.min(1.08,.58+Math.max(book.widthMm,book.heightMm)/605);
  return <div className={s.display} data-preview={panel}>
    <div data-new-cover className={s.volume} style={{'--ratio':ratio,'--size':size,'--cloth':book.cover.color} as CSSProperties}>
      <div className={binding.block} style={{'--stock':book.pages[0]?.paper} as CSSProperties} aria-hidden/>
      {ribbon && <div className={binding.ribbon} style={{'--ribbon':ribbon} as CSSProperties}/>}
      <div className={s.hinge} data-board aria-hidden>
        <div className={s.board}><BookSurface book={book}/></div>
      </div>
      {panel==='paper' && <div className={s.proof} aria-hidden>
        <PaperBackground book={book} page={book.pages[0]}/>
        {book.bookmaking?.desk==='memory' && <div className={s.mount}>
          <svg viewBox="0 0 42 33" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M5 8H12L16 3H26L30 8H37Q40 8 40 11V27Q40 30 37 30H5Q2 30 2 27V11Q2 8 5 8Z"/>
            <circle cx="21" cy="18" r="8"/>
          </svg>
        </div>}
        <small>1</small>
      </div>}
      <button type="submit" hidden={panel!=='name'} form="new-adventure" className={s.unseal} aria-label="Open the cover"/>
    </div>
    {panel==='spine' && <div className={s.inscription} aria-hidden><BookSpine book={book}/></div>}
  </div>;
}

export function CreateBook({simple,paused,tea,pour,onCreate,onClose,handingOff,prepare}:Props) {
  const [panel,setPanel]=useState<Panel>('name');
  const [title,setTitle]=useState(sampleTitle);
  const [subtitle,setSubtitle]=useState('');
  const [fabric,setFabric]=useState<CoverDesign['fabric']>('leather');
  const [lettering,setLettering]=useState<CoverDesign['lettering']>('gold');
  const [spine,setSpine]=useState('');
  const [bands,setBands]=useState(true);
  const [marked,setMarked]=useState(true);
  const [ribbon,setRibbon]=useState(ribbons[0][1]);
  const [paper,setPaper]=useState<typeof deskPapers[number]>(deskPapers[0]);
  const material=fabric==='leather'||fabric==='linen'?fabric:'smooth';
  const designing=panel!=='name';
  const [colour,setColour]=useState(colours[0][1]);
  const [blank,setBlank]=useState(false);
  const [format,setFormat]=useState<Format>(formats[4]);
  const [unit,setUnit]=useState<'mm'|'in'>('mm');
  const [dimensions,setDimensions]=useState<number[]>([format[1],format[2]]);
  const [seed]=useState(()=>createBook(sampleTitle,format[1],format[2],colour,material,true));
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
  const previousSize=useRef<{width:number;height:number}>(null);
  const resize=useRef<Animation>(null);
  const [widthMm,heightMm]=dimensions.map(clamp);
  const shape=widthMm===heightMm?'Square':widthMm>heightMm?'Landscape':'Portrait';
  const valid=dimensions.every(n=>n>=100&&n<=320);

  // Measure only at the two ends of a preset change. Resizing the type
  // container on every frame would continuously re-fit the entire title.
  function choose(next:Format) {
    const volume=heading.current?.closest('section')?.querySelector<HTMLElement>('[data-new-cover]');
    if(volume && !simple && !paused && !matchMedia('(prefers-reduced-motion: reduce)').matches){
      previousSize.current={width:volume.offsetWidth,height:volume.offsetHeight};
    }
    setFormat(next);
    setDimensions([next[1],next[2]]);
  }
  useLayoutEffect(()=>{
    const from=previousSize.current;
    previousSize.current=null;
    const volume=heading.current?.closest('section')?.querySelector<HTMLElement>('[data-new-cover]');
    if(!from || !volume || !volume.offsetHeight || !volume.offsetWidth)return;
    const animation=volume.animate([
      {scale:from.width/volume.offsetWidth+' '+from.height/volume.offsetHeight},
      {scale:'1 1'},
    ],{duration:240,easing:'cubic-bezier(.22,.75,.25,1)'});
    resize.current=animation;
    return ()=>animation.cancel();
  },[dimensions]);
  function show(next:Panel,trigger?:HTMLButtonElement) {
    if(trigger)returning.current=trigger;
    setPanel(next);
  }
  useLayoutEffect(()=>{
    if(!designing && returning.current) {
      returning.current.focus({preventScroll:true});
      returning.current=null;
    } else heading.current?.focus({preventScroll:true});
  },[designing]);
  useEffect(()=>{
    function escape(e:KeyboardEvent) {
      if(e.key!=='Escape'||e.defaultPrevented||submitted.current)return;
      if(panel==='name')onClose();
      else setPanel('name');
    }
    document.addEventListener('keydown',escape);
    return ()=>document.removeEventListener('keydown',escape);
  },[panel,onClose]);

  const ink=lightCloth(colour)?'#44291e':'#f6e4c3';
  const book:MemoryBookDocument={
    ...seed,title:title.trim(),subtitle:subtitle.trim(),widthMm,heightMm,
    cover:{color:colour,material,design:{
      ...valleyDesign(title.trim(),material),fabric,lettering,bands,ink,
      spineTitle:spine.trim()||title.trim(),ribbon:marked?ribbon:undefined,
    }},
    pages:seed.pages.map(p=>({...p,paper:paper.paper,texture:paper.texture})),
    bookmaking:{version:1,desk:blank?'blank':'memory'},
  };

  function submit(event:FormEvent) {
    event.preventDefault();
    if(submitted.current)return;
    if(panel!=='name'){show('name');return;}
    if(!valid){show('pages');return;}
    if(!book.title){input.current?.focus();return;}
    submitted.current=true;
    resize.current?.cancel();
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
      <Binding book={book} panel={panel}/>
      <form data-designing={designing} id="new-adventure" className={s.form} onSubmit={submit}>
        <button type="button" className={s.back} onClick={back}>
          ← {panel!=='name'?'Back to title':simple?'Back to library':'Back to study'}
        </button>
        <h1 id="book-setup-heading" ref={heading} tabIndex={-1}>
          {designing?'Bind your book.':'Name your adventure.'}
        </h1>
        <div className={s.fields} hidden={panel!=='name'}>
          <label className={s.title}>Book title
            <input type="text" ref={input} value={title} maxLength={120} required={panel==='name'} pattern=".*\S.*"
              placeholder="Your book title" title="Enter a title for your book" autoComplete="off"
              onFocus={e=>{if(title===sampleTitle)e.currentTarget.select();}} onChange={e=>setTitle(e.target.value)}/>
          </label>
          <div className={s.label}>Book shape</div>
          <div className={s.shapes} role="group" aria-label="Book shape">
            {shapes.map(([name,size])=>
              <button key={name} type="button" aria-pressed={shape===name} onClick={()=>choose(size)}>
                <span aria-hidden style={{aspectRatio:size[1]/size[2]}}/>{name}
              </button>)}
          </div>
          {format[0]==='Custom' && <small>{valid?dimensions.map(v=>Number(v.toFixed(2))).join(' × ')+' mm':'Choose a valid size in Page options.'}</small>}
          <div className={s.actions}>
            <button type="button" className={s.link} onClick={e=>show('design',e.currentTarget)}>Design cover</button>
            <button type="button" className={s.link} onClick={e=>show('pages',e.currentTarget)}>Page options</button>
          </div>
          <button type="submit" className={s.primary}>Open my book <span aria-hidden>→</span></button>
        </div>
        {panel!=='name' && <>
          <div className={s.sections} role="group" aria-label="Book design">
            {sections.map(([key,label])=><button type="button" key={key} aria-pressed={panel===key}
              onClick={()=>show(key)}>{label}</button>)}
          </div>
          <div className={s.details}>
            {panel==='design' && <>
              <label>Subtitle (optional)<input type="text" maxLength={200} value={subtitle} placeholder="A line beneath the title" onChange={e=>setSubtitle(e.target.value)}/></label>
              <label>Cover material<select value={fabric} onChange={e=>setFabric(e.target.value as typeof fabric)}>
                <option value="linen">Woven linen</option><option value="leather">Leather</option>
                <option value="velvet">Velvet</option><option value="vintage">Pressed paper</option>
                <option value="matte">Smooth hardcover</option>
              </select></label>
              <div>Cover colour
                <Swatches palette={colours} label="Cover colour" value={colour} change={setColour}/>
              </div>
              <label>Lettering<select value={lettering} onChange={e=>setLettering(e.target.value as typeof lettering)}>
                <option value="gold">Gold foil</option><option value="silver">Silver foil</option>
                <option value="rose">Rose gold</option><option value="engraved">Engraved</option>
                <option value="emboss">Embossed</option><option value="print">Printed ink</option>
              </select></label>
            </>}
            {panel==='spine' && <>
              <label>Spine title<input type="text" maxLength={120} value={spine} placeholder={book.title || 'Same as the cover'}
                onChange={e=>setSpine(e.target.value)}/></label>
              <small>Leave empty to use the book title.</small>
              <label>Binding<select value={bands?'bands':'plain'} onChange={e=>setBands(e.target.value==='bands')}>
                <option value="bands">Banded spine</option><option value="plain">Plain spine</option>
              </select></label>
              <label className={s.check}><input type="checkbox" checked={marked} onChange={e=>setMarked(e.target.checked)}/>Ribbon bookmark</label>
              {marked && <Swatches palette={ribbons} label="Ribbon colour" value={ribbon} change={setRibbon}/>}
            </>}
            {panel==='paper' && <>
              <div>Page paper</div>
              <div className={s.stocks} role="group" aria-label="Page paper">
                {deskPapers.map(stock=><button type="button" key={stock.name} aria-pressed={paper===stock} onClick={()=>setPaper(stock)}>
                  <span><i data-stock={stock.texture} style={paperStyle({...book.pages[0],...stock},book)}/></span>
                  {stock.name}
                </button>)}
              </div>
              <label>Start with<select value={blank?'blank':'starter'} onChange={e=>setBlank(e.target.value==='blank')}>
                <option value="starter">Photo and writing prompts</option><option value="blank">Two blank pages</option>
              </select></label>
            </>}
            {panel==='pages' && <>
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
              <div className={s.summary} role="status">{valid?shape+' · '+dimensions.map(n=>Number((n/divisor).toFixed(2))).join(' × ')+' '+unit:'Enter a valid width and height.'}</div>
            </>}
          </div>
          <button className={s.primary} type="submit">Done</button>
        </>}
      </form>
      {!simple && <>
        <button type="button" className={room.deskTea} aria-label="Tea steam" aria-pressed={tea} onClick={pour}><i/><i/></button>
        <button type="button" className={room.deskPen} aria-label="Write the book title"
          onClick={()=>{show('name');requestAnimationFrame(()=>input.current?.focus());}}/>
      </>}
    </div>
  </section>;
}
