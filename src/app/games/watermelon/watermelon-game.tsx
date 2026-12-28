'use client';

import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {fruits,swapGoal} from '@/lib/watermelon';
import {portraits} from './fruit-art';
import {createGame,initialStatus} from './orchard-canvas';

function Portrait({level}:{level:number}){
  return <span className="wm-fruit" role="img" aria-label={fruits[level].name} title={fruits[level].name}
    style={{backgroundImage:'url("'+portraits[level]+'")'}}/>;
}

export function WatermelonGame(){
  const canvas=useRef<HTMLCanvasElement>(null);
  const action=useRef<HTMLButtonElement>(null);
  const game=useRef<ReturnType<typeof createGame>|null>(null);
  const [status,setStatus]=useState(initialStatus);
  const [together,setTogether]=useState(false);
  const {score,best,ready,current,next,panel,charge,drops,merges,warning,watermelons}=status;
  const playing=panel==='playing',paused=panel==='paused';
  const turn=together?'Player '+(1+drops%2)+'’s turn':'';
  const swapNote=charge<swapGoal?charge+' / '+swapGoal+' merges':current===next?'Same fruit':'Ready';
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
    <div className="wm-layout">
      <div className="wm-title">
        <Link href="/games" aria-label="Back to Hadu's Arcade">← Hadu&apos;s Arcade</Link>
        <svg className="wm-slice" viewBox="0 0 132 66" aria-hidden="true">
          <g transform="rotate(-10 66 30)" strokeLinejoin="round">
            <path fill="#428862" stroke="#235b47" strokeWidth="3" d="M14 15H117C112 74 23 75 14 15Z"/>
            <path fill="#f6f6ac" d="M17 15H114C106 63 26 63 17 15Z"/>
            <path fill="#fc6965" stroke="#c9474b" strokeWidth="2" d="M20 15H111C105 55 30 56 20 15Z"/>
            <path stroke="#ffafa0" strokeWidth="3" d="M25 18H107"/>
            <path fill="#6f3036" d="M39 23q-2 9 3 6t-3 -6M52 24q-3 11 2 8t-2 -8M66 26q-5 9 0 9t0 -9M80 24q-6 7 -2 8t2 -8M92 23q-7 5 -3 6t3 -6"/>
          </g>
          <path fill="#fffdf0" d="M10 3Q10 13 18 14Q10 15 10 25Q9 15 1 14Q9 13 10 3M119 36Q119 44 128 45Q119 45 119 55Q118 45 111 45Q118 44 119 36"/>
        </svg>
        <h1>Watermelon <em>Game</em></h1>
      </div>
      <section className="wm-scores wm-card" aria-label="Scoreboard">
        <div className="wm-values">
          <div><span>Score</span><strong data-score>{score.toLocaleString('en')}</strong></div>
          <div title="Best score in this browser"><span>Best</span><strong data-best>{best.toLocaleString('en')}</strong></div>
        </div>
        <div className="wm-mode" role="group" aria-label="Play mode">
          <button type="button" aria-pressed={!together} onClick={()=>setTogether(false)}>Solo</button>
          <button type="button" aria-pressed={together} onClick={()=>setTogether(true)}>Take turns</button>
        </div>
      </section>
      <div className="wm-next wm-card">
        <div><span className="wm-label">Next</span><Portrait level={next}/></div>
        <div>
          <button type="button" className="wm-button" aria-label="Swap fruit" aria-describedby="swap-note"
            disabled={!playing||!ready||charge<swapGoal||current===next}
            onClick={()=>{game.current?.swap();canvas.current?.focus({preventScroll:true});}}>
            <span aria-hidden="true">⇄</span> Swap
          </button>
          <small id="swap-note">{swapNote}</small>
        </div>
      </div>
      <div className="wm-tools">
        <button className="wm-pause" type="button" aria-label={paused?'Resume game':'Pause game'}
          disabled={panel==='over'} onClick={()=>paused?returnToGame():game.current?.pause()}>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            {paused?<path d="M4 2L17 10 4 18Z"/>:<path d="M4 3h4v14H4zm8 0h4v14h-4z"/>}
          </svg>
        </button>
      </div>
      <section aria-label="Orchard basket" className="wm-play">
        <div className="wm-board">
          <div className="wm-glass" aria-hidden="true"/>
          <canvas ref={canvas} width="1080" height="1400" tabIndex={playing?0:-1}
            role="button" aria-label={'Drop '+fruits[current].name} aria-describedby="wm-how">
            Use the arrow keys to aim and Space to drop a fruit.
          </canvas>
          {playing&&warning&&<div role="alert" className="wm-warning">Clear the line!</div>}
          {!playing&&<div className="wm-overlay">
            <div className="wm-card" role="group" aria-label={paused?'Pause menu':'Round results'}>
              <Portrait level={paused?5:9}/>
              <h2>{paused?'Paused':'Basket full!'}</h2>
              <p>{score.toLocaleString('en')} points · {merges} {merges===1?'merge':'merges'}</p>
              {watermelons>0&&<p>Watermelons grown · {watermelons}</p>}
              <button className="wm-button" type="button" ref={action} onClick={()=>returnToGame(!paused)}>
                {paused?'Resume':'Play again'}
              </button>
              {paused&&<button type="button" className="wm-restart" onClick={()=>returnToGame(true)}>Start over</button>}
            </div>
          </div>}
        </div>
        <div className="wm-hint" id="wm-how">
          {turn&&<strong>{turn} · </strong>}
          <span className="wm-mouse">Click to drop<span className="wm-keys"> or use ← → and Space</span></span>
          <span className="wm-touch">Drag to aim, release to drop</span>
        </div>
        <div className="wm-sr" role="status">{turn} {score} points. Next fruit is {fruits[next].name}.</div>
      </section>
      <section className="wm-guide wm-card" aria-labelledby="wm-order">
        <h2 id="wm-order">Fruit order</h2>
        <ol>{fruits.map((fruit,i)=><li key={fruit.name}><Portrait level={i}/></li>)}</ol>
        <p>Match pairs to grow a watermelon. Keep the pile below the line.</p>
        <p>Five merges refill your swap.</p>
      </section>
    </div>
  </main>;
}
