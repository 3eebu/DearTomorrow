'use client';

import { useEffect, useRef, useState } from 'react';
import { classic, topics, type Rules } from '@/lib/categories';
import { partyCode, readCode } from '@/lib/word-party';
import { CategoryCover } from './cover';
import { Play } from './play';
import type { Ticket } from './room';

type Mode = 'home' | 'create' | 'join' | 'solo';
function Options({label,items,value,onPick}: {
  label:string; items:string[]; value:string; onPick:(v:string)=>void;
}) {
  return <fieldset><legend>{label}</legend><div className="np-options">
    {items.map(item=><button type="button" key={item} aria-pressed={item===value} onClick={()=>onPick(item)}>{item}</button>)}
  </div></fieldset>;
}

function RulesDialog({close}: {close:()=>void}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(()=>{dialog.current?.showModal();},[]);
  return <dialog ref={dialog} onCancel={close} aria-label="How to play">
    <h2>How to play</h2>
    <p>Write one answer per category starting with the round’s letter. For M, try Mina, Madrid, Moose and Mug.</p>
    <p>In a race, the first completed sheet stops the clock for everyone. With the full timer, each player can submit at their own pace. Time running out saves even unfinished sheets.</p>
    <p>Score your own sheet or check a friend’s. Compare answers and adjust the suggested points if something doesn’t fit.</p>
    <ul><li>10 points for a unique answer</li><li>5 for a match in the same category</li><li>0 for blanks or invalid answers</li></ul>
    <p>The highest total wins. Equal totals share the win.</p>
    <button className="np-primary" onClick={close}>Got it</button>
  </dialog>;
}

export function Game() {
  const [mode,setMode]=useState<Mode>('home');
  const [name,setName]=useState('');
  const [code,setCode]=useState('');
  const [rules,setRules]=useState<Rules>(classic);
  const [custom,setCustom]=useState('');
  const [extra,setExtra]=useState<string[]>([]);
  const [ticket,setTicket]=useState<Ticket>();
  const [error,setError]=useState('');
  const [help,setHelp]=useState(false);
  const [sound,setSound]=useState(true);
  const audio=useRef<AudioContext | null>(null);
  const title=useRef<HTMLHeadingElement>(null);
  const solo=mode==='solo';
  const joining=mode==='join';
  const selected=rules.categories;
  const labels=[...topics,...extra];
  useEffect(()=>()=>{void audio.current?.close();},[]);
  useEffect(()=>{ if(mode!=='home' && !ticket) title.current?.focus(); },[mode,ticket]);

  function chime(hz=660) {
    if (!window.AudioContext) return;
    const ctx=audio.current ??= new AudioContext();
    if (ctx.state==='suspended') void ctx.resume();
    const tone=ctx.createOscillator(),vol=ctx.createGain();
    tone.frequency.value=hz;
    vol.gain.setValueAtTime(.07,ctx.currentTime);
    vol.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.24);
    tone.connect(vol).connect(ctx.destination);
    tone.start();
    tone.stop(ctx.currentTime+.25);
  }
  function add() {
    const topic=custom.trim();
    if (!topic || labels.some(item=>item.toLowerCase()===topic.toLowerCase()) || selected.length>=16) return;
    setExtra([...extra,topic]);
    setRules({...rules,categories:[...selected,topic]});
    setCustom('');
  }
  function enter() {
    if (sound) chime();
    const id=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');
    setError('');
    setTicket({me:{id,name:name.trim() || 'You'},host:!joining,solo,code:joining ? readCode(code) : partyCode(),
      rules:{...rules,self:solo || rules.self}});
  }
  function choose(next:Mode) {
    setMode(next);
    setError('');
  }

  return <>
    <div className="np-tools">
      <button onClick={()=>setHelp(true)}>How to play</button>
      <button aria-pressed={sound} onClick={()=>{if(!sound)chime();setSound(!sound);}}>Sound {sound?'on':'off'}</button>
    </div>
    {help && <RulesDialog close={()=>setHelp(false)}/>}
    {ticket ? <Play ticket={ticket} tone={sound ? chime : undefined}
      leave={msg=>{setTicket(undefined); if(msg)setError(msg);else choose('home');}}/> :
      mode==='home' ? <section className="np-home">
        <div className="np-art"><CategoryCover/></div>
        <div className="np-intro">
          <span className="np-kicker">The category game</span>
          <h1>Name Place<br/><em>Animal Thing</em></h1>
          <p>One letter. A race to fill the page.<br/>Can you find an answer no one else will?</p>
          <div className="np-actions">
            <button className="np-primary" onClick={()=>choose('create')}>Create game</button>
            <button onClick={()=>choose('join')}>Join game</button>
          </div>
          <button className="np-link" onClick={()=>choose('solo')}>Practise solo</button>
        </div>
      </section> :
      <form className="np-page" onSubmit={e=>{e.preventDefault();enter();}}>
        <h1 tabIndex={-1} ref={title}>{joining?'Join game':solo?'Solo practice':'Create game'}</h1>
        {!solo && <label>Your nickname<input required maxLength={20} placeholder="How players will see you" value={name} onChange={e=>setName(e.target.value)}/></label>}
        {joining ? <label>Room code<input required placeholder="Enter code" value={code} maxLength={12} autoComplete="off"
          onChange={e=>setCode(e.target.value.toUpperCase())}/></label> : <>
          <div className="np-pair">
            <Options label="Rounds" items={['1','3','5','7','10']} value={String(rules.rounds)} onPick={n=>setRules({...rules,rounds:Number(n)})}/>
            <Options label="Seconds per round" items={['30','60','90']} value={String(rules.seconds)} onPick={n=>setRules({...rules,seconds:Number(n)})}/>
          </div>
          {!solo && <div className="np-pair">
            <Options label="When to stop" items={['First finish','Full timer']} value={rules.race?'First finish':'Full timer'} onPick={s=>setRules({...rules,race:s==='First finish'})}/>
            <Options label="Who scores" items={['Each other','Yourself']} value={rules.self?'Yourself':'Each other'} onPick={s=>setRules({...rules,self:s==='Yourself'})}/>
          </div>}
          <fieldset><legend>Categories · {selected.length} selected</legend>
            <div className="np-options np-topics">{labels.map(label=>{
              const active=selected.includes(label);
              return <button key={label} type="button" aria-pressed={active} disabled={!active && selected.length>=16}
                onClick={()=>setRules({...rules,categories:active?selected.filter(c=>c!==label):[...selected,label]})}>{label}</button>;
            })}</div>
          </fieldset>
          <div className="np-actions">
            <input aria-label="Custom category" placeholder="Add your own category" maxLength={24} value={custom}
              onChange={e=>setCustom(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();add();}}}/>
            <button type="button" disabled={!custom.trim() || selected.length>=16 || labels.some(s=>s.toLowerCase()===custom.trim().toLowerCase())} onClick={add}>Add</button>
          </div>
        </>}
        {error && <p role="alert">{error}</p>}
        <div className="np-actions">
          <button type="button" onClick={()=>choose('home')}>Back</button>
          <button className="np-primary" disabled={(!solo && !name.trim()) || (joining ? !readCode(code) : !selected.length)}>
            {joining?'Join room':solo?'Start practice':'Create room'}
          </button>
        </div>
      </form>}
  </>;
}
