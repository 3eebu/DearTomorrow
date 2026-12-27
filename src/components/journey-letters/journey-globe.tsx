'use client';

import {memo,useEffect,useRef,useState} from 'react';
import {PlaceSearch} from './place-search';
import {mountGlobe} from './globe-motion';
import type {Destination} from './globe-illustrations';
import './globe.css';

export const JourneyGlobe=memo(function JourneyGlobe({create,disabled,paused,setPaused}:{
  paused:boolean;setPaused:(value:boolean)=>void;
  create:(city:Destination|null)=>void;disabled:boolean;
}){
  const earth=useRef<HTMLCanvasElement>(null), layer=useRef<HTMLCanvasElement>(null);
  const control=useRef<ReturnType<typeof mountGlobe>|null>(null);
  const initiallyPaused=useRef(paused);
  const [live,setLive]=useState(false);
  const [query,setQuery]=useState('');
  const [city,setCity]=useState<Destination|null>(null);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const globe=mountGlobe(earth.current!,layer.current!,()=>setFailed(true),()=>{
      setQuery('');
      setCity(null);
    });
    control.current=globe;
    function sync(){setPaused(media.matches);globe.pause(media.matches);}
    if(initiallyPaused.current)globe.pause(true);else sync();
    media.addEventListener('change',sync);
    return ()=>{control.current=null;globe.dispose();media.removeEventListener('change',sync);};
  },[setPaused]);
  function select(place:Destination|null){
    setQuery(place?.name??'');
    setCity(place);
    if(place)control.current?.focus(place);else control.current?.reset();
  }
  return <section id="jg-globe" tabIndex={-1} className="jg" aria-label="Explore the world" data-paused={paused}>
    <div className="jg-stars" aria-hidden="true">{Array.from({length:79},(_,i)=>
      <i key={i} style={{left:((i*137.53)%99)+'%',top:((i*i*13.53+9)%98)+'%',animationDelay:-i*.63+'s'}}/>)}</div>
    <div className="jg-heading">
      <h1 data-jl-focus tabIndex={-1}>Journeys</h1>
      <PlaceSearch label="Find a place" value={query} select={select}
        edit={value=>{
          if(city||!value)control.current?.reset();
          setCity(null);
          setQuery(value);
        }}/>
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
      <a href="#jg-suitcase" className="jg-case">My journeys</a>
      <button className="jg-send" disabled={disabled} onClick={()=>create(city)}>
        <svg aria-hidden="true" viewBox="0 0 26 20" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="1" y="2" width="24" height="16" rx="1.5"/><path d="M2 3L13 11 24 3M2 17L10 9M16 9L24 17"/></svg>
        Send a letter
      </button>
    </div>
  </section>;
});
