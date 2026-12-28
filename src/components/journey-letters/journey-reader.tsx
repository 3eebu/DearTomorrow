'use client';

import { useEffect, useRef } from 'react';
import { LetterReader } from '@/components/letters/letter-reader';
import { EnvelopeObject } from '@/components/letters/letter-objects';
import { defaultEnvelope, defaultPaper, type Preferences } from '@/lib/letters';
import { checkpointTimes, formatJourneyTime, type Journey } from '@/lib/journey-letters';
import { countdown } from '@/lib/letter-time';
import { StampArt } from './suitcase-collection';
import { useJourneyClock } from './use-journey-clock';
import './suitcase-collection.css';
import './journey-ticket.css';
import './journey-reader.css';

type Props = {
  journey:Journey; index:number; busy:boolean; back:()=>void; visit:(index:number)=>void;
  preferences:Preferences; savePreferences:(patch:Partial<Preferences>)=>void;
  opened:()=>Promise<boolean>; arriving?:boolean; finishArrival:()=>void;
  account?:{owned:boolean; gates:{instant:number;sealed:boolean}[]; reload:()=>void};
};

export function JourneyReader({journey,index,busy,back,visit,preferences,savePreferences,
  opened,arriving,finishArrival,account}:Props) {
  const stop=journey.checkpoints[index];
  const letter=stop.letter;
  const instant=account?.gates[index]?.instant??checkpointTimes(journey)[index];
  // On a shared read the payload itself is the permission to read. The
  // device clock can request a fresh projection, never unlock the letter.
  const sealed=account?.gates[index]?.sealed;
  const timed=account?!letter&&!!sealed:letter?.state==='sealed';
  const now=useJourneyClock(!!timed);
  const waiting=timed&&(now===null||now<instant);
  const checked=useRef<string|null>(null);
  const checkId=stop.id+':'+instant;
  useEffect(()=>{
    if(!account||!timed||waiting||busy||checked.current===checkId)return;
    checked.current=checkId;
    account.reload();
  },[account,busy,checkId,timed,waiting]);

  const positions=journey.checkpoints.flatMap(({letter:item},i)=>{
    const canVisit=item?account?.owned||item.state!=='draft':account?.gates[i]?.sealed;
    return canVisit?[i]:[];
  });
  const previous=positions.filter(i=>i<index).at(-1);
  const next=positions.find(i=>i>index);
  function status(){
    if(waiting)return 'Opens in';
    if(!letter){
      if(!sealed)return 'No sealed letter yet';
      return busy?'Checking opening time…':'Still sealed';
    }
    if(account)return account.owned?'Author preview':'Available to read';
    return letter.state==='opened'?'Opened':'Ready to open';
  }
  const preview=letter&&account?.owned&&letter.state==='draft'?{...letter,state:'sealed' as const}:letter;
  const clocks=[
    [journey.from.name.split(',')[0],journey.departure.zone],
    [journey.to.name.split(',')[0],journey.arrival.zone]
  ];
  if(stop.custom&&!clocks.some(([,zone])=>zone===stop.custom?.zone))clocks.push(['Custom time',stop.custom.zone]);

  return <section className={account?'jr-reader jr-account':'jr-reader jp-stage'} aria-label="Journey letter">
    <div className="jp-desk jl-letter-stage">
      <nav className="jr-nav" aria-label="Journey envelopes">
        <button disabled={busy} onClick={back}>{account?'← Back to envelopes':'← Back to journey'}</button>
        {positions.length>1&&<div>
          <button disabled={busy||arriving||previous===undefined} aria-label="Previous envelope"
            onClick={()=>previous!==undefined&&visit(previous)}>←<span> Previous</span></button>
          <button disabled={busy||arriving||next===undefined} aria-label="Next envelope"
            onClick={()=>next!==undefined&&visit(next)}><span>Next </span>→</button>
        </div>}
      </nav>
      <div className="jp-pass jr-pass">
        <aside className="jp-stub jr-stub" aria-label="Envelope details">
          <div className="jr-postmark">
            <StampArt item={journey}/>
            <span className="jp-small">Envelope {index+1} of {journey.checkpoints.length}</span>
            <h2 data-jl-focus tabIndex={-1}>{stop.label}</h2>
          </div>
          <div className="jr-status">
            <strong role="status">{status()}</strong>
            {waiting&&now!==null&&<span data-countdown>{countdown(instant,now)}</span>}
          </div>
          <dl className="jr-clocks" aria-label="Scheduled opening">
            {clocks.map(([city,zone],i)=><div key={i}><dt>{city}</dt>
              <dd>{formatJourneyTime(instant,zone)}</dd></div>)}
          </dl>
          {waiting&&<p>{account?'The server checks when this letter can open.':'Preview based on this device’s clock.'}</p>}
        </aside>
        <div className="lt-workspace jr-table">
          {preview?<LetterReader key={account?preview.id+':'+preview.updatedAt:preview.id} letter={preview} preferences={preferences}
            savePreferences={savePreferences} opened={opened} arriving={arriving} finishArrival={finishArrival}
            heading={preview.title===stop.label?journey.name:preview.title}
            opening={account?undefined:{instant,now}}/>:
            <div className="jr-sealed">
              <EnvelopeObject design={defaultEnvelope} paper={defaultPaper} face="back" title="Sealed envelope"/>
              <button className="lt-primary" disabled={busy} onClick={account?.reload}>Check opening time</button>
            </div>}
        </div>
      </div>
    </div>
  </section>;
}
