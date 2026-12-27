import type {CSSProperties} from 'react';
import {formatJourneyTime, journeyPhase, type JourneySummary} from '@/lib/journey-letters';
import type {SuitcaseSection} from './journey-suitcase';

type Props = {
  section:SuitcaseSection;
  items:JourneySummary[];
  busy:boolean;
  now:number|null;
  create:()=>void;
  pick:(id:string)=>void;
  pin:(item:JourneySummary)=>void;
  pinned?:string;
  notice:string;
};

const scenes = [
  ['sail','ridge','#31828b','#fbde94'],
  ['balloon','terraces','#77b5b7','#ffdeaf'],
  ['plane','alps','#28788b','#fddca8'],
  ['sail','palm','#e48650','#ffe5a4'],
  ['balloon','cottage','#987291','#fbd397'],
  ['plane','dunes','#477678','#f7c687'],
  ['balloon','pines','#3f728a','#f8ceb3'],
  ['plane','himalaya','#847186','#ffc286']
] as const;

// Illustrative postal designs. The destination selects the picture even
// after reordering, exporting or importing a journey with a different ID.
export function StampArt({item}:{item?:Pick<JourneySummary,'to'>}){
  let variant=0;
  for(const char of item?.to.name??'')variant=(variant*31+char.charCodeAt(0))>>>0;
  const [subject,ground]=scenes[(variant>>>10)%scenes.length];
  const [,,sky,sunset]=scenes[variant%scenes.length];
  const art={
    '--subject':'url(/journeys/'+subject+'.webp)','--terrain':'url(/journeys/'+ground+'.webp)',
    '--sky':sky,'--sunset':sunset
  } as CSSProperties;
  return <span className="js-postage" aria-hidden="true" style={art} data-subject={subject}>
    <span className="js-vignette"><i/></span>
  </span>;
}

function dateAtArrival(item:JourneySummary) {
  return new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:item.arrival.zone})
    .format(item.arrival.instant);
}

function RecordFace({section,item,now}:Pick<Props,'section'|'now'> & {item:JourneySummary}){
  if(section==='Stamps')return <>
    <StampArt item={item}/>
    <strong>{item.to.name}</strong><time>{dateAtArrival(item)}</time><small>{item.name}</small>
  </>;
  if(section==='Tickets')return <>
    <strong>{item.name}</strong>
    <span className="js-route">{item.from.name} → {item.to.name}</span>
    <small>{formatJourneyTime(item.departure.instant,item.departure.zone)}</small>
    <span className="js-stub">{now===null?'Saved':journeyPhase(item,now)}</span>
  </>;
  if(section==='Passport')return <>
    <span className="js-cancel" aria-hidden="true">Arrived</span>
    <strong>{item.to.name}</strong><span>From {item.from.name}</span>
    <time>{dateAtArrival(item)}</time><small>{item.name}</small>
  </>;
  return <>
    <strong>{item.name}</strong><span>{item.from.name} → {item.to.name}</span>
    <small>{item.completed} of 6 sealed · {item.opened} opened</small>
  </>;
}

const empty = {
  Letters:'Start a journey to write the first of six letters along the way.',
  Passport:'Your past routes will appear here after their scheduled arrival.',
  Tickets:'Save a journey to keep its itinerary here.',
  Stamps:'A stamp appears here when a saved journey reaches its arrival time. Choose one for your suitcase.'
};

export function Collection({section,items,now,busy,create,pick,pinned,pin,notice}:Props){
  const book=section==='Passport'||section==='Stamps';
  const entries=book?items.filter(item=>now!==null&&item.arrival.instant<=now)
    .sort((a,b)=>b.arrival.instant-a.arrival.instant):
    section==='Tickets'?[...items].sort((a,b)=>a.departure.instant-b.departure.instant):items;

  return <>
    {book&&<p className="js-page-title">{section==='Passport'?'Arrival record':'Postage album'} · {String(entries.length).padStart(2,'0')}</p>}
    {!entries.length?<div className="js-blank">
      {section==='Stamps'?<StampArt/>:<span aria-hidden="true" className="js-blank-art"/>}
      <p>{empty[section]}</p>
    </div>:<>
      {section==='Stamps'&&<p role="status" className="js-stamp-note">
        {notice||'Choose one stamp for your suitcase on this device.'}
      </p>}
      <ul className="js-entries">
        {entries.map(item=><li key={item.id}>
          <button type="button" className="js-entry" disabled={busy} onClick={()=>pick(item.id)}>
            <RecordFace section={section} item={item} now={now}/>
          </button>
          {section==='Stamps'&&<button type="button" className="js-pin" aria-pressed={pinned===item.id}
            aria-label={(pinned===item.id?'Remove stamp':'Put on suitcase')+', '+item.to.name+', '+dateAtArrival(item)}
            onClick={()=>pin(item)}>{pinned===item.id?'Remove stamp':'Put on suitcase'}</button>}
        </li>)}
      </ul>
    </>}
    <button type="button" className="jl-primary" onClick={create} disabled={busy}>
      Start a new journey <span aria-hidden="true">↗</span>
    </button>
  </>;
}
