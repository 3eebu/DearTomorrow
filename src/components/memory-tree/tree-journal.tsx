'use client';

import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { TreeIcon } from './tree-icons';
import { MAX_MEMORIES, dayNumber, daysInMonth, displayDay, initialSettings, localDay, newTree, nextAnniversary,
  type Chapter, type Memory, type Photo, type Tree } from '@/lib/memory-tree';

const sampleTitles=[
  'A hello in the rain','The long way home','Two cups, one umbrella','Grilled peaches','The first photograph',
  'Wednesday at the market','Cherries from the roadside','Keys to the little flat','The missed train',
  'Birthday by candlelight','The coat you lent me','When the ferry was late','New Year at the kitchen window',
  'Our first spring','A shelf for the cookbooks','Breakfast on the steps','The night they played our song',
  'Your grandmother’s recipe','Red leaves on the footpath','Friday on the sofa','The morning after the flood',
  'Our first mountain trail','Postcards from Porto','The book you read aloud','A picnic behind the museum',
  'Boxes in the hallway','The quiet beach','The dinner we nearly burned','Coffee in the snow',
  'Dancing while the kettle boiled','One more day by the sea','A promise we kept',
];
const sampleStories=[
  'We stood there long after the rain stopped. Neither of us wanted to be the first to say goodbye.',
  'We took the scenic route and arrived after dark. All I remember is how much we laughed.',
  'I wrote it down on the back of a receipt because I knew I would want to remember the small details.',
  'There was a moment when everything went quiet. I looked up and you were already looking at me.',
  'We tucked a little piece of that afternoon away to bring out on days when we needed it.',
  'It was an ordinary day, right up until it became the one we kept telling people about.',
];
export const seedling=newTree({...initialSettings},'unplanted',1581479201);
const exampleNow=new Date();
function exampleDay(index:number) {
  if(index<12)return localDay(new Date(2020,1+index,16+index%4,12));
  // Spread the fictional memories across the age palette, through the current month.
  return localDay(new Date(exampleNow.getFullYear(),exampleNow.getMonth(),
    exampleNow.getDate()-Math.round(1550*((31-index)/19)**2),12));
}
export const sampleTree:Tree={
  ...newTree({...initialSettings,name:'The Orchard Years',start:'2020-02-16',season:'spring'},'example',247379339),
  nextLeaf:sampleTitles.length,
  memories:sampleTitles.map((title,i)=>({id:'sample-'+i,slot:i,title,date:exampleDay(i),
    time:i===0?'16:40':'',story:sampleStories[i%sampleStories.length],chapterId:'branch-'+(i%6),location:'',
    tags:i%7===0?['together']:[],photos:[],favorite:i%5===0,milestone:i%7===0,annual:i===0})),
};
sampleTree.memories[1].date=sampleTree.memories[0].date;

// The example URL is read-only. Exercise every growth stage without writing
// a test tree to a visitor's local storage or synced account.
export function exampleTree(count:number):Tree {
  if(!Number.isInteger(count)||count<1)return sampleTree;
  const size=Math.min(count,MAX_MEMORIES);
  const memories=Array.from({length:size},(_,slot)=>{
    const entry=sampleTree.memories[slot%sampleTree.memories.length];
    if(slot<sampleTree.memories.length)return entry;
    const date=new Date(2019,0,slot+1,12);
    return {...entry,id:'sample-'+slot,slot,date:localDay(date),
      title:entry.title+' · '+(slot+1),chapterId:'branch-'+slot%6,annual:false};
  });
  return {...sampleTree,nextLeaf:size,memories};
}

type ReadResult=(memory:Memory,button:HTMLButtonElement)=>void;
const monthName=new Intl.DateTimeFormat('en-US',{month:'short'});

export function MemoryRows({memories,selected,choose}:{memories:Memory[];selected:string;choose:ReadResult}){
  return <ul className="mt-rows">{memories.map(m=><li key={m.id}><button onClick={e=>choose(m,e.currentTarget)}
    aria-current={m.id===selected?'true':undefined}>
    <time dateTime={m.date} aria-label={displayDay(m.date)}>{monthName.format(new Date(m.date+'T12:00:00'))} {Number(m.date.slice(-2))}
      <small>{m.date.slice(0,4)}</small></time>
    <span>{m.title}</span>
    <span className="mt-marks">
      {m.favorite&&<span aria-label="Favorite"><TreeIcon name="heart" size={14}/></span>}
      {m.milestone&&<span aria-label="Milestone"><TreeIcon name="star" size={14}/></span>}
    </span>
    <TreeIcon name="next" size={14}/>
  </button></li>)}</ul>;
}

function CalendarMark({flower=false}:{flower?:boolean}){
  return <svg aria-hidden="true" viewBox="0 0 20 20" width="17" height="17">
    {flower?<g fill="#ab5460">
      {[0,72,144,216,288].map(angle=><ellipse key={angle} cx="10" cy="5" rx="3.3" ry="4.5" transform={`rotate(${angle} 10 10)`}/>)}
      <circle cx="10" cy="10" r="2.7" fill="#eac079"/>
    </g>:<>
      <path fill="#6b773e" d="M4 16Q1 5 18 2Q18 17 4 16"/>
      <path stroke="#f3db9e" fill="none" d="M4 16L15 5M9 11L9 7M10 10L14 10"/>
    </>}
  </svg>;
}

function CalendarTwig({month}:{month:number}){
  const season=Math.floor(month%12/3);
  const palette=[['#566956','#859380'],['#89924c','#acb669'],['#576b36','#899944'],['#b3592f','#d69239']][season];
  return <svg aria-hidden="true" className="mt-twig" viewBox="0 0 122 78" fill="none">
    <path d="M4 70Q23 34 105 19M29 46Q42 32 41 15M65 30L79 37" stroke="#865f44" strokeWidth="1.6"/>
    {[[13,57,-74],[22,49,14],[37,35,-112],[42,23,-54],[52,34,30],[63,30,-69],[75,35,10],[88,23,16],[96,21,-26]].map(([x,y,a],i)=>
      <g key={i} transform={`translate(${x} ${y}) rotate(${a})`}>
        <path d="M0 0Q6 -10 23 0Q9 10 0 0" fill={palette[i%2]}/>
        <path d="M0 0L17 0" stroke="#f1daa7" strokeWidth=".8"/>
      </g>)}
    {season===1?<g transform="translate(31 3) scale(1.2)"><CalendarMark flower/></g>:
      <g fill={['#97393f','','#b28033','#843948'][season]}><circle cx="41" cy="15" r="4"/><circle cx="32" cy="19" r="3"/></g>}
  </svg>;
}

export function Calendar({tree,today,month,day,selectMonth,selectDay,visitDate}:{
  tree:Tree;today:string;month:string;day:string;selectMonth:(s:string)=>void;selectDay:(s:string)=>void;
  visitDate:(date:string,opener:HTMLButtonElement)=>void;
}){
  const touch=useRef<{x:number;y:number}|null>(null);
  const [year,number]=month.split('-').map(Number);
  const count=daysInMonth(year,number),start=new Date(year,number-1,1,12).getDay();
  const entries=useMemo(()=>{
    const days=new Map<string,Memory[]>();
    function add(key:string,m:Memory){const current=days.get(key)??[];if(!current.includes(m))days.set(key,[...current,m]);}
    for(const m of tree.memories){
      if(m.date.startsWith(month))add(m.date,m);
      if(m.annual&&year>=Number(m.date.slice(0,4))){
        const anniversary=nextAnniversary(m.date,year+'-01-01');
        if(anniversary.startsWith(month))add(anniversary,m);
      }
    }
    return days;
  },[tree.memories,year,month]);
  function shift(delta:number){
    const next=localDay(new Date(year,number-1+delta,1,12)).slice(0,7);
    if(next>='1900-01'&&next<='2199-12')selectMonth(next);
  }
  return <section className="mt-calendar" aria-label="Memory calendar">
    <div className="mt-calendar-nav">
      <CalendarTwig month={number}/>
      <button aria-label="Previous month" onClick={()=>shift(-1)} disabled={month==='1900-01'}><TreeIcon name="previous"/></button>
      <select aria-label="Month" value={number} onChange={e=>selectMonth(year+'-'+e.target.value.padStart(2,'0'))}>
        {Array.from({length:12},(_,i)=><option value={i+1} key={i}>{new Date(2020,i,10,12).toLocaleDateString('en-US',{month:'long'})}</option>)}
      </select>
      <select aria-label="Year" value={year} onChange={e=>selectMonth(e.target.value+month.slice(4))}>
        {Array.from({length:300},(_,i)=><option key={i}>{1900+i}</option>)}
      </select>
      <button aria-label="Next month" onClick={()=>shift(1)} disabled={month==='2199-12'}><TreeIcon name="next"/></button>
      <CalendarTwig month={number}/>
    </div>
    <div className="mt-days" onTouchStart={e=>{
      const point=e.touches[0];
      touch.current=e.touches.length===1?{x:point.clientX,y:point.clientY}:null;
    }} onTouchCancel={()=>{touch.current=null;}} onTouchEnd={e=>{
      const from=touch.current;
      touch.current=null;
      if(!from)return;
      const point=e.changedTouches[0],dx=point.clientX-from.x;
      if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(point.clientY-from.y)*1.6)shift(dx<0?1:-1);
    }}>
      {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(name=><span key={name}>{name}</span>)}
      {Array.from({length:start},(_,i)=><div key={'pad'+i}/>)}
      {Array.from({length:count},(_,i)=>{
        const date=month+'-'+String(i+1).padStart(2,'0'),memories=entries.get(date)??[];
        return <button key={date} type="button" aria-pressed={date===day} aria-current={date===today?'date':undefined}
          aria-label={displayDay(date)+(memories.length?', '+memories.length+' '+(memories.length===1?'memory':'memories'):'')}
          onClick={e=>visitDate(date,e.currentTarget)}><span>{i+1}</span><span className="mt-day-marks" aria-hidden="true">
          {!!memories.length&&<CalendarMark flower={memories.some(m=>m.milestone)}/>}
          {memories.length>1&&<small>{memories.length}</small>}
        </span></button>;
      })}
    </div>
    <div className="mt-calendar-key">
      <span><CalendarMark/>Memory</span><span><CalendarMark flower/>Milestone</span>
      <button className="mt-link" onClick={()=>selectDay(today)}>Today</button>
    </div>
  </section>;
}

const batch=8;
export function MemoryIndex({items,chapters,selected,view,choose,selectPage,jump}:{
  items:Memory[];chapters:Chapter[];selected:string;view:'tree'|'timeline';
  choose:ReadResult;selectPage:(m:Memory)=>void;jump:(m:Memory)=>void;
}){
  const list=useRef<HTMLDivElement>(null);
  // Start a fresh page each January without narrowing the reader's filtered sequence.
  const {starts,years}=useMemo(()=>{
    const starts:number[]=[],years=new Map<string,number>();
    items.forEach((memory,i)=>{
      const year=memory.date.slice(0,4);
      const newYear=view==='timeline'&&!years.has(year);
      if(newYear)years.set(year,starts.length);
      if(!i||newYear||i-starts[starts.length-1]===batch)starts.push(i);
    });
    return {starts,years};
  },[items,view]);
  function goTo(next:number){
    selectPage(items[starts[next]]);
    list.current?.scrollIntoView({block:'start'});
    list.current?.focus({preventScroll:true});
  }
  // A leaf, a search result and the previous/next controls all point to the same page.
  const last=starts.length-1;
  const position=Math.max(0,items.findIndex(item=>item.id===selected));
  const index=starts.findIndex((_,i)=>(starts[i+1]??items.length)>position);
  const visible=items.slice(starts[index],starts[index+1]),groups=new Map<string,Memory[]>();
  for(const m of visible){const month=m.date.slice(0,7);const group=groups.get(month)??[];group.push(m);groups.set(month,group);}
  return <div className="mt-results" tabIndex={-1} ref={list}>
    {!visible.length&&<p>No memories found. Try another word or clear the filters.</p>}
    {!!years.size&&<div className="mt-timeline-year">
      {years.size===1?<h3>{visible[0].date.slice(0,4)}</h3>:
        <select aria-label="Jump to year" value={years.get(visible[0].date.slice(0,4))} onChange={e=>goTo(Number(e.target.value))}>
          {Array.from(years,([year,page])=><option key={year} value={page}>{year}</option>)}
        </select>}
    </div>}
    {view==='tree'?<MemoryRows memories={visible} selected={selected} choose={choose}/>:
    Array.from(groups,([month,memories])=><details className="mt-period" key={month+index} open>
      <summary>{new Date(month+'-01T12:00:00').toLocaleDateString('en-US',{month:'long'})}</summary>
      {memories.map(m=><article key={m.id} className="mt-timeline-memory">
        {m.milestone&&<span className="mt-pressed-leaf"><TreeIcon name="leaf" size={24}/></span>}
        <button className="mt-timeline-entry" onClick={event=>choose(m,event.currentTarget)}
          aria-label={[m.title,displayDay(m.date),m.milestone&&'Milestone',m.favorite&&'Favorite'].filter(Boolean).join(', ')}
          aria-current={selected===m.id?'true':undefined}>
          <span className="mt-timeline-copy">
            <time dateTime={m.date}>{displayDay(m.date)}</time>
            {m.chapterId&&<small> · {chapters.find(c=>c.id===m.chapterId)?.name}</small>}
            <span className="mt-timeline-title">{m.title} {m.favorite&&<TreeIcon name="heart" size={15}/>}</span>
            {m.story&&<span className="mt-story">{m.story}</span>}
          </span>
          {m.photos[0]?.data&&
            /* eslint-disable-next-line @next/next/no-img-element */
            <img className="mt-timeline-print" src={m.photos[0].data} alt="" loading="lazy" decoding="async"/>}
        </button>
        <button className="mt-link" onClick={()=>jump(m)}>Find this leaf ↗</button>
      </article>)}
    </details>)}
    {last>0&&<div className="mt-pager"><button disabled={index===0} onClick={()=>goTo(index-1)}><TreeIcon name="previous" size={14}/>Previous</button>
      <select aria-label="Results page" value={index} onChange={event=>goTo(Number(event.target.value))}>
        {Array.from({length:last+1},(_,i)=><option key={i} value={i}>{i+1} of {last+1}</option>)}
      </select>
      <button disabled={index===last} onClick={()=>goTo(index+1)}>Next<TreeIcon name="next" size={14}/></button></div>}
  </div>;
}
export type PhotoSource={has:(memory:string)=>boolean;load:(memory:string)=>Promise<Photo[]>;prepareTree:(tree:Tree)=>Promise<Tree>};

// Each surface keeps its own request, so a late photo never replaces a newer page.
export function useMemoryPhotos(entry?:Memory,source?:PhotoSource){
  const [result,setResult]=useState<{source:PhotoSource;id:string;photos?:Photo[];error?:string}>();
  const [attempt,retry]=useState(0);
  const id=entry&&!entry.photos.length&&source?.has(entry.id)?entry.id:undefined;
  const current=result&&result.source===source&&result.id===id?result:undefined;
  useEffect(()=>{
    if(!source||!id)return;
    let active=true;
    source.load(id).then(photos=>{
      if(active)setResult({source,id,photos});
    },failure=>{
      if(active)setResult({source,id,error:failure instanceof Error?failure.message:'The photographs could not be opened.'});
    });
    return()=>{active=false;};
  },[id,source,attempt]);
  const memory=entry&&current?.photos?{...entry,photos:current.photos}:entry;
  const photographs=<>
    {memory&&!!memory.photos.length&&<Photos key={memory.id} memory={memory}/>}
    {id&&!current&&<p role="status">Opening photographs…</p>}
    {current?.error&&<p role="alert">{current.error}{' '}
      <button onClick={()=>{setResult(undefined);retry(count=>count+1);}}>Retry photographs</button></p>}
  </>;
  return {memory,photographs,waiting:!!id&&!current?.photos};
}

// Vertical reading and pinch zoom belong to the browser. A nested photo
// dialog handles its own gestures without moving the journal behind it.
export function usePageSwipe(ref:RefObject<HTMLElement|null>,enabled:boolean,turn:(delta:number)=>void){
  const onTurn=useEffectEvent(turn);
  useEffect(()=>{
    const surface=ref.current;
    if(!surface||!enabled)return;
    let start:Touch|undefined;
    const begin=(event:TouchEvent)=>{
      start=event.touches.length===1&&(event.target as Element).closest('dialog')===surface.closest('dialog')
        ?event.touches[0]:undefined;
    };
    const cancel=()=>{start=undefined;};
    const move=(event:TouchEvent)=>{
      if(!start)return;
      const point=event.changedTouches[0];
      const dx=point.clientX-start.clientX,dy=point.clientY-start.clientY;
      if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){cancel();return;}
      // A native fling can consume the next tap even after a horizontal turn.
      if(Math.abs(dx)>Math.max(8,Math.abs(dy)*1.6)&&event.cancelable)event.preventDefault();
      if(event.type==='touchend'){
        cancel();
        if(Math.abs(dx)>Math.max(48,Math.abs(dy)*1.6))onTurn(dx<0?1:-1);
      }
    };
    surface.addEventListener('touchstart',begin,{passive:true});
    surface.addEventListener('touchmove',move,{passive:false});
    surface.addEventListener('touchend',move);
    surface.addEventListener('touchcancel',cancel);
    return ()=>{
      surface.removeEventListener('touchstart',begin);
      surface.removeEventListener('touchmove',move);
      surface.removeEventListener('touchend',move);
      surface.removeEventListener('touchcancel',cancel);
    };
  },[ref,enabled]);
}

export function Photos({memory}:{memory:Memory}){
  const [index,setIndex]=useState<number|null>(null);
  const dialog=useRef<HTMLDialogElement>(null);
  const opener=useRef<HTMLButtonElement>(null);
  const photo=index===null?null:memory.photos[index];
  const opened=!!photo;
  usePageSwipe(dialog,opened,delta=>setIndex(i=>i===null?i:Math.max(0,Math.min(memory.photos.length-1,i+delta))));
  useLayoutEffect(()=>{
    const node=dialog.current;
    if(!node||!opened)return;
    node.showModal();
    return ()=>{
      node.close();
      opener.current?.focus({preventScroll:true});
    };
  },[opened]);
  return <div className="mt-photos">{memory.photos.map((photo,i)=><figure key={photo.id}>
    <button type="button" aria-label={'Enlarge photograph '+(i+1)} onClick={event=>{opener.current=event.currentTarget;setIndex(i);}}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={photo.data} alt={photo.name} loading="lazy" decoding="async"/>
    </button>
  </figure>)}
    {photo&&index!==null&&<dialog ref={dialog} className="mt-photo" aria-label="Photograph"
      onCancel={event=>{event.preventDefault();event.stopPropagation();setIndex(null);}}
      onClick={event=>{if(event.target===event.currentTarget)setIndex(null);}}
      onKeyDown={event=>{
        if(event.key==='ArrowLeft')setIndex(Math.max(0,index-1));
        if(event.key==='ArrowRight')setIndex(Math.min(memory.photos.length-1,index+1));
      }}>
      <button type="button" aria-label="Close photograph" onClick={()=>setIndex(null)}><TreeIcon name="close"/></button>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo.data} alt={photo.name}/>
      {memory.photos.length>1&&<div>
        <button disabled={!index} aria-label="Previous photograph" onClick={()=>setIndex(index-1)}><TreeIcon name="previous"/></button>
        <span aria-live="polite">{index+1} of {memory.photos.length}</span>
        <button disabled={index===memory.photos.length-1} aria-label="Next photograph" onClick={()=>setIndex(index+1)}><TreeIcon name="next"/></button>
      </div>}
    </dialog>}
  </div>;
}
export function RelationshipNotes({tree,today,ordered}:{tree:Tree;today:string;ordered:Memory[]}){
  const dates=ordered.filter(m=>m.annual).map(m=>({m,date:m.date>=today?m.date:nextAnniversary(m.date,today)})).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,4);
  return <details className="mt-notes"><summary>Your story in dates</summary><dl>
    {tree.settings.start&&<><dt>Our story began</dt><dd>{displayDay(tree.settings.start)}</dd>
      <dt>Days since it began</dt><dd>{Math.max(0,dayNumber(today)-dayNumber(tree.settings.start)).toLocaleString()}</dd></>}
    <dt>Memories</dt><dd>{ordered.length}</dd><dt>Chapters</dt><dd>{tree.chapters.length}</dd>
    <dt>Milestones</dt><dd>{ordered.filter(m=>m.milestone).length}</dd>
    {!!ordered.length&&<><dt>First memory</dt><dd>{displayDay(ordered[0].date)}</dd><dt>Latest memory</dt><dd>{displayDay(ordered[ordered.length-1].date)}</dd></>}
    {dates.map(({m,date})=><div key={m.id}><dt>{m.title}</dt><dd>{displayDay(date)}</dd></div>)}
  </dl></details>;
}
