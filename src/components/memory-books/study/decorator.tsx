import { useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { linen, original, trims, type Decoration, type Finishes } from './study-model';
import { Garland } from './ornaments';
import { PhotoPicker } from './storage';
import s from './study.module.css';

export const decorNames=['Cushion','Blanket','Plant pot'] as const;
export const decorKeys=['cushion','blanket','pot'] as const;
const decorArt=['pillow','throw','plant'];
export const decorStep=[65,65,70]; // Existing rooms store a palette index per object.

export function ColourChoices({decor,hue,select}:{decor:number;hue:number;select:(angle:number)=>void}) {
  return <div className={s.swatches} role="group" aria-label="Colour previews">
    {[0,1,2,3,4].map(i=>{
      const angle=i*decorStep[decor];
      return <button key={i} aria-pressed={hue===angle} aria-label={i?'Colour '+(i+1):'Original colour'}
        onClick={()=>select(angle)}>
        <span className={decor===2?s.potSample:undefined} style={{
          backgroundImage:'url(/study/'+decorArt[decor]+'.webp)',
          ...(decor===2?{'--glaze':angle+'deg'}:{filter:'hue-rotate('+angle+'deg)'}),
        } as CSSProperties}/>
      </button>;
    })}
  </div>;
}

const looks:{name:string;finish:Finishes;thread:string}[]=[
  {name:'Original',finish:original,thread:'#882e2a'},
  {name:'Orchard',finish:{fabric:'Sage',trim:'Olive',blanket:1.25,cushion:0,pot:0},thread:'#61602e'},
  {name:'Rose tea',finish:{fabric:'Rose',trim:'Fireflies',blanket:5.3,cushion:5,pot:0},thread:'#8e374a'},
  {name:'Moonrise',finish:{fabric:'Lake',trim:'Celestial',blanket:3.22,cushion:2.6,pot:2},thread:'#314969'},
  {name:'Marigold',finish:{fabric:'Honey',trim:'Bare',blanket:.57,cushion:.36,pot:4.8},thread:'#9f4a25'},
];
const tabs=['Looks','Curtains','Garland','Accents','Photos'] as const;
type Tab=typeof tabs[number];
type Draft=Partial<Decoration>;
type Props={
  room:Decoration;
  draft:Draft;
  preview:(draft:Draft)=>void;
  save:()=>void;
  cancel:()=>void;
  viewport:RefObject<HTMLDivElement|null>;
  paused:boolean;
  photos:boolean;
};

function Textile({fabric,thread}:{fabric:Finishes['fabric'];thread?:string}) {
  return <span className={s.textile} style={{'--dye':linen[fabric]} as CSSProperties}>
    {thread && <i style={{backgroundColor:thread}}/>}
  </span>;
}

export function Decorator({room,draft,preview,save,cancel,viewport,paused,photos}:Props) {
  const [tab,setTab]=useState<Tab>(photos?'Photos':'Looks');
  const [accent,setAccent]=useState(0);
  const [past,setPast]=useState<Draft[]>([]);
  const [future,setFuture]=useState<Draft[]>([]);
  const [busy,setBusy]=useState(false);
  const tray=useRef<HTMLDivElement>(null);
  const centre=tab==='Accents'?[863,1126,1539][accent]:tab==='Photos'?1018:tab==='Garland'?647:1048;
  useLayoutEffect(()=>{
    tray.current?.focus({preventScroll:true});
  },[]);
  useLayoutEffect(()=>{
    const el=viewport.current;
    if(!el)return;
    const motion=paused || matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth';
    // Centre the item in the narrow-screen panorama. Manual panning stays available.
    function frame(behavior:ScrollBehavior){
      if(el)el.scrollTo({left:el.scrollWidth*centre/1672-el.clientWidth/2,behavior});
    }
    frame(motion);
    const resize=()=>frame('instant');
    window.addEventListener('resize',resize);
    return ()=>window.removeEventListener('resize',resize);
  },[centre,paused,viewport]);

  function change(patch:Draft) {
    if(!tray.current)return;
    setPast([...past.slice(-29),draft]);
    setFuture([]);
    preview({...draft,...patch});
  }
  function undo(){
    setFuture([...future,draft]);
    preview(past[past.length-1]);
    setPast(past.slice(0,-1));
  }
  function redo(){
    setPast([...past,draft]);
    preview(future[future.length-1]);
    setFuture(future.slice(0,-1));
  }
  return <div className={s.decorator} id="study-actions" ref={tray} role="region" tabIndex={-1} aria-label="Decorate the study">
    <div className={s.decorTitle}>
      <h1>Decorate <em>the study</em></h1>
      <span>Preview changes in your room</span>
    </div>
    <fieldset className={s.samples} disabled={busy}>
      <div className={s.categories} role="group" aria-label="Choose a decoration">
        {tabs.map(name=><button key={name} aria-pressed={name===tab} onClick={()=>setTab(name)}>{name}</button>)}
      </div>
      <div className={s.choices} role="group" aria-label={tab}>
        {tab==='Looks' && looks.map(({name,finish,thread})=>{
          const chosen=Object.entries(finish).every(([key,value])=>room[key as keyof Finishes]===value);
          return <button className={s.sample} key={name} aria-pressed={chosen} onClick={()=>{if(!chosen)change(finish);}}>
            <Textile fabric={finish.fabric} thread={thread}/>{name}
          </button>;
        })}
        {tab==='Curtains' && (Object.keys(linen) as Finishes['fabric'][]).map(fabric=>
          <button className={s.sample} key={fabric} aria-pressed={room.fabric===fabric}
            onClick={()=>{if(room.fabric!==fabric)change({fabric});}}>
            <Textile fabric={fabric}/>{fabric}
          </button>)}
        {tab==='Garland' && trims.map(trim=>
          <button className={s.sample} key={trim} aria-pressed={room.trim===trim}
            onClick={()=>{if(room.trim!==trim)change({trim});}}>
            {trim==='Bare'?<span className={s.bare} aria-hidden="true">—</span>:<Garland trim={trim} sample/>}{trim}
          </button>)}
        {tab==='Accents' && <>
          <select aria-label="Room accent" value={accent} onChange={e=>setAccent(+e.target.value)}>
            {decorNames.map((name,i)=><option key={name} value={i}>{name}</option>)}
          </select>
          <ColourChoices decor={accent} hue={room[decorKeys[accent]]*decorStep[accent]}
            select={angle=>{
              const value=angle/decorStep[accent];
              if(value!==room[decorKeys[accent]])change({[decorKeys[accent]]:value});
            }}/>
        </>}
        {tab==='Photos' && <div className={s.snapshots}>
          {room.prints.map((src,i)=>
            <button key={i} aria-label={'Remove photo '+(i+1)} title="Remove photo"
              onClick={()=>change({prints:room.prints.filter((_,index)=>i!==index)})}
              style={{backgroundImage:'url('+src+')'}}>×</button>)}
          {room.prints.length<3 && <PhotoPicker label={busy?'Adding…':'Add photo'} onBusy={setBusy}
            save={src=>change({prints:[...room.prints,src]})}/>}
          <small>Hang up to 3 photos above the seat. Saved in this browser.</small>
        </div>}
      </div>
    </fieldset>
    <div className={s.finish}>
      <div>
        <button aria-label="Undo" title="Undo" disabled={busy||!past.length} onClick={undo}>
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m8 4-5 5 5 5M3 9h12a5 5 0 0 1 0 10h-5"/></svg>
        </button>
        <button aria-label="Redo" title="Redo" disabled={busy||!future.length} onClick={redo}>
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m16 4 5 5-5 5m5-5H9a5 5 0 0 0 0 10h5"/></svg>
        </button>
      </div>
      <button onClick={cancel}>Cancel</button>
      <button className={s.filled} disabled={busy||!past.length} onClick={save}>Save room</button>
    </div>
  </div>;
}
