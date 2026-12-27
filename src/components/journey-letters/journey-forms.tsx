'use client';

import { useId, useMemo, useState, type FormEvent } from 'react';
import { journeyCities } from '@/lib/journey-cities';
import { checkpointTimes, checkpointZone, formatJourneyTime, resolveFlight, resolveJourneyPlan, validateJourney,
  type Journey, type JourneyPlace, type JourneyPlan } from '@/lib/journey-letters';
import { localZone, resolveRelease, validZone, wallOptions, type Timing } from '@/lib/letter-time';
import { PlaceSearch } from './place-search';
import { journeyDistance } from '@/lib/journey-route';
import { AirmailHeading, BoardingReview, Postcard } from './journey-ticket';
import type {Destination} from './globe-illustrations';

const reason = (error: unknown) => error instanceof Error ? error.message : 'This journey could not be saved.';
type StopFields = { city: string; lat: string; lon: string; timing: Timing };
function startingStop(place?: JourneyPlace, timing?: Timing): StopFields {
  return { city:place?.name ?? '', lat:place?.point?.lat.toString() ?? '', lon:place?.point?.lon.toString() ?? '',
    timing:timing ?? { wall:'',zone:localZone(),occurrence:'earlier' } };
}
function place(fields: StopFields): JourneyPlace {
  if (!!fields.lat !== !!fields.lon) throw new Error('Enter both coordinates or leave both blank.');
  return { name:fields.city, point:fields.lat && fields.lon ? {lat:Number(fields.lat),lon:Number(fields.lon)} : null };
}

function TimingFields({ prefix, value, change }: {prefix: string; value: Timing; change: (value: Timing)=>void}) {
  const list = useId();
  const repeated = useMemo(() => wallOptions(value.wall,value.zone).length > 1,[value.wall,value.zone]);
  const zones = useMemo(() => Array.from(new Set(['UTC',...journeyCities.map(city=>city.zone),
    ...(typeof Intl.supportedValuesOf==='function'?Intl.supportedValuesOf('timeZone'):[])] )).filter(validZone).sort(),[]);
  return <div className="jl-fields">
    <label>{prefix} time<input type="datetime-local" required min="1900-01-01T00:00" max="2199-12-31T23:59" value={value.wall}
      onChange={e=>change({...value,wall:e.target.value,occurrence:'earlier'})}/></label>
    <label>{prefix} time zone<input type="text" required list={list} maxLength={96} value={value.zone}
      onChange={e=>change({...value,zone:e.target.value,occurrence:'earlier'})}/></label>
    <datalist id={list}>{zones.map(zone=><option value={zone} key={zone}/>)}</datalist>
    {repeated&&<label>Occurrence of the repeated hour<select value={value.occurrence}
      onChange={e=>change({...value,occurrence:e.target.value as Timing['occurrence']})}>
      <option value="earlier">First occurrence</option><option value="later">Second occurrence</option>
    </select></label>}
  </div>;
}

function CityFields({ prefix, value, change }: {prefix:string; value:StopFields; change:(value:StopFields)=>void}) {
  return <fieldset className="jl-city-fields">
    <legend>{prefix}</legend>
    <PlaceSearch form label={prefix+' city name'} value={value.city}
      select={city=>change({city:city.name,lat:String(city.lat),lon:String(city.lon),
        timing:{...value.timing,zone:city.zone,occurrence:'earlier'}})}
      edit={city=>change({...value,city,lat:'',lon:'',timing:{
        ...value.timing,zone:value.lat||value.lon?localZone():value.timing.zone,occurrence:'earlier'
      }})}/>
    {value.city.trim()&&!value.lat&&!value.lon&&<small>Using a custom place. Check its time zone below.</small>}
    <TimingFields prefix={prefix} value={value.timing} change={timing=>change({...value,timing})}/>
    <details>
      <summary>{value.lat&&value.lon?'Map coordinates':'Map coordinates (optional)'}</summary>
      <p>Choose a suggestion to fill these in, or enter a place by hand and check its time zone.</p>
      <div className="jl-pair">
        <label>Latitude<input type="number" min="-90" max="90" step="any" value={value.lat} onChange={e=>change({...value,lat:e.target.value})}/></label>
        <label>Longitude<input type="number" min="-180" max="180" step="any" value={value.lon} onChange={e=>change({...value,lon:e.target.value})}/></label>
      </div>
    </details>
  </fieldset>;
}

function pointForPreview(stop:StopFields) {
  if (!stop.lat || !stop.lon || Math.abs(Number(stop.lat))>90 || Math.abs(Number(stop.lon))>180) return null;
  return {lat:Number(stop.lat),lon:Number(stop.lon)};
}

export function JourneySetup({original,busy,cancel,save,destination,paused}:{
  paused:boolean;
  destination?:Destination|null;
  original?:Journey;busy:boolean;cancel:()=>void;save:(plan:JourneyPlan)=>void;
}) {
  const [name,setName]=useState(original?.name??'');
  const [dedication,setDedication]=useState(original?.dedication??'');
  const [from,setFrom]=useState(()=>startingStop(original?.from,original?.departure));
  const [to,setTo]=useState(()=>destination?{
    city:destination.name, lat:String(destination.lat), lon:String(destination.lon),
    timing:{...startingStop().timing,zone:destination.zone}
  }:startingStop(original?.to,original?.arrival));
  const [review,setReview]=useState<JourneyPlan|null>(null);
  const [error,setError]=useState('');
  const flight = useMemo(()=>{
    if (!from.timing.wall || !to.timing.wall) return;
    try { return resolveFlight({departure:from.timing,arrival:to.timing},original); }
    catch { return; } // Report invalid or incomplete dates on submit.
  },[from.timing,to.timing,original]);
  const distance = journeyDistance(pointForPreview(from),pointForPreview(to));
  function swapCities() {
    // Local departure and arrival slots stay in order. Zones travel with the places.
    setFrom({...to,timing:{...from.timing,zone:to.timing.zone,occurrence:'earlier'}});
    setTo({...from,timing:{...to.timing,zone:from.timing.zone,occurrence:'earlier'}});
    setError('');
  }
  function show(next:JourneyPlan|null) {
    setReview(next);
    requestAnimationFrame(()=>{
      const heading=document.getElementById(next?'jl-review':'jp-setup');
      heading?.focus({preventScroll:true});
      heading?.closest('.jp-stage')?.scrollIntoView({block:'start',behavior:'instant'});
    });
  }
  function submit(event:FormEvent) {
    event.preventDefault();
    try {
      setError('');
      const plan = resolveJourneyPlan({ name,dedication,from:place(from),to:place(to),departure:from.timing,arrival:to.timing },original);
      if (original) validateJourney({...original,...plan});
      show(plan);
    } catch (error) {
      setError(reason(error));
      requestAnimationFrame(()=>document.getElementById('jp-error')?.focus());
    }
  }
  return <section className="jp-stage" data-paused={paused}>
    <div className="jp-desk">
      <button className="jl-link jp-back" onClick={cancel} disabled={busy}>← {original?'Back to journey':'Back to journeys'}</button>
      {review?<BoardingReview plan={review} original={original} paused={paused}>
          <div className="jl-actions">
            <button type="button" className="jl-link" onClick={()=>show(null)} disabled={busy}>Edit details</button>
            <button type="button" className="jl-primary" onClick={()=>save(review)} disabled={busy}>{original?'Save journey details':'Save journey'}</button>
          </div>
      </BoardingReview>:
      <form className="jp-pass jp-setup" onSubmit={submit} onInput={()=>{if(error)setError('');}}>
        <div className="jp-main">
          <AirmailHeading/>
          <h1 id="jp-setup" data-jl-focus tabIndex={-1}>{original?'Edit your journey.':<>Where are they <em>headed?</em></>}</h1>
          <p className="jp-guide">Use each city’s local date and time.</p>
          <div className="jp-stops">
            <CityFields prefix="Departure" value={from} change={setFrom}/>
            <button type="button" className="jp-swap" aria-label="Swap cities" title="Swap cities and their time zones" onClick={swapCities}>
              <svg viewBox="0 0 24 24" width="21" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 7h17l-4-4M21 17H4l4 4"/>
              </svg>
            </button>
            <CityFields prefix="Arrival" value={to} change={setTo}/>
          </div>
          <div className="jl-fields jp-writing">
            <label>Journey name<input required maxLength={100} value={name} onChange={e=>setName(e.target.value)} placeholder="The long way home"/></label>
            <label>Dedication (optional)<textarea rows={1} maxLength={500} value={dedication} onChange={e=>setDedication(e.target.value)} placeholder="Something to carry with you."/></label>
          </div>
          {error&&<p className="jl-notice" id="jp-error" tabIndex={-1} role="alert">{error}</p>}
          <div className="jl-actions">
            <button className="jl-primary">Review journey <span aria-hidden="true">→</span></button>
          </div>
        </div>
        <Postcard from={from.city} to={to.city} flight={flight} distance={distance}/>
      </form>}
    </div>
  </section>;
}

function wallFor(instant: number, zone: string) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB',{
    timeZone:zone, calendar:'iso8601',numberingSystem:'latn',hourCycle:'h23',
    year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',
  }).formatToParts(instant).map(part=>[part.type,part.value]));
  return {wall:`${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`,zone,occurrence:'earlier'} as const;
}

export function JourneySchedule({journey,busy,cancel,save}: {
  journey:Journey;busy:boolean;cancel:()=>void;save:(journey:Journey)=>void;
}) {
  const [stops,setStops]=useState(()=>journey.checkpoints.map(stop=>({label:stop.label,timing:stop.custom as Timing|null})));
  const [error,setError]=useState('');
  const defaults = checkpointTimes({...journey,checkpoints:journey.checkpoints.map(stop=>({...stop,custom:null}))});
  const defaultZone = (index:number) => index < 3 ? journey.departure.zone : journey.arrival.zone;
  function change(index:number, next:Partial<typeof stops[number]>) {
    setStops(rows=>rows.map((row,i)=>i===index?{...row,...next}:row));
  }
  function submit(event:FormEvent) {
    event.preventDefault();
    try {
      const next = {...journey,checkpoints:journey.checkpoints.map((stop,index)=>{
        const {label,timing} = stops[index];
        let custom = null;
        if (timing) {
          try {
            custom = stop.custom && stop.custom.wall===timing.wall && stop.custom.zone===timing.zone &&
              stop.custom.occurrence===timing.occurrence ? stop.custom : resolveRelease(timing);
          } catch { throw new Error(`Choose a valid opening time for envelope ${index+1}. The time might fall in a daylight-saving gap.`); }
        }
        return {...stop,label:label.trim(),custom};
      })};
      save(validateJourney(next));
    } catch (error) {setError(reason(error));}
  }
  return <section className="jl-inset">
    <button className="jl-link" disabled={busy} onClick={cancel}>← Back to journey</button>
    <header className="jl-heading"><p className="jl-small">{journey.name}</p>
      <h1 data-jl-focus tabIndex={-1}>When each letter opens.</h1>
      <p>Default times follow your flight schedule. Custom times stay as you set them, in the time zone you choose.</p>
    </header>
    <form className="jl-schedule dt-stationery dt-stationery-card" onSubmit={submit}>
      {error&&<p className="jl-notice" role="alert">{error}</p>}
      {stops.map((stop,index)=><fieldset className="jl-city-fields" key={journey.checkpoints[index].id}>
        <legend>Envelope {index+1}</legend>
        <label>Checkpoint name<input required maxLength={70} value={stop.label} onChange={e=>change(index,{label:e.target.value})}/></label>
        <p className="jl-default-time">Scheduled default · {formatJourneyTime(defaults[index],defaultZone(index))}</p>
        <label className="jl-checkbox"><input type="checkbox" checked={!!stop.timing} onChange={e=>change(index,{
          timing:e.target.checked?wallFor(defaults[index],checkpointZone(journey,index)):null,
        })}/> Set a custom opening time</label>
        {stop.timing&&<TimingFields prefix="Opening" value={stop.timing} change={timing=>change(index,{timing})}/>}
      </fieldset>)}
      <button className="jl-primary dt-tactile-primary" disabled={busy}>Save opening times</button>
    </form>
  </section>;
}
