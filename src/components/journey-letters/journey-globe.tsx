'use client';

import {memo,useEffect,useId,useMemo,useRef,useState} from 'react';
import {journeyCities} from '@/lib/journey-cities';
import {mountGlobe} from './globe-motion';
import type {Destination} from './globe-illustrations';
import './globe.css';

type CityData={countries:Record<string,string>;cities:[string,string,number,number,string][]};
const normalize=(s:string)=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
const searchable=(city:Destination)=>({...city,key:normalize(city.name)});
const offline=journeyCities.map(searchable);
let index:Promise<ReturnType<typeof searchable>[]>|undefined;
function places(){
  return index??=fetch('/journeys/cities.json').then(async response=>{
    if(!response.ok)throw new Error('City list unavailable');
    const {countries,cities}:CityData=await response.json();
    return cities.map(([place,code,lat,lon,zone])=>searchable({name:place+', '+countries[code],lat,lon,zone}));
  }).catch(()=>{index=undefined;return offline;});
}

function Search({select,selected}:{select:(place:Destination|null)=>void;selected:Destination|null}){
  const [cities,setCities]=useState<ReturnType<typeof searchable>[]>([]);
  const [text,setText]=useState('');
  const [open,setOpen]=useState(false);
  const [active,setActive]=useState(0);
  const list=useId();
  const search=useRef<HTMLInputElement>(null);
  const results=useMemo(()=>{
    const q=normalize(text);
    if(!q)return offline.slice(0,5);
    const prefix=[],partial=[];
    for(const city of cities.length?cities:offline){
      if(city.key.startsWith(q))prefix.push(city);
      else if(partial.length<6&&city.key.includes(q))partial.push(city);
      if(prefix.length===6)break;
    }
    return [...prefix,...partial].slice(0,6);
  },[text,cities]);
  function choose(place:Destination){
    setText(place.name);select(place);setOpen(false);search.current?.blur();
  }
  function clear(){
    setText('');setActive(0);select(null);setOpen(false);
  }
  return <div className="jg-search">
    <input ref={search} aria-label="Find a place" placeholder="Find a place" value={text}
      role="combobox" autoComplete="off" aria-autocomplete="list" aria-expanded={open} aria-controls={list}
      aria-activedescendant={open&&results[active]?list+active:undefined}
      onFocus={async()=>{setOpen(true);setActive(0);setCities(await places());}}
      onClick={()=>setOpen(true)} onBlur={()=>setOpen(false)}
      onChange={e=>{setText(e.target.value);setOpen(true);setActive(0);if(selected)select(null);}}
      onKeyDown={e=>{
        if(e.key==='Escape'){setOpen(false);search.current?.blur();}
        if(e.key==='Enter'&&results[active]){e.preventDefault();choose(results[active]);}
        if((e.key==='ArrowDown'||e.key==='ArrowUp')&&results.length){
          e.preventDefault();setOpen(true);
          const next=(active+(e.key==='ArrowDown'?1:-1)+results.length)%results.length;
          setActive(next);document.getElementById(list+next)?.scrollIntoView({block:'nearest'});
        }
      }}/>
    {text?<button aria-label="Clear place and reset globe" onClick={clear}>×</button>:
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/></svg>}
    <div hidden={!open} className="jg-results">
      <div id={list} role="listbox" aria-label="Places">
        {results.map((city,i)=><div role="option" key={i} id={list+i} aria-selected={i===active}
          onPointerDown={e=>e.preventDefault()} onClick={()=>choose(city)}>{city.name}</div>)}
      </div>
      {!results.length&&<p role="status">{cities.length?'No match. Try a nearby city.':'Loading places…'}</p>}
      {cities===offline&&<p>Showing saved locations only.</p>}
    </div>
  </div>;
}

export const JourneyGlobe=memo(function JourneyGlobe({create,disabled}:{
  create:(city:Destination|null)=>void;disabled:boolean;
}){
  const earth=useRef<HTMLCanvasElement>(null), layer=useRef<HTMLCanvasElement>(null);
  const control=useRef<ReturnType<typeof mountGlobe>|null>(null);
  const [paused,setPaused]=useState(false);
  const [live,setLive]=useState(false);
  const [city,setCity]=useState<Destination|null>(null);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const globe=mountGlobe(earth.current!,layer.current!,()=>setFailed(true));
    control.current=globe;
    function sync(){setPaused(media.matches);globe.pause(media.matches);}
    sync();media.addEventListener('change',sync);
    return ()=>{control.current=null;globe.dispose();media.removeEventListener('change',sync);};
  },[]);
  function select(place:Destination|null){
    setCity(place);
    if(place)control.current?.focus(place);else control.current?.reset();
  }
  return <section className="jg" aria-label="Explore the world" data-paused={paused}>
    <div className="jg-stars" aria-hidden="true">{Array.from({length:79},(_,i)=>
      <i key={i} style={{left:((i*137.53)%99)+'%',top:((i*i*13.53+9)%98)+'%',animationDelay:-i*.63+'s'}}/>)}</div>
    <div className="jg-heading">
      <h1 data-jl-focus tabIndex={-1}>Journeys</h1>
      <Search select={select} selected={city}/>
    </div>
    <div className="jg-scene">
      <div className="jg-world" hidden={failed}>
        <canvas ref={earth} aria-hidden="true"/>
        <canvas ref={layer} tabIndex={0} role="group" aria-label="World globe. Drag or use arrow keys to rotate, plus and minus to zoom, Home to recenter."/>
        <i className="jg-balloon"/><i className="jg-cloud north"/><i className="jg-cloud south"/><i className="jg-cloud east"/>
      </div>
      {failed?<p role="status">The globe couldn’t load. You can still choose a city and start a letter.</p>:
        <div className="jg-controls">
          <button aria-label="Zoom out" onClick={()=>control.current?.zoom(.8)}>−</button>
          <span>Drag to explore</span>
          <button aria-label="Zoom in" onClick={()=>control.current?.zoom(1.25)}>+</button>
          <button className="jg-daylight" aria-pressed={live} aria-label="Live day and night"
            title={live?'Return to the sunlit atlas':'Show live day and night'}
            onClick={()=>{control.current?.daylight(!live);setLive(!live);}}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round">
              {live?<><circle cx="12" cy="12" r="4.4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></>:
                <path d="M20.6 15.1A9 9 0 0 1 8.9 3.4a9 9 0 1 0 11.7 11.7Z" fill="currentColor"/>}
            </svg>
          </button>
          <button className="jg-motion" aria-label={paused?'Resume motion':'Pause motion'} title={paused?'Resume motion':'Pause motion'}
            onClick={()=>{control.current?.pause(!paused);setPaused(!paused);}}>
            <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor"><path d={paused?'M3 1L15 8 3 15Z':'M3 2H6V14H3ZM10 2H13V14H10Z'}/></svg>
          </button>
        </div>}
    </div>
    <div className="jg-actions">
      <a href="#jl-library-title" className="jg-case">My journeys</a>
      <button className="jg-send" disabled={disabled} onClick={()=>create(city)}>
        <svg aria-hidden="true" viewBox="0 0 26 20" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="1" y="2" width="24" height="16" rx="1.5"/><path d="M2 3L13 11 24 3M2 17L10 9M16 9L24 17"/></svg>
        Send a letter
      </button>
    </div>
  </section>;
});
