'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { templatePages, templateCover, type AdventureTemplate } from '@/lib/adventure-templates';
import { TemplatePicker } from './template-picker';
import { createBook, formats, valleyDesign, uid, LIMITS, projectBytes, type CoverDesign, type MemoryBookDocument } from '@/lib/memory-books';
import {readPhoto} from '@/lib/memory-book-storage';
import { deskPapers } from '@/lib/bookmaking';
import { paperStyle, PaperBackground } from './creative-objects';
import { lightCloth } from './valley-cover';
import { BindingPreview, type Rotation } from './binding-preview';
import { BookSurface } from './cover-renderer';
import {liftBook,type ClosedBook} from './desk-opening';
import room from './study/study.module.css';
import binding from './binding.module.css';
import s from './create-book.module.css';

type Props = {
  editing?:MemoryBookDocument;
  simple:boolean; paused:boolean; tea:boolean; pour:()=>void;
  prepare:(seed:MemoryBookDocument)=>void;
  onCreate:(book:MemoryBookDocument,from?:ClosedBook)=>void; onClose:()=>void; handingOff:boolean;
};
const sections=[['design','Cover'],['art','Art'],['spine','Spine'],['trim','Trim'],['paper','Paper'],['pages','Size']] as const;
const pictures=[['valley','Valley'],['moon','Moonrise'],['monogram','Initials'],['none','Title only'],
  ['swans','Swans'],['cake','Cake'],['bouquet','Bouquet']] as const;
const letteringOptions=<>
  <option value="gold">Gold foil</option><option value="silver">Silver foil</option>
  <option value="rose">Rose gold</option><option value="engraved">Engraved</option>
  <option value="emboss">Embossed</option><option value="deboss">Debossed</option><option value="print">Printed ink</option>
</>;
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
  </div>;
}

export function CreateBook({simple,paused,tea,pour,onCreate,onClose,handingOff,prepare,editing}:Props) {
  const original=editing?.cover.design;
  const [panel,setPanel]=useState<Panel>(editing?'design':'name');
  const [rotation,rotate]=useState<Rotation>({view:'Front'});
  const [title,setTitle]=useState(editing?.title??sampleTitle);
  const [subtitle,setSubtitle]=useState(editing?.subtitle??'');
  const [fabric,setFabric]=useState<CoverDesign['fabric']>(original?.fabric??'leather');
  const [lettering,setLettering]=useState<CoverDesign['lettering']>(original?.lettering??'gold');
  const [spine,setSpine]=useState(original?.spineTitle??'');
  const [bands,setBands]=useState(original?.bands??true);
  const [marked,setMarked]=useState(!original||!!original.ribbon);
  const [ribbon,setRibbon]=useState(original?.ribbon??ribbons[0][1]);
  const [extras,setExtras]=useState<Partial<CoverDesign>>(original??{});
  const [monogram,setMonogram]=useState(original?.initials??'');
  const [photo,setPhoto]=useState<{id:string;name:string;data:string}>();
  const [uploading,setUploading]=useState(false);
  const [warning,warn]=useState('');
  const file=useRef<HTMLInputElement>(null);
  const art=extras.illustration??'valley';
  function detail(patch:Partial<CoverDesign>,view:Rotation['view']='Front') {
    setExtras(prev=>({...prev,...patch}));
    rotate({view});
  }
  const [paper,setPaper]=useState<typeof deskPapers[number]>(deskPapers[0]);
  const material=fabric==='leather'||fabric==='linen'?fabric:'smooth';
  const designing=panel!=='name';
  const [colour,setColour]=useState(editing?.cover.color??colours[0][1]);
  const [blank,setBlank]=useState(false);
  const [picker,setPicker]=useState(false);
  const [template,setTemplate]=useState<AdventureTemplate>();
  function pick(next?:AdventureTemplate) {
    // Swap defaults, keeping any personal title, uploaded photo and manual choices.
    if (!title.trim() || title===(template?.title??sampleTitle)) setTitle(next?.title??sampleTitle);
    if (colour===(template?.colour??colours[0][1])) setColour(next?.colour??colours[0][1]);
    if (fabric===(template?.fabric??'leather')) setFabric(next?.fabric??'leather');
    if (lettering===(template?.foil??'gold')) setLettering(next?.foil??'gold');
    if (paper===(template?.paper??deskPapers[0])) setPaper(next?.paper??deskPapers[0]);
    if (ribbon===(template?.ribbon??ribbons[0][1])) setRibbon(next?.ribbon??ribbons[0][1]);
    const ornament=(item?:AdventureTemplate)=>item?templateCover(item).design?.ornament:undefined;
    setExtras({...extras,
      illustration:art===(template?.art??'valley')?next?.art:art,
      ornament:extras.ornament===ornament(template)?ornament(next):extras.ornament,
    });
    setTemplate(next);
    if(next)setBlank(false);
    setPicker(false);
  }
  const [format,setFormat]=useState<Format>(formats[4]);
  const [unit,setUnit]=useState<'mm'|'in'>('mm');
  const [dimensions,setDimensions]=useState<number[]>(editing?[editing.widthMm,editing.heightMm]:[format[1],format[2]]);
  const [seed]=useState(()=>editing??createBook(sampleTitle,format[1],format[2],colour,material,true));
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
    rotate({view:next==='spine'?'Spine':'Front'});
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
      if(e.key!=='Escape'||e.defaultPrevented||submitted.current||uploading||picker)return;
      if(panel==='name'||editing)onClose();
      else setPanel('name');
    }
    document.addEventListener('keydown',escape);
    return ()=>document.removeEventListener('keydown',escape);
  },[panel,onClose,editing,uploading,picker]);

  const ink=editing?.cover.color===colour?original?.ink:undefined;
  const selectedPhoto=art==='photo'?photo:undefined;
  const story=useMemo(()=>template?templatePages(template,widthMm/heightMm,paper):undefined,[template,widthMm,heightMm,paper]);
  const book:MemoryBookDocument={
    ...seed,title:title.trim(),subtitle:subtitle.trim(),widthMm,heightMm,
    assets:selectedPhoto?{...seed.assets,[selectedPhoto.id]:{name:selectedPhoto.name,data:selectedPhoto.data}}:seed.assets,
    cover:{color:colour,material,design:{
      ...valleyDesign(title.trim(),material),...extras,fabric,lettering,bands,
      ink:ink??(lightCloth(colour)?'#44291e':'#f6e4c3'),
      initials:art==='monogram'?monogram.trim():original?.illustration==='monogram'?'':original?.initials??'',
      photoId:art==='photo'?(selectedPhoto?.id??original?.photoId):undefined,
      spineTitle:spine.trim(),ribbon:marked?ribbon:undefined,
    }},
    chapters:story?.chapters??seed.chapters,
    pages:story?.pages??(editing?seed.pages:seed.pages.map(p=>({...p,paper:paper.paper,texture:paper.texture}))),
    bookmaking:editing?seed.bookmaking:{version:1,desk:blank?'blank':'memory'},
  };

  async function choosePhoto(image:File) {
    setUploading(true);
    warn('');
    try {
      const data=await readPhoto(image);
      const assets=Object.values(seed.assets);
      if(assets.length>=500||assets.reduce((n,item)=>n+item.data.length,data.length)>LIMITS.assetBytes)
        throw new Error('This photo would exceed the book’s photo budget. Try a smaller file.');
      setPhoto({id:uid(),name:image.name.slice(0,300),data});
      detail({illustration:'photo',photoX:50,photoY:50,photoZoom:1.1});
    } catch(reason) {
      warn(reason instanceof Error?reason.message:'Try another photograph.');
    } finally {setUploading(false);}
  }

  function submit(event:FormEvent) {
    event.preventDefault();
    if(submitted.current||uploading)return;
    if(editing){
      if(projectBytes(book)>LIMITS.projectBytes){warn('The book exceeds 30 MB. Try a smaller photo.');return;}
      onCreate(book);
      return;
    }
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
  const back=panel==='name'||editing?onClose:()=>show('name');
  return <section className={s.creator} data-simple={simple} data-quiet={simple||paused} inert={handingOff} data-handoff={handingOff}
    aria-labelledby="book-setup-heading">
    <div className={(simple?'':room.closeup+' ')+s.workspace}>
      {!simple && <div className={room.tabletop+' '+s.wood} aria-hidden/>}
      {designing&&panel!=='paper'&&panel!=='pages'
        ? <BindingPreview book={book} rotation={rotation} select={rotate}/>
        : <Binding book={book} panel={panel}/>}
      <form data-designing={designing} id="new-adventure" className={s.form} onSubmit={submit}>
        <button type="button" className={s.back} disabled={uploading} onClick={back}>
          ← {editing?'Cancel changes':panel!=='name'?'Back to title':simple?'Back to library':'Back to study'}
        </button>
        <h1 id="book-setup-heading" ref={heading} tabIndex={-1}>
          {designing?'Bind your book.':'Name your adventure.'}
        </h1>
        <div className={s.fields} hidden={panel!=='name'}>
          <button className={s.templates} type="button" aria-haspopup="dialog" onClick={()=>setPicker(true)}>
            <span aria-hidden><i/><i/><i/></span>
            {template?template.occasion+' · 7 pages':'Browse templates'} <b aria-hidden>›</b>
          </button>
          <label className={s.title}>Book title
            <input type="text" ref={input} value={title} maxLength={120} required={panel==='name'} pattern=".*\S.*"
              placeholder="Your book title" title="Enter a title for your book" autoComplete="off"
              onFocus={e=>{if(title===(template?.title??sampleTitle))e.currentTarget.select();}} onChange={e=>setTitle(e.target.value)}/>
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
            {sections.filter(([key])=>!editing||(key!=='pages'&&key!=='paper')).map(([key,label])=><button type="button" key={key} aria-pressed={panel===key} disabled={uploading}
              onClick={()=>show(key)}>{label}</button>)}
          </div>
          <div className={s.details}>
            {panel==='design' && <>
              <label>Subtitle (optional)<input type="text" maxLength={200} value={subtitle} placeholder="A line beneath the title" onChange={e=>setSubtitle(e.target.value)}/></label>
              <label>Cover material<select value={fabric} onChange={e=>setFabric(e.target.value as typeof fabric)}>
                <option value="linen">Woven linen</option><option value="leather">Leather</option>
                <option value="velvet">Velvet</option><option value="vintage">Pressed paper</option>
                <option value="matte">Smooth hardcover</option>
                {original&&!['linen','leather','velvet','vintage','matte'].includes(original.fabric)&&<option value={original.fabric}>{original.fabric}</option>}
              </select></label>
              <div>Cover colour
                <Swatches palette={colours} label="Cover colour" value={colour} change={setColour}/>
              </div>
              <label>Lettering<select value={lettering} onChange={e=>setLettering(e.target.value as typeof lettering)}>
                {letteringOptions}
              </select></label>
            </>}
            {panel==='art' && <>
              <div className={s.choices} role="group" aria-label="Cover illustration">
                {pictures.map(([key,label])=><button type="button" key={key} aria-pressed={art===key} disabled={uploading}
                  onClick={()=>detail({illustration:key})}>
                  <span aria-hidden data-picture={key}>{key==='monogram'?'Aa':key==='none'?'Title':''}</span>{label}
                </button>)}
              </div>
              <input hidden type="file" ref={file} accept="image/jpeg,image/png,image/webp" aria-label="Choose cover photo"
                onChange={e=>{const chosen=e.target.files?.[0];e.target.value='';if(chosen)void choosePhoto(chosen);}}/>
              <div className={s.photoTools}>
                <button type="button" className={s.link} disabled={uploading} onClick={()=>file.current?.click()}>
                  {uploading?'Preparing…':art==='photo'?'Replace photo':'Use a photo'}
                </button>
                {art==='photo'?<button type="button" disabled={uploading} onClick={()=>{detail({illustration:'none'});setPhoto(undefined);warn('');}}>Remove</button>
                  :(photo||original?.photoId)&&<button type="button" disabled={uploading} onClick={()=>detail({illustration:'photo'})}>Restore photo</button>}
              </div>
              {art==='photo' && <div className={s.crop}>
                {(['photoX','photoY','photoZoom'] as const).map((key,index)=><label key={key}>{['Horizontal','Vertical','Zoom'][index]}
                  <input type="range" {...(key==='photoZoom'?{min:1,max:3,step:.05,value:extras[key]??1}:{min:0,max:100,value:extras[key]??50})}
                    onChange={e=>detail({[key]:Number(e.target.value)})}/>
                </label>)}
              </div>}
              {art==='monogram'&&<label>Monogram<input type="text" maxLength={8} value={monogram} placeholder="Book initials"
                onChange={e=>{setMonogram(e.target.value);rotate({view:'Front'});}}/></label>}
              <label>Border<select value={extras.border??'sprigs'} onChange={e=>detail({border:e.target.value as CoverDesign['border']})}>
                <option value="sprigs">Botanical</option><option value="double">Double rule</option><option value="none">No border</option>
              </select></label>
            </>}
            {panel==='spine' && <>
              <label>Spine title<input type="text" maxLength={120} value={spine} placeholder={book.title || 'Same as the cover'}
                onChange={e=>{setSpine(e.target.value);rotate({view:'Spine'});}}/></label>
              <div className={s.pair}>
                <label>Binding<select value={bands?'bands':'plain'} onChange={e=>{setBands(e.target.value==='bands');rotate({view:'Spine'});}}>
                  <option value="bands">Banded</option><option value="plain">Plain</option>
                </select></label>
                <label>Ornament<select value={extras.ornament??'none'} onChange={e=>detail({ornament:e.target.value as CoverDesign['ornament']},'Spine')}>
                  <option value="none">None</option><option value="stars">Stars</option><option value="leaves">Leaves</option>
                </select></label>
              </div>
              <div className={s.pair}>
                <label>Spine lettering<select value={extras.spineLettering??''}
                  onChange={e=>detail({spineLettering:(e.target.value||undefined) as CoverDesign['spineLettering']},'Spine')}>
                  <option value="">Same</option>{letteringOptions}
                </select></label>
                <label>Spine colour<input type="color" value={extras.spineColor??colour}
                  onChange={e=>detail({spineColor:e.target.value},'Spine')}/></label>
              </div>
              {extras.spineColor&&<button className={s.link} type="button" onClick={()=>detail({spineColor:undefined},'Spine')}>Match cover colour</button>}
              <label className={s.check}><input type="checkbox" checked={marked} onChange={e=>setMarked(e.target.checked)}/>Ribbon bookmark</label>
              {marked && <Swatches palette={ribbons} label="Ribbon colour" value={ribbon} change={setRibbon}/>}
            </>}
            {panel==='trim' && <>
              <label className={s.check}><input type="checkbox" checked={extras.corners??fabric==='leather'}
                onChange={e=>detail({corners:e.target.checked})}/>Brass corners</label>
              <label className={s.check}><input type="checkbox" checked={!!extras.clasp}
                onChange={e=>detail({clasp:e.target.checked})}/>Brass clasp</label>
              <label>Back-cover inscription<textarea rows={3} maxLength={120} value={extras.recipient??''}
                onFocus={()=>rotate({view:'Back'})} placeholder="For the one who…" onChange={e=>detail({recipient:e.target.value},'Back')}/></label>
              <small>Up to 120 characters</small>
            </>}
            {panel==='paper' && <>
              <div>Page paper</div>
              <div className={s.stocks} role="group" aria-label="Page paper">
                {deskPapers.map(stock=><button type="button" key={stock.name} aria-pressed={paper===stock} onClick={()=>setPaper(stock)}>
                  <span><i data-stock={stock.texture} style={paperStyle({...book.pages[0],...stock},book)}/></span>
                  {stock.name}
                </button>)}
              </div>
              <label>Start with<select value={template?'guided':blank?'blank':'starter'} onChange={e=>{
                if(template)pick(undefined);
                setBlank(e.target.value==='blank');
              }}>
                {template && <option value="guided">{template.occasion} · 7 pages</option>}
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
          {warning && <small role="alert">{warning}</small>}
          <button disabled={uploading} className={s.primary} type="submit">{editing?'Save binding':'Done'}</button>
        </>}
      </form>
      {picker && <TemplatePicker current={template} seed={seed} close={()=>setPicker(false)} choose={pick}/>}
      {!simple && <>
        <button type="button" className={room.deskTea} aria-label="Tea steam" aria-pressed={tea} onClick={pour}><i/><i/></button>
        <button type="button" className={room.deskPen} disabled={uploading} aria-label="Write the book title"
          onClick={()=>{show('name');requestAnimationFrame(()=>input.current?.focus());}}/>
      </>}
    </div>
  </section>;
}
