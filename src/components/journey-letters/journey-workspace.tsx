'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { StationeryDialog } from '@/components/stationery-dialog';
import {cloudJourneys,readCloud} from '@/lib/accounts/cloud-client';
import type {CloudScope} from '@/lib/accounts/documents';
import { JourneyReader } from './journey-reader';
import { LetterStudio } from '@/components/letters/letter-studio';
import { countdown } from '@/lib/letter-time';
import { defaultEnvelope, defaultPreferences, editLetter, type Letter } from '@/lib/letters';
import { checkpointStatus, checkpointTimes, checkpointZone, copyJourney, createCheckpointLetter, createJourney,
  formatJourneyTime, journeyPhase, journeyProgress, openCheckpoint, putCheckpointLetter, summarizeJourney,
  type Journey, type JourneyPlan, type JourneySummary } from '@/lib/journey-letters';
import { deleteJourney, downloadJourney, listJourneys, loadJourney, readJourneyBackup, saveJourney, type SavedJourney } from '@/lib/journey-letter-storage';
import { useJourneyClock } from './use-journey-clock';
import { JourneyMap } from './journey-map';
import { JourneyGlobe } from './journey-globe';
import { JourneySuitcase, type SuitcaseSection } from './journey-suitcase';
import type {Destination} from './globe-illustrations';
import { JourneySchedule, JourneySetup } from './journey-forms';
import { AirmailHeading, RouteTimes } from './journey-ticket';
import { StampArt } from './suitcase-collection';
import '../letters/letters.css';
import './journey.css';

type View =
  | { kind:'library' | 'edit' | 'schedule' }
  | { kind:'new'; destination:Destination|null }
  | { kind:'journey'; intro?: boolean; returnTo?: string }
  | { kind:'studio' | 'reader'; index:number; arriving?:boolean };
type Confirm = { action:'delete' } | { action:'unseal'; index:number } | { action:'empty'; index:number };
const samples = ['#dfc3aa','#d9b4ab','#c5c9b2','#d0b6af','#dec69c','#d3aaa8'];
const wax = ['#773e49','#97554c','#556747','#733b52','#946333','#783743'];
const message = (error:unknown) => error instanceof Error ? error.message : 'This action could not be completed.';
const time = (instant:number) => new Date(instant).toISOString();

function TinyEnvelope({index,letter,ready=false,opened=false}: {index:number;letter?:Letter|null;ready?:boolean;opened?:boolean}) {
  const ink = letter?.envelope ?? defaultEnvelope;
  return <span className="jl-envelope" aria-hidden="true" data-ready={ready} data-opened={opened}
    style={{'--env-color':letter?ink.color:samples[index],'--env-wax':letter?ink.back.wax:wax[index]} as CSSProperties}>
    <span className="jl-envelope-paper"/><span className="jl-envelope-pocket"/><span className="jl-envelope-flap"/>
    <span className="jl-envelope-wax"><svg viewBox="0 0 24 24">
      {index===5?<path d="m12 3 2.2 6.8 6.8 2.2-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2Z"/>:
        <path d="M7 18c1-4 5-7 10-11m-6 7C5 14 5 8 7 9c2 0 3 2 4 5m1-2c-1-4 1-7 3-8 1 2 0 5-3 8m2-1c2-1 5-1 7-4-4-1-6 0-7 4"/>}
    </svg></span>
  </span>;
}

function LocalNote({cloud=false}:{cloud?:boolean}) {
  if(cloud)return <aside className="jl-local-note"><strong>Kept in My Space</strong><p>Share a journey from My Space. Shared opening times are checked by the server. Automatic delivery is unavailable.</p></aside>;
  return <aside className="jl-local-note">
    <strong>Kept on this device</strong>
    <p>This browser saves your journeys. Clearing browser data can remove them. Use Export journey to download a copy with the complete letters. Guest opening times follow the browser’s clock and can be bypassed. Automatic delivery is unavailable.</p>
  </aside>;
}

function JourneyLibrary({items,loading,busy,create,pick,importFile,scope,returnSection,paused,setPaused}: {
  paused:boolean;setPaused:(value:boolean)=>void;
  items:JourneySummary[];loading:boolean;busy:boolean;importFile:()=>void;scope?:CloudScope;
  returnSection?:SuitcaseSection;
  create:(city:Destination|null,section?:SuitcaseSection)=>void;
  pick:(id:string,section?:SuitcaseSection)=>void;
}) {
  const now = useJourneyClock();
  const cloud=!!scope;
  return <>
    <JourneyGlobe paused={paused} setPaused={setPaused} create={create} disabled={loading||busy}/>
    <JourneySuitcase items={items} now={now} busy={busy||loading} initialOpen={!!returnSection}
      preferenceKey={'dt-journey-stamp:'+(scope?scope.kind+':'+scope.owner:'guest')}
      pick={pick} create={section=>create(null,section)}/>
    <section className="jl-library" aria-labelledby="jl-library-title">
      <p className="jl-small">{items.length?(cloud?'Saved in My Space':'Saved on this device'):'Journeys'}</p>
      <h2 tabIndex={-1} id="jl-library-title">{items.length?'Your journeys':'Even the distance can hold a little love.'}</h2>
      <div className="jl-actions">
        <button className="jl-primary" onClick={()=>create(null)} disabled={loading||busy}>Create a journey</button>
        <button className="jl-link" onClick={importFile} disabled={loading||busy}>Import backup</button>
      </div>
      {loading?<p role="status">Opening your journey library…</p>:items.length?
        <ul className="jl-library-list">{items.map(item=><li key={item.id}>
          <button type="button" disabled={busy} onClick={()=>pick(item.id)} aria-label={`Open journey ${item.name}`}>
            <span><strong>{item.name}</strong><span>{item.from.name} <span aria-hidden="true">→</span> {item.to.name}</span></span>
            <span><time dateTime={time(item.departure.instant)}>{formatJourneyTime(item.departure.instant,item.departure.zone)}</time>
              <span>{item.completed} of 6 sealed · {now===null?'Schedule saved':journeyPhase(item,now)}</span></span>
            <span aria-hidden="true">↗</span>
          </button>
        </li>)}</ul>:<p>Prepare a letter for takeoff, another for the quiet miles, and one to welcome them when they arrive.</p>}
    </section>
    <LocalNote cloud={cloud}/>
    <small>Terrain from <a href="https://www.naturalearthdata.com/">Natural Earth</a> · City data adapted from <a href="https://www.geonames.org/">GeoNames</a> (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>)</small>
  </>;
}

function JourneyOverview({ journey,intro,recipient,busy,showRecipient,back,edit,schedule,pick,duplicate,download,remove,reviewSharing,paused }: {
  paused:boolean;
  journey:Journey;intro:boolean;recipient:boolean;busy:boolean;showRecipient:(value:boolean)=>void;
  back:()=>void;edit:()=>void;schedule:()=>void;pick:(index:number,marker?:boolean)=>void;
  duplicate:()=>void;download:()=>void;remove:()=>void;reviewSharing?:()=>void;
}) {
  const wallClock = useJourneyClock();
  const now = wallClock ?? journey.departure.instant-1;
  const progress = journeyProgress(journey,now);
  const [active,highlight]=useState<number>();
  const times = useMemo(()=>checkpointTimes(journey),[journey]);
  const stops=journey.checkpoints.map((stop,i)=>({
    label:stop.label,status:checkpointStatus(stop,times[i],now,!recipient),fraction:journeyProgress(journey,times[i]),
  }));
  const seen = journey.checkpoints.filter(stop=>stop.letter?.state==='opened').length;
  let next = Infinity;
  for (const [index,stop] of journey.checkpoints.entries()) {
    if (stop.letter?.state==='sealed' && times[index]>now) next = Math.min(next,times[index]);
  }
  return <section className="jp-stage jl-saved" data-paused={paused}>
    <div className="jp-desk">
      <div className="jl-overview-top">
        <button className="jl-link jp-back" onClick={back} disabled={busy}>← Your journeys</button>
        {reviewSharing&&<button className="jl-link jp-back" disabled={busy} onClick={reviewSharing}>Review sharing ↗</button>}
        <div className="jl-view-switch" role="group" aria-label="Journey view">
          <button type="button" aria-pressed={!recipient} onClick={()=>showRecipient(false)}>Prepare letters</button>
          <button type="button" aria-pressed={recipient} onClick={()=>showRecipient(true)}>Opening view</button>
        </div>
      </div>
      <div className="jp-pass jp-review">
        <div className="jl-atlas jp-main">
          <div className="jl-saved-title">
            <StampArt item={journey}/>
            <AirmailHeading/>
            <h1 data-jl-focus tabIndex={-1}>{journey.name}</h1>
            {journey.dedication&&<p className="jl-dedication">{journey.dedication}</p>}
          </div>
          <div className="jl-progress">
            <label htmlFor="jl-progress">Scheduled journey progress</label>
            <progress id="jl-progress" max={100} value={Math.floor(progress*100)}/>
            <span>{journeyPhase(journey,now)} · {Math.floor(progress*100)}%</span>
          </div>
          <JourneyMap from={journey.from} to={journey.to} progress={progress} start={intro} paused={paused}
            controls={{stops,active,highlight,busy,pick:i=>pick(i,true)}}/>
          <RouteTimes plan={journey}/>
          {!recipient&&<div className="jl-manage">
            <button className="jl-link" disabled={busy} onClick={edit}>Edit journey details</button>
            <button className="jl-link" disabled={busy} onClick={schedule}>Edit checkpoints and opening times</button>
          </div>}
        </div>
        <section className="jp-stub jl-collection" aria-labelledby="jl-collection-title">
          <h2 id="jl-collection-title">{recipient?'The letters waiting for you.':'Six envelopes, one journey.'}</h2>
          <p className="jl-next">{recipient?`${seen} of 6 opened`:`${stops.filter(s=>s.status==='Sealed'||s.status==='Opened').length} of 6 sealed`}
            {recipient&&next<Infinity&&<> · Next opens in <strong>{countdown(next,now)}</strong></>}</p>
          <ol className="jl-envelope-list">
            {journey.checkpoints.map((stop,index)=>{
              const status = stops[index].status;
              return <li key={stop.id}>
                <button type="button" data-stop-id={stop.id} disabled={busy} onClick={()=>pick(index)}
                  data-status={status} data-active={active===index||undefined}
                  onMouseEnter={()=>highlight(index)} onMouseLeave={()=>highlight(undefined)}
                  onFocus={()=>highlight(index)} onBlur={()=>highlight(undefined)}
                  aria-label={`Envelope ${index+1}, ${stop.label}, ${status}`}>
                  <span className="jl-index">0{index+1}</span>
                  <TinyEnvelope letter={stop.letter} index={index} ready={status==='Ready to open'} opened={status==='Opened'}/>
                  <strong>{stop.label}</strong>
                  <span className="jl-envelope-status">{status}</span>
                  <time dateTime={time(times[index])}>{formatJourneyTime(times[index],checkpointZone(journey,index))}</time>
                </button>
              </li>;
            })}
          </ol>
          {seen===6&&<p className="jl-farewell">All six letters have found their way to you.</p>}
        </section>
      </div>
      {!recipient&&<div className="jl-manage" aria-label="Manage this journey">
        <button className="jl-link" disabled={busy} onClick={duplicate}>Duplicate as drafts</button>
        <button className="jl-link" disabled={busy} onClick={download}>Export journey</button>
        <button className="jl-link" disabled={busy} onClick={remove}>Delete journey</button>
      </div>}
      <LocalNote cloud={!!reviewSharing}/>
    </div>
  </section>;
}

export default function JourneyWorkspace({scope,initialJourney}:{scope?:CloudScope;initialJourney?:string}={}) {
  const router=useRouter();
  const store=useMemo(()=>scope?cloudJourneys(scope):{listJourneys,loadJourney,saveJourney,deleteJourney},[scope]);
  const [items,setItems] = useState<JourneySummary[]>([]);
  const [entry,setEntry] = useState<SavedJourney|null>(null);
  const [view,setView] = useState<View>({kind:'library'});
  const [returnSection,setReturnSection] = useState<SuitcaseSection>();
  const [paused,setPaused] = useState(false);
  const [recipient,setRecipient] = useState(false);
  const [preferences,setPreferences] = useState(defaultPreferences);
  const [confirm,setConfirm] = useState<Confirm|null>(null);
  const [loading,setLoading] = useState(true),[busy,setBusy] = useState(false),[retry,setRetry] = useState(0);
  const [error,setError] = useState(''),[loadError,setLoadError] = useState(false);
  const latest = useRef<SavedJourney|null>(null), pending = useRef(false), upload = useRef<HTMLInputElement>(null);
  const root = useRef<HTMLElement>(null), focused = useRef(false);
  const returnMarker = useRef<number|null>(null);
  const journey = entry?.journey;
  const restoreId = view.kind==='journey' ? view.returnTo : undefined;
  const readerIndex = view.kind==='reader' ? view.index : null;
  const requested=useRef(initialJourney);

  useEffect(() => {
    let active = true;
    store.listJourneys().then(async result=>{
      if(!active)return;
      setItems(result);setLoadError(false);
      if(scope&&requested.current){
        const id=requested.current;
        requested.current=undefined;
        if(!result.some(item=>item.id===id)){
          setError('This journey is no longer in My Space.');
          return;
        }
        const saved=await store.loadJourney(id);
        if(active){workspace(saved);setView({kind:'journey'});}
      }
    }).catch(error=>{
      if(active){setError(message(error));setLoadError(true);}
    }).finally(()=>{if(active)setLoading(false);});
    return () => {active=false;};
  },[retry,store,scope]);
  useEffect(() => {
    if (!focused.current) {focused.current=true;return;}
    if(view.kind==='library' && returnSection) {
      const suitcase=root.current?.querySelector('#jg-suitcase');
      suitcase?.querySelector<HTMLButtonElement>(`button[aria-label="${returnSection}"]`)?.focus({preventScroll:true});
      suitcase?.scrollIntoView({block:'start',behavior:'instant'});
      return;
    }
    const target = restoreId ? root.current?.querySelector<HTMLElement>(returnMarker.current===null?
      `[data-stop-id="${restoreId}"]`:`[data-route-index="${returnMarker.current}"]`) :
      root.current?.querySelector<HTMLElement>('[data-jl-focus],[data-letters-heading]');
    target?.focus({preventScroll:true});
    if(restoreId)target?.scrollIntoView({block:'nearest'});
    else root.current?.scrollIntoView({block:'start'});
  },[view.kind,readerIndex,restoreId,returnSection]);

  function go(next:View) {setError('');setConfirm(null);setView(next);}
  function workspace(next:SavedJourney) {latest.current=next;setEntry(next);}
  async function commit(next:Journey, previous = latest.current?.revision ?? 0) {
    const saved = await store.saveJourney(next, previous);
    workspace(saved);
    const summary = summarizeJourney(saved.journey);
    setItems(items=>[summary,...items.filter(item=>item.id!==summary.id)]);
  }
  async function act(operation:()=>Promise<void>) {
    if(pending.current)return false;
    pending.current=true;setBusy(true);setError('');
    try {await operation();return true;}
    catch(error){setError(message(error));return false;}
    finally {pending.current=false;setBusy(false);}
  }
  function loadLibrary() {
    go({kind:'library'});
    setLoading(true);setRetry(n=>n+1);
  }
  function pickJourney(id:string,section?:SuitcaseSection) {
    void act(async()=>{
      workspace(await store.loadJourney(id));
      setReturnSection(section);
      setRecipient(false);
      go({kind:'journey',intro:true});
    });
  }
  function savePlan(plan:JourneyPlan) {
    void act(async()=>{
      const editing=view.kind==='edit'?latest.current:null;
      const next = editing ? {...editing.journey,...plan,updatedAt:Math.max(Date.now(),editing.journey.createdAt)} : createJourney(plan);
      await commit(next,editing?.revision??0);
      go({kind:'journey',intro:true});
    });
  }
  function choose(index:number,marker=false) {
    if(!journey)return;
    returnMarker.current=marker?index:null;
    const stop=journey.checkpoints[index], letter=stop.letter;
    if(recipient) {
      if(!letter||letter.state==='draft')setConfirm({action:'empty',index});
      else go({kind:'reader',index});
    } else if(letter?.state==='draft')go({kind:'studio',index});
    else if(letter)setConfirm({action:'unseal',index});
    else void act(async()=>{
      await commit(putCheckpointLetter(journey,stop.id,createCheckpointLetter(journey,index)));
      go({kind:'studio',index});
    });
  }
  function exportDraft(letter:Letter,index:number) {
    const current=latest.current?.journey;
    if(!current)return;
    try {downloadJourney(putCheckpointLetter(current,current.checkpoints[index].id,letter));}
    catch(error){setError(message(error));}
  }
  async function saveLetter(letter:Letter,index:number) {
    const current=latest.current;
    if(!current)throw new Error('Journey storage is unavailable.');
    await commit(putCheckpointLetter(current.journey,current.journey.checkpoints[index].id,letter),current.revision);
  }
  function recordOpening(index:number) {
    return act(async()=>{
      const current=latest.current;
      if(!current)throw new Error('Journey storage is unavailable.');
      const next=openCheckpoint(current.journey,index);
      if(next!==current.journey)await commit(next,current.revision);
    });
  }
  function importFile(file:File) {
    void act(async()=>{
      const result = await readJourneyBackup(file);
      await commit(copyJourney(result,false),0);
      setReturnSection(undefined);
      setRecipient(false);go({kind:'journey',intro:true});
    });
  }
  function confirmAction() {
    const current=latest.current;
    if(!current||!confirm)return;
    if(confirm.action==='delete') {
      void act(async()=>{await store.deleteJourney(current);latest.current=null;setEntry(null);loadLibrary();});
    } else if(confirm.action==='unseal') {
      const {index}=confirm;
      void act(async()=>{
        const letter=current.journey.checkpoints[index].letter;
        if(!letter)return;
        await saveLetter(editLetter(letter),index);
        go({kind:'studio',index});
      });
    }
  }
  function returnFrom(index:number) {
    go({kind:'journey',returnTo:latest.current?.journey.checkpoints[index].id});
  }
  const alert = error&&<div className="jl-notice" role="alert">{error}
    {loadError&&<button className="jl-link" onClick={loadLibrary}>Try again</button>}</div>;
  const activeIndex = view.kind==='studio'||view.kind==='reader'?view.index:null;
  const activeLetter = activeIndex===null?null:journey?.checkpoints[activeIndex].letter;
  return <section className="jl-root" ref={root} aria-label="Journeys workspace">
    <input ref={upload} type="file" hidden accept=".json,application/json" aria-label="Import Journeys backup"
      onChange={event=>{const file=event.currentTarget.files?.[0];event.currentTarget.value='';if(file)importFile(file);}}/>
    {!confirm&&alert}
    {busy&&scope&&<p className="jl-small" role="status">Syncing journey…</p>}
    {view.kind==='library'&&<JourneyLibrary paused={paused} setPaused={setPaused} items={items} loading={loading} busy={busy||loadError} scope={scope}
      returnSection={returnSection} pick={pickJourney}
      create={(destination,section)=>{setReturnSection(section);setRecipient(false);go({kind:'new',destination});}}
      importFile={()=>upload.current?.click()}/>}
    {(view.kind==='new'||view.kind==='edit')&&<JourneySetup paused={paused} key={view.kind} original={view.kind==='edit'?journey:undefined}
      destination={view.kind==='new'?view.destination:null}
      busy={busy} cancel={()=>go({kind:view.kind==='edit'?'journey':'library'})} save={savePlan}/>}
    {view.kind==='journey'&&journey&&<JourneyOverview journey={journey} intro={!!view.intro} recipient={recipient} busy={busy} paused={paused}
      reviewSharing={scope?()=>void act(async()=>{
        const snapshot=await readCloud(scope.owner,'journeys',false,journey.id);
        const doc=snapshot.documents.find(item=>item.id===journey.id);
        if(!doc)throw new Error('This journey is no longer in My Space.');
        router.push('/my-space/memory/'+doc.docId);
      }):undefined}
      showRecipient={setRecipient} back={loadLibrary} edit={()=>go({kind:'edit'})} schedule={()=>go({kind:'schedule'})} pick={choose}
      duplicate={()=>void act(async()=>{await commit(copyJourney(journey,true),0);go({kind:'journey',intro:true});})}
      download={()=>{try{downloadJourney(journey);}catch(error){setError(message(error));}}}
      remove={()=>setConfirm({action:'delete'})}/>}
    {view.kind==='schedule'&&journey&&<JourneySchedule journey={journey} busy={busy} cancel={()=>go({kind:'journey'})}
      save={next=>void act(async()=>{await commit({...next,updatedAt:Math.max(Date.now(),next.createdAt)});go({kind:'journey'});})}/>}
    {view.kind==='studio'&&activeLetter&&<div className="lt-workspace jl-letter-stage">
      <p className="jl-small">{journey?.name} · Envelope {view.index+1}</p>
      <LetterStudio key={activeLetter.id} initial={activeLetter} collections={[]} journey cloud={!!scope} save={letter=>saveLetter(letter,view.index)}
        exit={()=>returnFrom(view.index)} backup={letter=>exportDraft(letter,view.index)}
        sealed={()=>{setRecipient(true);go({kind:'reader',index:view.index,arriving:true});}}/>
    </div>}
    {view.kind==='reader'&&journey&&activeLetter&&<JourneyReader journey={journey} index={view.index}
      preferences={preferences} savePreferences={patch=>setPreferences(previous=>({...previous,...patch}))}
      busy={busy} back={()=>returnFrom(view.index)} visit={index=>choose(index,returnMarker.current!==null)}
      opened={()=>recordOpening(view.index)} arriving={view.arriving}
      finishArrival={()=>setView(v=>v.kind==='reader'?{...v,arriving:false}:v)}/>}
    {confirm&&journey&&<StationeryDialog className="jl-dialog" size="small" busy={busy} onClose={()=>setConfirm(null)}
      title={confirm.action==='delete'?'Delete this journey?':journey.checkpoints[confirm.index].label}>
      {alert}
      {confirm.action==='delete'?<>
        <p>Delete “{journey.name}” and only the envelopes saved inside it. Any letters in your separate Letter Box will stay there.</p>
        <div className="jl-actions"><button className="jl-secondary" autoFocus disabled={busy} onClick={()=>setConfirm(null)}>Keep journey</button>
          <button className="jl-primary" disabled={busy} onClick={confirmAction}>Delete journey and its letters</button></div>
      </>:confirm.action==='empty'?<>
        <p>This envelope {journey.checkpoints[confirm.index].letter?'is still being written':'has yet to be written'}.</p>
        <p>Scheduled for {formatJourneyTime(checkpointTimes(journey)[confirm.index],checkpointZone(journey,confirm.index))}.</p>
      </>:<>
        <p>You can preview the opening experience or return this envelope to a draft. It must be sealed again before it can be opened.</p>
        <div className="jl-actions"><button className="jl-secondary" disabled={busy} onClick={()=>{
          setRecipient(true);go({kind:'reader',index:confirm.index});
        }}>Preview opening view</button>
          <button className="jl-primary" disabled={busy} onClick={confirmAction}>Unseal and edit</button></div>
      </>}
    </StationeryDialog>}
    <div className="jl-foot-link"><Link href="/letters">← Back to Letters</Link></div>
  </section>;
}
