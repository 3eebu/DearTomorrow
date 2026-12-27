'use client';

import {useEffect, useEffectEvent, useId, useRef, useState} from 'react';
import {journeyCities} from '@/lib/journey-cities';
import {findPlaces, foldPlace, placeBucket, type Place, type PlaceRow} from '@/lib/journey-places';

const cache = new Map<string, Promise<PlaceRow[]>>();
async function readBucket(id:string):Promise<PlaceRow[]> {
  const response = await fetch('/journeys/places/'+id+'.gz');
  if(!response.ok || !response.body)throw Error('Places unavailable');
  const data=await response.blob();
  // Some hosts serve the file with Content-Encoding and the browser
  // has already decompressed it. Inspect the bytes before decoding.
  const header=new Uint8Array(await data.slice(0,2).arrayBuffer());
  const compressed=header[0]===31 && header[1]===139;
  const stream=compressed?data.stream().pipeThrough(new DecompressionStream('gzip')):data.stream();
  return new Response(stream).json();
}
function loadPlaces(id:string){
  const existing=cache.get(id);
  if(existing)return existing;
  // Bound the decoded city lists retained on phones. Never cache a failure.
  if(cache.size>=4)cache.delete(cache.keys().next().value!);
  const request=readBucket(id).catch(error=>{
    if(cache.get(id)===request)cache.delete(id);
    throw error;
  });
  cache.set(id,request);
  return request;
}

type SearchProps={
  label:string;
  value:string;
  edit:(text:string)=>void;
  select:(place:Place)=>void;
  form?:boolean;
};
type Suggestions={query:string;places:Place[];limited?:boolean};

export function PlaceSearch({label,value,edit,select,form=false}:SearchProps){
  const [open,setOpen]=useState(false);
  const [active,setActive]=useState(0);
  const [suggestions,setSuggestions]=useState<Suggestions|null>(null);
  const id=useId();
  const input=useRef<HTMLInputElement>(null);
  const pendingEnter=useRef(false);
  const popup=useRef<HTMLDivElement>(null);
  const query=foldPlace(value);
  const short=Array.from(query).length===1 && /^[a-z0-9]$/.test(query);
  const current=suggestions?.query===query?suggestions:null;
  const quick=query?journeyCities.filter(city=>foldPlace(city.name).startsWith(query)):journeyCities;
  const results=!query||short?quick:current?.places;
  const index=results?.[active]?active:0;
  const acceptPending=useEffectEvent((place:Place)=>choose(place));

  useEffect(()=>{
    if(!open)return;
    const list=popup.current;
    const item=document.getElementById(id+'-'+index);
    if(!list||!item)return;
    if(index===0)list.scrollTop=0;
    else if(item.offsetTop<list.scrollTop)list.scrollTop=item.offsetTop;
    else if(item.offsetTop+item.offsetHeight>list.scrollTop+list.clientHeight)
      list.scrollTop=item.offsetTop+item.offsetHeight-list.clientHeight;
  },[id,index,open,query,results?.length]);

  useEffect(()=>{
    if(!open||!query||short)return;
    let cancelled=false;
    const timer=setTimeout(async()=>{
      try{
        const rows=await loadPlaces(placeBucket(query));
        if(cancelled)return;
        const places=findPlaces(rows,query);
        setSuggestions({query,places});
        if(pendingEnter.current && places.length){
          pendingEnter.current=false;
          acceptPending(places[0]);
        }
      }catch{
        if(!cancelled)setSuggestions({query,places:journeyCities.filter(city=>foldPlace(city.name).startsWith(query)),limited:true});
      }
    },100);
    return ()=>{cancelled=true;clearTimeout(timer);};
  },[query,open,short]);

  function choose(place:Place){
    select(place);
    setOpen(false);
    input.current?.blur();
  }
  return <div className="jg-search">
    {form&&<label htmlFor={id+'-input'}>{label}</label>}
    <div className="jg-entry">
      <input ref={input} id={id+'-input'} aria-label={label} placeholder="Find a place" value={value}
        required={form} maxLength={90} role="combobox" autoComplete="off" spellCheck={false}
        aria-autocomplete="list" aria-expanded={open} aria-controls={id}
        aria-activedescendant={open&&results?.[index]?id+'-'+index:undefined}
        onFocus={event=>{setOpen(true);setActive(0);event.target.select();}}
        onClick={()=>setOpen(true)} onBlur={()=>{pendingEnter.current=false;setOpen(false);}}
        onChange={event=>{pendingEnter.current=false;edit(event.target.value);setOpen(true);setActive(0);}}
        onKeyDown={event=>{
          if(event.nativeEvent.isComposing)return;
          if(event.key==='Escape'){pendingEnter.current=false;setOpen(false);return;}
          if(event.key==='Enter'&&open){
            event.preventDefault();
            if(results?.[index])choose(results[index]);
            else if(results)setOpen(false);
            else pendingEnter.current=true;
          }
          if((event.key==='ArrowDown'||event.key==='ArrowUp')&&results?.length){
            event.preventDefault();setOpen(true);
            const next=open?(index+(event.key==='ArrowDown'?1:-1)+results.length)%results.length:0;
            setActive(next);
          }
        }}/>
      {value?<button type="button" aria-label={form?'Clear '+label:'Clear place and reset globe'}
        onClick={()=>{edit('');setActive(0);setOpen(form);if(form)input.current?.focus();}}>×</button>:
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/></svg>}
    </div>
    <div hidden={!open} className="jg-results" ref={popup}>
      <div id={id} role="listbox" aria-label="Places" aria-busy={!results}>
        {results?.map((city,i)=>{
          const [title,...area]=city.name.split(', ');
          const ambiguous=results.some(other=>other!==city&&other.name===city.name);
          return <div role="option" key={city.lat+','+city.lon} id={id+'-'+i} aria-selected={i===index}
            aria-label={city.name+(ambiguous?' '+city.lat+', '+city.lon:'')}
            onPointerDown={event=>event.preventDefault()} onClick={()=>choose(city)}>
            <strong>{title}</strong>
            <span>{area.join(', ')}{ambiguous&&' · '+city.lat+', '+city.lon}</span>
          </div>;
        })}
      </div>
      <div role="status">
        {!results?'Loading places…':current?.limited?'Only quick picks are available. Try again when connected.':
          short?'Type another letter to search worldwide.':
          !results.length?(form?'You can use this name. Check the time zone below.':'No match. Try another spelling or a nearby town.'):null}
      </div>
    </div>
  </div>;
}
