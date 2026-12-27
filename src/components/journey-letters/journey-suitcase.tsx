'use client';

import {useId, useRef, useState, type CSSProperties} from 'react';
import {StationeryDialog} from '@/components/stationery-dialog';
import type {JourneySummary} from '@/lib/journey-letters';
import {Collection, StampArt} from './suitcase-collection';
import './suitcase.css';
import './suitcase-collection.css';

const sections = ['Letters', 'Passport', 'Tickets', 'Stamps'] as const;
export type SuitcaseSection = typeof sections[number];
type Props = {
  items:JourneySummary[];
  busy:boolean;
  now:number|null;
  create:(section:SuitcaseSection)=>void;
  pick:(id:string,section:SuitcaseSection)=>void;
  initialOpen:boolean;
  preferenceKey:string;
};

// Bounding boxes in tray.webp. Both the in-place button and the moving piece
// sample this same rectangle so the illustrations register at every size.
const pieces = {
  Passport: [366,293,239,307,'polygon(0 91%,21% 7%,24% 4%,31% 3%,90% 0,95% 1%,100% 9%,82% 93%,79% 97%,73% 99%,64% 99%,4% 95%,0 93%)'],
  Letters: [563,267,453,415,'polygon(0 86%,7% 49%,7% 44%,8% 41%,10% 40%,16% 6%,18% 4%,20% 4%,21% 0,57% 4%,59% 3%,61% 5%,95% 8%,96% 10%,99% 11%,100% 21%,95% 48%,94% 54%,92% 57%,86% 96%,81% 100%,47% 98%,44% 98%,5% 93%,2% 90%)'],
  Tickets: [1026,298,256,147,'polygon(0 29%,5% 18%,6% 13%,72% 0,75% 6%,80% 9%,81% 15%,90% 14%,96% 22%,100% 68%,94% 82%,93% 91%,86% 99%,69% 94%,56% 88%,23% 91%,16% 82%,15% 71%,3% 70%)'],
  Stamps: [978,427,287,292,'polygon(0 82%,16% 12%,20% 4%,26% 0,92% 12%,98% 15%,100% 19%,86% 89%,82% 97%,78% 99%,72% 99%,5% 90%,1% 87%)']
} as const;

function cropStyle(section:SuitcaseSection) {
  const [x,y,w,h,clip]=pieces[section];
  return {
    '--crop':clip,'--size':1671/w*100+'% '+941/h*100+'%',
    '--offset':x/(1671-w)*100+'% '+y/(941-h)*100+'%'
  } as CSSProperties;
}

function pieceStyle(section:SuitcaseSection) {
  const [x,y,w,h]=pieces[section];
  return {...cropStyle(section),left:x/1671*100+'%',top:y/941*100+'%',width:w/1671*100+'%',height:h/941*100+'%'};
}

function lift(name:SuitcaseSection,button:HTMLButtonElement) {
  const face=button.querySelector('.js-piece')!;
  const rect=face.getBoundingClientRect();
  const width=Math.min(window.innerWidth*.68,window.innerHeight*.52*rect.width/rect.height,
    name==='Tickets'?435:name==='Letters'?380:310);
  return {name,style:{
    ...cropStyle(name),
    '--take-x':rect.left+rect.width/2+'px','--take-y':rect.top+rect.height/2+'px',
    '--take-w':rect.width+'px','--take-h':rect.height+'px','--lift':width/rect.width
  } as CSSProperties};
}

// Outlines in the original 1671 × 941 paintings. Normalise them once so
// the hinge, straps and front rim stay registered at any screen density.
const outlines = {
  tray: 'M312 625 Q310 596 323 533 L383 269 Q393 217 455 207 L465 184 L1287 250 L1280 271 Q1327 284 1321 357 L1274 700 Q1261 814 1196 816 L1030 798 L889 788 Q746 838 630 761 L383 743 Q312 733 312 625Z',
  apron: 'M312 608 L351 641 L1267 725 L1246 796 L1178 814 L1081 804 L1063 878 L987 862 L1005 802 L907 771 L886 787 Q757 834 635 767 L544 751 L515 830 L450 816 L466 751 L361 740 Q311 715 312 608Z M890 748 L908 746 Q925 787 1056 806 Q1082 785 1112 791 L1287 828 Q1319 839 1307 869 L1298 901 Q1290 927 1263 917 L1083 880 Q1045 870 1057 826 Q917 800 890 748Z',
  lid: 'M316 630 L323 570 L331 565 L375 311 Q364 304 398 209 Q417 161 480 170 L543 169 L565 178 Q577 158 597 165 L646 173 L650 185 L1090 218 Q1099 209 1111 219 L1159 223 L1164 236 L1233 244 Q1310 246 1309 317 L1301 409 L1295 419 L1261 666 Q1257 784 1194 780 L405 705 Q314 700 316 630Z',
  front: 'M316 636 Q316 691 401 697 L1180 773 Q1248 781 1255 725 L1250 768 Q1236 823 1186 813 L924 791 L909 768 Q916 794 966 810 Q989 767 1038 788 L1196 837 Q1224 844 1214 871 L1207 897 Q1201 917 1181 912 L991 864 Q956 855 956 819 L903 792 L880 788 Q757 845 624 771 L401 743 Q313 736 316 636Z'
};

export function JourneySuitcase({initialOpen,preferenceKey,...props}:Props){
  const [open,setOpen]=useState(initialOpen);
  const [active,setActive]=useState<ReturnType<typeof lift>|null>(null);
  const [pinned,setPinned]=useState(()=>{
    try {return localStorage.getItem(preferenceKey);}
    catch {return null;}
  });
  const [notice,setNotice]=useState('');
  const section=active?.name;
  const stamp=props.items.find(item=>item.id===pinned && props.now!==null && item.arrival.instant<=props.now);
  function pin(item:JourneySummary) {
    const next=pinned===item.id?null:item.id;
    setPinned(next);
    const message=next?'On your suitcase. Close the lid to see it.':'Removed from your suitcase.';
    try {
      if(next)localStorage.setItem(preferenceKey,next);
      else localStorage.removeItem(preferenceKey);
      setNotice(message);
    } catch {setNotice('Browser storage is unavailable. This change will only last until you leave the suitcase.');}
  }
  const trigger=useRef<HTMLButtonElement>(null);
  const id=useId();
  const mask=(name:keyof typeof outlines)=>({clipPath:'url(#'+id+name+')'});
  function close(){
    setOpen(false);
    trigger.current?.focus({preventScroll:true});
  }
  return <section className="js-map" id="jg-suitcase" aria-label="Travel suitcase" tabIndex={-1}
    data-open={open} data-taken={section} style={active?.style} onKeyDown={event=>{
      if(event.key==='Escape'&&open&&!section){event.preventDefault();close();}
    }}>
    <svg width="0" height="0" aria-hidden="true" className="js-masks">
      <defs>{Object.entries(outlines).map(([name,d])=>
        <clipPath key={name} id={id+name} clipPathUnits="objectBoundingBox">
          <path transform="scale(0.000598444 0.001062699)" d={d}/>
        </clipPath>
      )}</defs>
    </svg>
    <a className="js-back" href="#jg-globe">↑ Back to globe</a>
    <a className="js-list" href="#jl-library-title">View as list ↓</a>
    <div className="js-stage">
      <div className="js-art">
        <div aria-hidden="true" className="js-shadow"/>
        <div aria-hidden="true" className="js-tray" style={mask('tray')}/>
        <div aria-hidden="true" className="js-apron" style={mask('apron')}/>
        <div aria-hidden="true" className="js-front" style={mask('front')}/>
        <div aria-hidden="true" className="js-hinge">
          <div className="js-panel">
            <div className="js-cover" style={mask('lid')}>
              {stamp&&<StampArt item={stamp}/>}
            </div>
            <div className="js-lining"/>
          </div>
        </div>
        <button type="button" className="js-toggle" ref={trigger} aria-expanded={open} aria-controls={id+'objects'}
          onClick={()=>open?close():setOpen(true)}>
          <span>{open?'Close suitcase':'Open the suitcase'}<svg aria-hidden="true" viewBox="0 0 52 32">
            <path d="M2 28Q30 30 46 4M32 9 46 4 48 18" stroke="currentColor" fill="none" strokeWidth="2.4" strokeLinecap="round"/>
          </svg></span>
        </button>
        <div className="js-objects" id={id+'objects'} hidden={!open}>
          {sections.map(name=><button type="button" key={name} className="js-item"
            style={pieceStyle(name)} data-lifted={section===name}
            aria-label={name} aria-haspopup="dialog" onClick={event=>{
              setNotice('');
              setActive(lift(name,event.currentTarget));
            }}>
            <span aria-hidden="true" className="js-piece"/>
          </button>)}
        </div>
      </div>
    </div>
    {section&&<StationeryDialog title={section} className="js-dialog" dismissOnBackdrop
      eyebrow={<span className="js-imprint">Dear Tomorrow</span>} onClose={()=>setActive(null)}>
      <Collection section={section} items={props.items} now={props.now} busy={props.busy}
        pinned={stamp?.id} pin={pin} notice={notice}
        pick={key=>{setActive(null);props.pick(key,section);}} create={()=>props.create(section)}/>
    </StationeryDialog>}
  </section>;
}
