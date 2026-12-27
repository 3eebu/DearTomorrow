'use client';

import {useId, useRef, useState} from 'react';
import {StationeryDialog} from '@/components/stationery-dialog';
import {formatJourneyTime, journeyPhase, type JourneySummary} from '@/lib/journey-letters';
import './suitcase.css';

const sections = ['Letters', 'Passport', 'Tickets', 'Stamps'] as const;
export type SuitcaseSection = typeof sections[number];
type Props = {
  items:JourneySummary[];
  busy:boolean;
  now:number|null;
  create:(section:SuitcaseSection)=>void;
  pick:(id:string,section:SuitcaseSection)=>void;
};

// Outlines in the original 1671 × 941 paintings. Normalise them once so
// the hinge, straps and front rim stay registered at any screen density.
const outlines = {
  tray: 'M312 625 Q310 596 323 533 L383 269 Q393 217 455 207 L465 184 L1287 250 L1280 271 Q1327 284 1321 357 L1274 700 Q1261 814 1196 816 L1030 798 L889 788 Q746 838 630 761 L383 743 Q312 733 312 625Z',
  apron: 'M312 608 L351 641 L1267 725 L1246 796 L1178 814 L1081 804 L1063 878 L987 862 L1005 802 L907 771 L886 787 Q757 834 635 767 L544 751 L515 830 L450 816 L466 751 L361 740 Q311 715 312 608Z M890 748 L908 746 Q925 787 1056 806 Q1082 785 1112 791 L1287 828 Q1319 839 1307 869 L1298 901 Q1290 927 1263 917 L1083 880 Q1045 870 1057 826 Q917 800 890 748Z',
  lid: 'M316 630 L323 570 L331 565 L375 311 Q364 304 398 209 Q417 161 480 170 L543 169 L565 178 Q577 158 597 165 L646 173 L650 185 L1090 218 Q1099 209 1111 219 L1159 223 L1164 236 L1233 244 Q1310 246 1309 317 L1301 409 L1295 419 L1261 666 Q1257 784 1194 780 L405 705 Q314 700 316 630Z',
  front: 'M316 636 Q316 691 401 697 L1180 773 Q1248 781 1255 725 L1250 768 Q1236 823 1186 813 L924 791 L909 768 Q916 794 966 810 Q989 767 1038 788 L1196 837 Q1224 844 1214 871 L1207 897 Q1201 917 1181 912 L991 864 Q956 855 956 819 L903 792 L880 788 Q757 845 624 771 L401 743 Q313 736 316 636Z'
};

function Contents({section,items,now,busy,create,pick}:Props & {section:SuitcaseSection}){
  const arrived=items.filter(item=>now!==null&&item.arrival.instant<=now)
    .sort((a,b)=>b.arrival.instant-a.arrival.instant);
  const entries=section==='Passport'||section==='Stamps'?arrived:
    section==='Tickets'?[...items].sort((a,b)=>a.departure.instant-b.departure.instant):items;
  return <>
    {!entries.length&&<p className="js-empty">{section==='Stamps'?'A stamp appears here when a saved journey reaches its arrival time.':
      section==='Passport'?'Your past routes will appear here after their scheduled arrival.':
      section==='Tickets'?'Save a journey to keep its itinerary here.':'Start a journey to write the first of six letters along the way.'}</p>}
    <ul className="js-entries" data-section={section}>
      {entries.map(item=>{
        const date=section==='Passport'||section==='Stamps'
          ? new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:item.arrival.zone}).format(item.arrival.instant)
          : null;
        return <li key={item.id}>
          <button type="button" disabled={busy} onClick={()=>pick(item.id,section)}>
            {section==='Stamps'?<>
              <svg aria-hidden="true" viewBox="0 0 80 34" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="53" cy="10" r="7"/><path d="M2 28 23 6 45 28M14 16l8 1 3-4 7 3M34 17l5-4 21 15M3 28h74M19 32h49"/>
              </svg>
              <strong>{item.to.name}</strong><span>{date}</span><small>{item.name}</small>
            </>:<>
              <strong>{item.name}</strong>
              <span>{item.from.name} → {item.to.name}</span>
              <small>{section==='Letters'?item.completed+' of 6 sealed · '+item.opened+' opened':
                section==='Passport'?'Arrived · '+date:formatJourneyTime(item.departure.instant,item.departure.zone)+' · '+journeyPhase(item,now??0)}</small>
            </>}
          </button>
        </li>;
      })}
    </ul>
    <button type="button" className="jl-primary" onClick={()=>create(section)} disabled={busy}>Start a new journey</button>
  </>;
}

export function JourneySuitcase({initialOpen,...props}:Props & {initialOpen:boolean}){
  const [open,setOpen]=useState(initialOpen);
  const [section,setSection]=useState<SuitcaseSection|null>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const id=useId();
  const mask=(name:keyof typeof outlines)=>({clipPath:'url(#'+id+name+')'});
  function close(){
    setOpen(false);
    trigger.current?.focus({preventScroll:true});
  }
  return <section className="js-map" id="jg-suitcase" aria-label="Travel suitcase" tabIndex={-1}
    data-open={open} onKeyDown={event=>{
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
            <div className="js-cover" style={mask('lid')}/>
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
          {sections.map(name=><button type="button" key={name} className={'js-item js-'+name.toLowerCase()}
            aria-label={name} aria-haspopup="dialog" onClick={()=>setSection(name)}/>)}
        </div>
      </div>
    </div>
    {section&&<StationeryDialog title={section} className="js-dialog" dismissOnBackdrop
      eyebrow={<span className="jl-small">My journeys</span>} onClose={()=>setSection(null)}>
      <Contents {...props} section={section} pick={key=>{setSection(null);props.pick(key,section);}}/>
    </StationeryDialog>}
  </section>;
}
