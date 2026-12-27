'use client';

import { useState, type ReactNode } from 'react';
import { formatJourneyTime, previewOpenings, type Journey, type JourneyPlan } from '@/lib/journey-letters';
import { journeyDistance } from '@/lib/journey-route';
import { StampArt } from './suitcase-collection';
import { JourneyMap } from './journey-map';
import './journey-ticket.css';

export function AirmailHeading() {
  return <div className="jp-imprint">
    <svg viewBox="0 0 72 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M1 4h17m-14 5h14m-10 5h10m-6 5h6M54 4h17m-17 5h14m-14 5h10m-10 5h6"/>
      <rect x="22" y="3" width="28" height="18" rx="2"/>
      <path d="m23 4 13 10L49 4M23 20l9-9m8 0 9 9"/>
    </svg>
    Journey Letters
  </div>;
}

export function RouteTimes({ plan }: {plan: JourneyPlan}) {
  return <dl className="jl-endpoints">
    <div><dt>Departure</dt><dd><strong>{plan.from.name}</strong><span>{formatJourneyTime(plan.departure.instant,plan.departure.zone)}</span></dd></div>
    <div><dt>Arrival</dt><dd><strong>{plan.to.name}</strong><span>{formatJourneyTime(plan.arrival.instant,plan.arrival.zone)}</span></dd></div>
  </dl>;
}

type Flight = Pick<JourneyPlan,'departure'|'arrival'>;

function FlightFacts({flight,distance}: {flight?:Flight;distance:number|null}) {
  const minutes = flight && Math.max(1,Math.round((flight.arrival.instant - flight.departure.instant) / 60000));
  const duration = minutes && [Math.floor(minutes / 60) && Math.floor(minutes / 60)+'h',
    minutes % 60 && minutes % 60+'m'].filter(Boolean).join(' ');
  return <div className="jp-facts">
    {duration && <span>{duration} in flight</span>}
    {!!distance && <span title="Approximate direct distance">≈ {distance.toLocaleString('en-US')} km</span>}
  </div>;
}

export function Postcard({from,to,flight,distance}: {
  from:string;to:string;flight?:Flight;distance:number|null;
}) {
  return <aside className="jp-stub jp-postcard" aria-label="Boarding pass">
    <div className="jp-window" aria-hidden="true">
      <svg viewBox="0 0 340 140" preserveAspectRatio="none" fill="none">
        <path d="M-6 115Q68 58 116 81C180 110 146 135 122 107S144 38 203 41" stroke="#65322b" strokeDasharray="5 6" strokeWidth="2" strokeLinecap="round"/>
      </svg>
      <i className="jp-airmail"/>
    </div>
    <div className="jp-caption" aria-live="polite" aria-atomic="true">
      <span className="jp-small">Boarding pass</span>
      <div className="jp-cities">
        <span>{from.trim().split(',')[0]||'From'}</span>
        <span aria-hidden="true">→</span>
        <span>{to.trim().split(',')[0]||'To'}</span>
      </div>
      {flight || distance ? <FlightFacts flight={flight} distance={distance}/> :
        <span className="jp-promise">Six letters, one journey.</span>}
    </div>
  </aside>;
}

function CityClock({city,zone,instant}:{city:string;zone:string;instant:number}) {
  const name=city.split(',')[0];
  return <small>{name} · {formatJourneyTime(instant,zone)}</small>;
}

function OpeningPreview({plan,moments,selected,select}: {
  plan:JourneyPlan;moments:ReturnType<typeof previewOpenings>;selected:number;select:(index:number)=>void;
}) {
  return <section className="jp-stub jp-preview" aria-labelledby="jp-openings">
    <StampArt item={plan}/>
    <h2 id="jp-openings">Six letters</h2>
    <p>Choose a letter to see both clocks.</p>
    <ol>
      {moments.map(({label,instant,zone,custom},i)=>{
        const active = i===selected;
        return <li key={i}>
          <button type="button" aria-pressed={active} onClick={()=>select(i)}>
            <span className="jp-number">0{i+1}</span>
            <span><strong>{label}</strong>
              {(!active || custom) && <time dateTime={new Date(instant).toISOString()}>
                {custom && 'Custom · '}{formatJourneyTime(instant,zone)}
              </time>}
              {active && <>
                <CityClock city={plan.from.name} zone={plan.departure.zone} instant={instant}/>
                <CityClock city={plan.to.name} zone={plan.arrival.zone} instant={instant}/>
              </>}
            </span>
            <svg viewBox="0 0 28 26" width="25" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden="true">
              {active && <path d="M2 12 14 2 26 12" fill="#f6d3a3"/>}
              <path d="M2 9h24v15H2Z" fill={active?'#fff0cf':'none'}/>
              <path d={active?'M2 10l12 7 12-7M2 24l9-9m6 0 9 9':'M2 9l12 9 12-9M2 24l9-8m6 0 9 8'}/>
              {active && <circle cx="14" cy="17" r="2.7" fill="currentColor"/>}
            </svg>
          </button>
        </li>;
      })}
    </ol>
  </section>;
}

export function BoardingReview({plan,original,children,paused}: {
  plan:JourneyPlan;original?:Journey;paused:boolean;children:ReactNode;
}) {
  const [selected,setSelected]=useState(0);
  const moments = previewOpenings(plan,original);
  return <div className="jp-pass jp-review">
    <div className="jp-main">
      <AirmailHeading/>
      <h1 id="jl-review" tabIndex={-1}>{plan.name}</h1>
      {plan.dedication&&<p className="jl-dedication">{plan.dedication}</p>}
      <FlightFacts flight={plan} distance={journeyDistance(plan.from.point,plan.to.point)}/>
      <JourneyMap from={plan.from} to={plan.to} progress={moments[selected].progress} paused={paused}
        preview={{selected,positions:moments.map(moment=>moment.progress)}}/>
      <RouteTimes plan={plan}/>
    </div>
    <OpeningPreview plan={plan} moments={moments} selected={selected} select={setSelected}/>
    {children}
  </div>;
}
