'use client';

import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import type { MemoryBookDocument } from '@/lib/memory-books';
import s from './valley-cover.module.css';

function Sprig() {
  return <svg viewBox="0 0 96 80" aria-hidden fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.25">
    <path d="M4 75Q10 22 85 7M14 46Q22 31 22 12M11 54Q20 43 34 44M35 25Q46 18 57 25M53 16Q62 11 65 4"/>
    <g fill="currentColor" stroke="none">
      <path d="M8 61Q0 56 5 47Q10 52 8 61M14 45Q5 40 10 30Q17 37 14 45M17 38Q19 26 32 26Q26 36 17 38M21 29Q10 21 16 15Q21 20 21 29M22 22Q29 13 32 14Q32 21 22 22M21 47Q25 55 33 50L21 47M41 22Q30 15 38 10Q42 15 41 22M46 20Q51 8 57 9Q54 17 46 20M52 23Q61 19 68 25L52 23M61 14Q73 11 75 19Q67 19 61 14M71 10Q76 2 81 4L71 10"/>
      <circle cx="23" cy="9" r="2.6"/><circle cx="29" cy="7" r="1.4"/><circle cx="36" cy="44" r="2.3"/>
      <circle cx="60" cy="27" r="1.7"/><circle cx="89" cy="6" r="2.6"/><circle cx="84" cy="12" r="1.8"/>
    </g>
  </svg>;
}

type CoverBook=Pick<MemoryBookDocument,'title'|'subtitle'|'cover'> & Partial<Pick<MemoryBookDocument,'assets'>>;

export function lightCloth(hex:string){
  const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
  return r*.299+g*.587+b*.114>155;
}

export function BookSpine({book,vertical=false,inscription}:{book:CoverBook;vertical?:boolean;inscription?:string}) {
  const design=book.cover.design!;
  const text=inscription || design.spineTitle || book.title;
  const dye=design.spineColor??book.cover.color;
  const ink=design.spineColor?(lightCloth(dye)?'#44291e':'#f6e4c3'):design.ink;
  return <i className={s.spine} data-vertical={vertical} data-ink={design.spineLettering??design.lettering} data-light={lightCloth(dye)}
    data-bands={design.bands} data-weave={design.fabric} data-ornament={design.ornament??'none'}
    style={{'--cloth':dye,'--ink':ink} as CSSProperties}>
    {design.ornament && design.ornament!=='none' && [0,1].map(end=>
      <svg key={end} viewBox="0 0 40 40" aria-hidden fill="currentColor">
        {design.ornament==='stars' ? <path d="M20 0Q22 18 35 20Q22 22 20 40Q18 22 5 20Q18 18 20 0M6 4L8 8 12 10 8 11 6 16 5 11 1 10 5 8ZM34 24L36 28 40 30 36 31 34 36 33 31 29 30 33 28Z"/>
        : <path d="M20 38Q18 18 20 13Q11 6 20 0Q29 6 21 13V38M20 21Q3 21 5 7Q17 9 20 21M20 21Q37 21 35 7Q23 9 20 21M20 32Q5 32 4 21Q16 20 20 32M20 32Q35 32 36 21Q24 20 20 32"/>}
      </svg>)}
    <b style={{'--length':Math.max(1,Array.from(text).length)} as CSSProperties}>{text}</b>
  </i>;
}

export function ValleyCover({book,back=false}:{book:CoverBook;back?:boolean}) {
  const area=useRef<HTMLDivElement>(null);
  const design=book.cover.design!;
  const words=book.title.trim().split(/\s+/);
  const accent=words.length<=5 && book.title.length<35 ? words.pop() : undefined;
  const title=<>{words.join(' ')}{accent && <> <em>{accent}</em></>}</>;
  const foil=['gold','silver','rose'].includes(design.lettering);
  const art=back?'none':design.illustration??'valley';
  const photo=design.photoId && book.assets?.[design.photoId]?.data;
  const position=(design.photoX??50)+'% '+(design.photoY??50)+'%';
  const monogram=Array.from(design.initials.trim() || book.title.trim().split(/\s+/).map(w=>Array.from(w)[0]).slice(0,2).join('')).slice(0,8).join('');
  const imprint=[art!=='monogram'&&design.initials,design.branding?'Dear Tomorrow':'',design.date].filter(Boolean).join(' · ');

  // Fit the lettering to the actual typeface, including long unbroken names.
  useLayoutEffect(()=>{
    const box=area.current!;
    function fit() {
      if(!box.clientHeight)return;
      box.style.removeProperty('--fit');
      const overflows=()=>box.scrollHeight>box.clientHeight+1 || box.scrollWidth>box.clientWidth+1;
      if(!overflows())return;
      let lo=.05,hi=1;
      for(let i=0;i<6;i++){
        const size=(lo+hi)/2;
        box.style.setProperty('--fit',String(size));
        if(overflows())hi=size;
        else lo=size;
      }
      box.style.setProperty('--fit',String(lo));
    }
    fit();
    const observer=new ResizeObserver(fit);
    observer.observe(box);
    document.fonts.addEventListener('loadingdone',fit);
    return ()=>{observer.disconnect();document.fonts.removeEventListener('loadingdone',fit);};
  },[book.title,book.subtitle,imprint,art,design.recipient]);

  return <div className={s.cloth} data-ink={design.lettering} data-light={lightCloth(book.cover.color)} data-weave={design.fabric} data-bands={design.bands}
    data-art={art} data-back={back} data-border={design.border??'sprigs'}
    style={{backgroundColor:book.cover.color,'--ink':design.ink,'--spine-dye':design.spineColor??book.cover.color} as CSSProperties}>
    <div className={s.binding} aria-hidden><i/><i/><i/></div>
    {design.fabric==='leather' && <div className={s.seam} aria-hidden/>}
    <div className={s.frame}>
      {(!design.border||design.border==='sprigs')&&<><Sprig/><Sprig/></>}
      <div className={s.type} ref={area}>
        {back ? <div className={s.message}>{design.recipient}</div> : <div>
          {imprint && <div className={s.imprint}>{imprint}</div>}
          <div className={s.stamp}>
            <div className={s.name}>{title}</div>
            {foil && <div className={s.name} data-foil-light aria-hidden>{title}</div>}
          </div>
          {book.subtitle && <div className={s.subtitle}>{book.subtitle}</div>}
        </div>}
      </div>
      {['valley','moon','swans','cake','bouquet'].includes(art) && <div className={s.valley} aria-hidden>{foil && <i data-foil-light/>}</div>}
      {art==='monogram' && <div className={s.seal}>
        <span style={{fontSize:Math.min(39,94/Math.max(1,monogram.replace(/\s/g,'').length))+'cqmin'}}>{monogram}</span>
      </div>}
      {art==='photo' && photo && <div className={s.portrait}><i style={{backgroundImage:'url("'+photo+'")',
        backgroundPosition:position,transformOrigin:position,transform:'scale('+(design.photoZoom??1)+')'}}/></div>}
    </div>
    {(design.corners??design.fabric==='leather') && <div className={s.guards} aria-hidden><i/><i/></div>}
    {design.clasp && <div className={s.clasp} aria-hidden/>}
  </div>;
}
