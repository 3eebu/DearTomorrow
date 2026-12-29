'use client';

import {memo,useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {boardHeight,boardWidth,fruits,last,swapGoal} from '@/lib/watermelon';
import {portraits} from './fruit-art';
import {createGame,initialStatus} from './orchard-canvas';

function Portrait({level}:{level:number}){
  return <span className="wm-fruit" role="img" aria-label={fruits[level].name} title={fruits[level].name}
    style={{backgroundImage:'url("'+portraits[level]+'")'}}/>;
}

// Soft, squared-off digits. Outline the whole number before filling the strokes.
const digits=[
  'M10 7H34Q37 7 37 11V35Q37 39 34 39H10Q7 39 7 35V11Q7 7 10 7Z',
  'M15 7H23V39',
  'M7 12V7H37V23H7V39H37',
  'M7 10V7H37V39H7V36M18 23H37',
  'M7 7V25H37M32 7V39',
  'M37 7H7V23H37V39H7V36',
  'M37 7H11Q7 7 7 11V36Q7 39 11 39H37V23H7',
  'M7 13V7H37L17 39',
  'M10 7H34Q37 7 37 11V35Q37 39 34 39H10Q7 39 7 35V11Q7 7 10 7ZM7 23H37',
  'M7 39H34Q37 39 37 36V10Q37 7 34 7H7V23H37',
];
function Score({value}:{value:number}){
  const number=String(value);
  return <div className="wm-score">
    <span className="wm-sr">Score <span data-score>{value.toLocaleString('en')}</span></span>
    <svg aria-hidden="true" viewBox={`0 0 ${number.length*48} 46`} fill="none"
      strokeLinejoin="round" strokeLinecap="round">
      {[14,7].map((weight,i)=><g key={weight} stroke={i?'#ffe920':'#09bafa'} strokeWidth={weight}>
        {Array.from(number,(digit,j)=><path key={j} transform={`translate(${48*j} 0)`} d={digits[Number(digit)]}/>)}
      </g>)}
    </svg>
  </div>;
}

const Wheel=memo(function Wheel({best}:{best:number}){
  return <div className="wm-wheel">
    <svg viewBox="0 0 356 366" aria-hidden="true">
      <defs>
        <linearGradient id="wm-blush" x2="1" y2=".55">
          <stop stopColor="#ffda74"/><stop offset=".6" stopColor="#f3bd8c"/><stop offset="1" stopColor="#f5c798"/>
        </linearGradient>
      </defs>
      <circle cx="178" cy="185" r="147" fill="none" stroke="url(#wm-blush)" strokeWidth="58"/>
      <path fill="#ffcf6a" d="M138 14l-2 -13 46 37 -34 49 -4 -20 -16 5Z"/>
    </svg>
    <ol aria-label="Merge order">
      {fruits.map((fruit,i)=>{
        const radians=(i+1)*Math.PI/6;
        return <li key={fruit.name} style={{left:(50+41.1*Math.sin(radians)).toFixed(3)+'%',
          top:(50.6-39.6*Math.cos(radians)).toFixed(3)+'%'}}><Portrait level={i}/></li>;
      })}
    </ol>
    <div className="wm-best">Best<strong data-best>{best.toLocaleString('en')}</strong></div>
  </div>;
});

const FruitKey=memo(function FruitKey(){
  return <section className="wm-key" aria-labelledby="wm-key-label">
    <h2 id="wm-key-label">Fruits</h2>
    <ul>{[0,2,1,4,5,6,3,7,8,9,10].map(i=><li key={fruits[i].name}>
      <span aria-hidden="true"><Portrait level={i}/></span>{fruits[i].name}
    </li>)}</ul>
  </section>;
});

const Backdrop=memo(function Backdrop(){
  return <div className="wm-backdrop" aria-hidden="true">
    {[5,9,0,6,1,8,7,10].map(i=><Portrait key={i} level={i}/>)}
  </div>;
});

export function WatermelonGame({initialTogether}:{initialTogether:boolean}){
  const canvas=useRef<HTMLCanvasElement>(null);
  const action=useRef<HTMLButtonElement>(null);
  const game=useRef<ReturnType<typeof createGame>|null>(null);
  const [status,setStatus]=useState(initialStatus);
  const [together,setTogether]=useState(initialTogether);
  const {score,best,ready,current,next,panel,charge,drops,merges,warning,watermelons}=status;
  const playing=panel==='playing',paused=panel==='paused';
  const turn=together?'Player '+(1+drops%2)+'’s turn':'';
  const swapNote=charge<swapGoal?charge+' / '+swapGoal:current===next?'Same fruit':'Ready';
  useEffect(()=>{
    const controller=createGame(canvas.current!,setStatus);
    game.current=controller;
    return ()=>{controller.destroy();game.current=null;};
  },[]);
  useEffect(()=>{
    if(!playing)action.current?.focus({preventScroll:true});
  },[playing]);
  function returnToGame(restart=false){
    if(restart)game.current?.restart();
    else game.current?.resume();
    canvas.current?.focus({preventScroll:true});
  }

  return <main className="wm">
    <h1 className="wm-sr">Watermelon Game</h1>
    <Backdrop/>
    <div className="wm-layout">
      <section aria-label="Watermelon Game" className="wm-board">
        <Score value={score}/>
        <div className="wm-next">Next <Portrait level={next}/></div>
        <span className="wm-arcade" aria-hidden="true">Hadu&apos;s<br/>Arcade</span>
        <canvas ref={canvas} width={boardWidth*2} height={boardHeight*2} tabIndex={playing?0:-1}
          role="button" aria-label={'Drop '+fruits[current].name} aria-describedby="wm-how">
          Use the arrow keys to aim and Space to drop a fruit.
        </canvas>
        {playing&&warning&&<div role="alert" className="wm-warning">Clear the line!</div>}
        {!playing&&<div className="wm-overlay">
          <div className="wm-panel" role="group" aria-label={paused?'Pause menu':'Round results'}>
            <Portrait level={paused?7:last}/>
            <h2>{paused?'Paused':'Game over'}</h2>
            <p>{score.toLocaleString('en')} points · {merges} {merges===1?'merge':'merges'}</p>
            {watermelons>0&&<p>Watermelons grown · {watermelons}</p>}
            <button className="wm-primary" type="button" ref={action} onClick={()=>returnToGame(!paused)}>
              {paused?'Resume':'Play again'}
            </button>
            {paused&&<button type="button" className="wm-restart" onClick={()=>returnToGame(true)}>Start over</button>}
          </div>
        </div>}
        <div className="wm-sr" role="status">{turn} {score} points. Next fruit is {fruits[next].name}.</div>
      </section>
      <section className="wm-left" aria-labelledby="wm-rules">
        <Wheel best={best}/>
        <h2 id="wm-rules">Game Rules</h2>
        <div className="wm-panel">
          <p id="wm-how"><span className="wm-mouse">Click to drop or use ← → and Space.</span>
            <span className="wm-touch">Drag to aim, release to drop.</span></p>
          <p>Merge identical fruits to grow a watermelon. Keep the pile below the warning line.</p>
          <p>Five merges refill your swap.</p>
        </div>
      </section>
      <FruitKey/>
      <div className="wm-actions">
        <div className="wm-mode" role="group" aria-label="Play mode">
          <button type="button" aria-pressed={!together} onClick={()=>setTogether(false)}>Solo</button>
          <button type="button" aria-pressed={together} onClick={()=>setTogether(true)}>Take turns</button>
        </div>
        <button type="button" className="wm-swap" aria-label="Swap fruit" aria-describedby="swap-note"
          disabled={!playing||!ready||charge<swapGoal||current===next}
          onClick={()=>{game.current?.swap();canvas.current?.focus({preventScroll:true});}}>
          Swap <small id="swap-note">{swapNote}</small>
        </button>
        <button className="wm-pause" type="button" aria-label={paused?'Resume game':'Pause game'}
          disabled={panel==='over'} onClick={()=>paused?returnToGame():game.current?.pause()}>
          <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            {paused?<path d="M4 2L17 10 4 18Z"/>:<path d="M4 3h4v14H4zm8 0h4v14h-4z"/>}
          </svg>
        </button>
        <div className="wm-hint">
          {turn&&<strong>{turn}</strong>}
          <Link href="/games" aria-label="Back to Hadu's Arcade">← Hadu&apos;s Arcade</Link>
        </div>
      </div>
    </div>
  </main>;
}
