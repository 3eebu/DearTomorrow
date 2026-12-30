import {useEffect,useEffectEvent,useState} from 'react';
import {normalize, sum, target, type Match} from '@/lib/categories';
import {createRoom,type Ticket,type View} from './room';

type Room = ReturnType<typeof createRoom>;
type Session = {game: Match; index:number; room:Room};

function Invite({code}: {code:string}) {
  const [copy,setCopy]=useState('Copy code');
  return <div className="np-code">
    <strong>{code}</strong>
    <button onClick={async()=>{
      try {await navigator.clipboard.writeText(code);setCopy('Copied!');}
      catch {setCopy('Select the code to copy');}
    }}>{copy}</button>
  </div>;
}

function Board({game,index,room,locked,tone}: Session & {locked:boolean;tone?:(n:number)=>void}) {
  const [answers,setAnswers]=useState(()=>game.rules.categories.map(()=>''));
  const [now,setNow]=useState(Date.now);
  const remaining=Math.max(0,Math.ceil((game.deadline-now)/1000));
  const tick=useEffectEvent(()=>{if(remaining<=5 && remaining>0 && !locked)tone?.(440);});
  useEffect(()=>{tick();},[remaining]);
  useEffect(()=>{
    const id=setInterval(()=>setNow(Date.now()),200);
    return ()=>clearInterval(id);
  },[]);
  const letter=game.letters.slice(-1);
  const disabled=locked || remaining===0 || game.phase==='collect';
  return <>
    <div className="np-clock" data-low={remaining<=10}>
      <b>{letter}</b>
      <div><h2>Round {game.turn} of {game.rules.rounds}</h2>
        <p>{game.players[index].name} · {answers.filter(a=>a.trim()).length} of {answers.length} filled</p></div>
      <strong role="timer" aria-label="Time left">{remaining}s</strong>
      <progress aria-label="Time remaining" max={game.rules.seconds} value={remaining}/>
    </div>
    <form onSubmit={e=>{e.preventDefault();if(!disabled && answers.every(a=>a.trim()))room.submit();}}>
      <div className="np-sheet">
        {game.rules.categories.map((name,i)=><label key={name}>{name}
          <input value={answers[i]} disabled={disabled} maxLength={48} placeholder={letter+'…'} autoComplete="off"
            enterKeyHint={i===answers.length-1?'done':'next'} onKeyDown={e=>{
              if (e.key==='Enter' && i<answers.length-1 && !e.nativeEvent.isComposing) {
                e.preventDefault();
                e.currentTarget.form?.querySelectorAll('input')[i+1]?.focus();
              }
            }}
            onChange={e=>{
              const next=answers.map((a,k)=>k===i?e.target.value:a);
              setAnswers(next);
              room.edit(next);
            }}/>
        </label>)}
      </div>
      {disabled ? <p role="status">{game.phase==='collect'?'Collecting answers…':'Sheet locked. Waiting for the other players…'}</p> :
        <><button className="np-primary" disabled={!answers.every(a=>a.trim())}>Submit answers</button>
        <p>Start each answer with {letter}. {game.players.length>1 && game.rules.race ? 'The first submission stops everyone.' : 'The timer saves unfinished sheets.'}</p></>}
    </form>
  </>;
}

function Review({game,index,room}:Session) {
  const who=target(game,index);
  const sheet=game.sheets[who];
  const [points,adjust]=useState(sheet.points);
  const [sent,send]=useState(false);
  if (sent || game.reviewed[index]) return <div className="np-stack">
    <h2>Scores submitted</h2>
    <p role="status">{game.reviewed.filter(Boolean).length} of {game.players.length} sheets checked</p>
    {index===0 && <details><summary>Someone left?</summary>
      <p>Use the suggested points for any remaining sheets.</p>
      <button onClick={room.finishReview}>Finish scoring</button>
    </details>}
  </div>;
  return <div className="np-stack">
    <h2>{who===index?'Check your sheet':'Score '+game.players[who].name+'’s sheet'}</h2>
    <p>10 for unique answers, 5 for matches and 0 for misses. Adjust any that don’t fit.</p>
    <div>{game.rules.categories.map((category,i)=>{
      const word=sheet.answers[i];
      const others=game.players.filter((_,k)=>k!==who && word && normalize(game.sheets[k].answers[i])===normalize(word));
      return <div key={category} className="np-grade">
        <div><small>{category}</small><strong>{word || '—'}</strong>
          {word && !normalize(word).startsWith(game.letters.slice(-1).toLowerCase()) ?
            <small>Different starting letter</small> : !!others.length && <small>Also written by {others.map(p=>p.name).join(', ')}</small>}
        </div>
        {word ? <div className="np-options" role="group" aria-label={category}>
          {[0,5,10].map(n=><button aria-pressed={points[i]===n} key={n} onClick={()=>adjust(points.map((v,k)=>k===i?n:v))}>{n}</button>)}
        </div> : <strong>0</strong>}
      </div>;
    })}</div>
    {game.players.length>1 && <details><summary>Compare all answers</summary><Answers game={game}/></details>}
    <button className="np-primary" onClick={()=>{send(true);room.score(points);}}>Submit score · {sum(points)} points</button>
  </div>;
}

function Answers({game}:{game:Match}) {
  return <div className="np-compare">
    {game.rules.categories.map((c,k)=><div key={c}><strong>{c}</strong>
      {game.players.map((p,i)=><p key={p.id}>{p.name} · {game.sheets[i].answers[k] || '—'} ({game.sheets[i].points[k]})</p>)}
    </div>)}
  </div>;
}

function Scores({game,index,room,ready}:Session & {ready:boolean}) {
  const final=game.turn===game.rules.rounds;
  const ranking=game.players.map((p,i)=>({...p,total:game.totals[i],added:sum(game.sheets[i].points)})).sort((a,b)=>b.total-a.total);
  const winners=ranking.filter(p=>p.total===ranking[0].total);
  const title=ranking.length===1?'Your score':winners.length>1?'Shared victory!':winners[0].name+' wins!';
  return <div className="np-stack">
    <h1>{final?title:'Standings'}</h1>
    <ol className="np-ranking">{ranking.map(p=><li key={p.id}>
      <b>{ranking.findIndex(s=>s.total===p.total)+1}</b><strong>{p.name}</strong><span>+{p.added}</span><strong>{p.total} pts</strong>
    </li>)}</ol>
    <details><summary>Round {game.turn} answers</summary><Answers game={game}/></details>
    {game.players.length>1 && <p role="status">{ready ? game.ready.filter(Boolean).length+' of '+game.players.length+' ready' : 'Waiting for everyone to reconnect.'}</p>}
    <button className="np-primary" disabled={!ready || game.ready[index]} onClick={room.start}>
      {game.ready[index]?'Waiting for friends…':final?'Play again':'Start next round'}
    </button>
  </div>;
}

export function Play({ticket,leave,tone}: {ticket:Ticket;leave:(message?:string)=>void;tone?:(hz:number)=>void}) {
  const [view,show]=useState<View & {instance:Room}>();
  const [confirm,setConfirm]=useState(false);
  const {host,solo,me,code}=ticket;
  const fail=useEffectEvent((message:string)=>leave(message));
  const phase=view?.game.phase;
  const playSound=useEffectEvent(()=>{if(phase==='write' || phase==='scores')tone?.(phase==='write'?740:980);});
  useEffect(()=>{
    let live=true;
    const instance=createRoom(ticket,state=>{
      queueMicrotask(()=>{if(live) show({...state,instance});});
    },message=>fail(message));
    if (solo) instance.start();
    return ()=>{live=false;instance.close();};
  },[ticket,solo]);
  useEffect(()=>{
    playSound();
    if(phase && phase!=='collect') window.scrollTo({top:0,behavior:'instant'});
  },[phase]);
  if(!view || (!view.connected && !view.game.version)) return <section className="np-page">
    <p role="status">{host?'Preparing your room…':'Joining room…'}</p><button onClick={()=>leave()}>Cancel</button>
  </section>;
  const {game,online,connected,instance}=view;
  const index=game.players.findIndex(p=>p.id===me.id);
  const ready=connected && (solo || (game.players.length>1 && game.players.every(p=>online.includes(p.id))));
  const props={game,index,room:instance};
  return <section className="np-page">
    {!solo && !connected && <p role="alert">Reconnecting…</p>}
    {!solo && <div className="np-players">{game.players.map((p,i)=>
      <span key={p.id} data-away={!online.includes(p.id)}><b>{p.name.slice(0,1).toUpperCase()}</b>
        {p.name}{p.id===me.id?' (you)':''}{i===0?' · Host':''}{!online.includes(p.id)?' · Away':''}</span>)}</div>}
    {phase==='lobby' && <>
      <h1>Game room</h1>
      <Invite code={code}/>
      <p>{game.rules.rounds} {game.rules.rounds===1?'round':'rounds'} · {game.rules.seconds}s · {game.rules.race?'First finish':'Full timer'} · {game.rules.self?'Score yourself':'Score each other'}</p>
      <p>{game.rules.categories.join(' · ')}</p>
      <p role="status">{host?'Share this code with up to seven friends.':'Waiting for the host to start.'} Keep this tab open.</p>
      {host && <button className="np-primary" disabled={!ready} onClick={instance.start}>Start game</button>}
    </>}
    {(phase==='write'||phase==='collect') && <Board {...props} locked={view.locked} tone={tone}/>}
    {(phase==='scores'||phase==='review') && <span className="np-kicker">Round {game.turn} of {game.rules.rounds} · Letter {game.letters.slice(-1)}</span>}
    {phase==='review' && <Review {...props}/>}
    {phase==='scores' && <Scores {...props} ready={ready}/>}
    {host && !solo && connected && phase!=='lobby' && (!ready || (phase==='scores' && game.turn===game.rules.rounds)) &&
      <details><summary>Return to lobby</summary>
        <p>Keep your room code and connected friends. This clears the current scores.</p>
        <button onClick={instance.reopen}>Reset room</button>
      </details>}
    {confirm ? <div className="np-actions">
      <button onClick={()=>setConfirm(false)}>Stay</button>
      <button onClick={()=>leave()}>{host && !solo?'Close room for everyone':'Leave now'}</button>
    </div> : <button className="np-link" onClick={()=>setConfirm(true)}>{solo?'End practice':'Leave game'}</button>}
  </section>;
}
