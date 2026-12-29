'use client';

import { useEffect, useRef, useState } from 'react';
import { answerFor, newRound, verdict } from '@/lib/word-together';
import { Party, PartySetup } from './lobby';
import type { Invite } from './party';
import { WordCover } from '../arcade-art';
import { GuessBook, Legend } from './guess-book';

type Stage = 'setup' | 'first' | 'pass' | 'second' | 'result';

function score(value: number) {
  return value === 0 ? 'Unsolved' : value === 1 ? '1 guess' : value + ' guesses';
}

export function Match() {
  const [stage, setStage] = useState<Stage>('setup');
  const [separate, setSeparate] = useState(false);
  const [code, setCode] = useState('');
  const [party, setParty] = useState<Invite | null>(null);
  const [first, setFirst] = useState(0);
  const [second, setSecond] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const playing = stage === 'first' || stage === 'second';

  useEffect(() => {
    if (stage !== 'setup') heading.current?.focus({preventScroll:true});
  }, [stage]);

  function start(id: string) {
    setCode(id);
    setFirst(0);
    setSecond(0);
    setStage('first');
  }

  function finish(result: number) {
    if (stage === 'first') setFirst(result);
    else setSecond(result);
    setStage(stage === 'second' ? 'result' : 'pass');
  }

  if (party) return <Party invite={party} leave={() => setParty(null)}/>;
  return <section className={playing ? 'wt-play' : 'wt-panel'}>
    {stage === 'setup' && <div className="wt-art"><WordCover/></div>}
    <h1 ref={heading} tabIndex={-1}>Wordle Together</h1>
    {stage === 'setup' && <>
      <p>One five-letter word. Six guesses each.<br/>Whoever solves it in fewer guesses wins.</p>
      <div className="wt-switch" role="group" aria-label="How to play">
        <button type="button" aria-pressed={!separate} onClick={() => setSeparate(false)}>One device</button>
        <button type="button" aria-pressed={separate} onClick={() => setSeparate(true)}>Two devices</button>
      </div>
      {separate ? <PartySetup open={setParty}/> : <>
        <p>Player 1 goes first. We’ll hide their guesses before you pass the device to Player 2.</p>
        <button className="wt-primary" onClick={() => start(newRound(code))}>Start for Player 1</button>
      </>}
    </>}

    {playing && <GuessBook key={stage} answer={answerFor(code)}
      player={stage === 'first' ? 'Player 1' : 'Player 2'} finish={finish}/>}

    {stage === 'pass' && <>
      <div className="wt-seal" aria-hidden="true">♥</div>
      <h2>Pass to Player 2</h2>
      <p>Player 1’s guesses are hidden. Take your time with the same word.</p>
      <button className="wt-primary" onClick={() => setStage('second')}>Start for Player 2</button>
    </>}

    {stage === 'result' && <>
      <h2>{verdict(first, second)}</h2>
      <div className="wt-answer">{answerFor(code)}</div>
      <div className="wt-scores">
        <p>Player 1<strong>{score(first)}</strong></p>
        <p>Player 2<strong>{score(second)}</strong></p>
      </div>
      <button className="wt-primary" onClick={() => start(newRound(code))}>Play again</button>
      <button className="wt-link" onClick={() => setStage('setup')}>Change setup</button>
    </>}
    {stage === 'setup' && <Legend/>}
  </section>;
}
