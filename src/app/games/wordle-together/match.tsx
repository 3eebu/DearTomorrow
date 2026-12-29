'use client';

import { useEffect, useRef, useState } from 'react';
import { answerFor, newRound, verdict } from '@/lib/word-together';
import { WordCover } from '../arcade-art';
import { GuessBook, Legend } from './guess-book';

type Stage = 'setup' | 'first' | 'pass' | 'second' | 'result';

function Copy({text, label}: {text: string; label: string}) {
  const [message, setMessage] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setMessage('Copied!');
    } catch {
      setMessage('Select the text above to copy it.');
    }
  }
  return <button type="button" className="wt-link" onClick={copy} aria-live="polite">{message || label}</button>;
}

function score(value: number) {
  return value === 0 ? 'Unsolved' : value === 1 ? '1 guess' : value + ' guesses';
}

export function Match() {
  const [stage, setStage] = useState<Stage>('setup');
  const [separate, setSeparate] = useState(false);
  const [code, setCode] = useState('');
  const [entry, setEntry] = useState('');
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
    setEntry('');
    setStage('first');
  }

  function finish(result: number) {
    if (stage === 'first') setFirst(result);
    else setSecond(result);
    setStage(separate || stage === 'second' ? 'result' : 'pass');
  }

  const resultText = 'Wordle Together · Round ' + code + ' · ' + score(first);
  return <section className={playing ? 'wt-play' : 'wt-panel'}>
    {stage === 'setup' && <div className="wt-art"><WordCover/></div>}
    <h1 ref={heading} tabIndex={-1}>Wordle Together</h1>
    {stage === 'setup' && <>
      <p>One five-letter word. Six guesses each.<br/>Whoever solves it in fewer guesses wins.</p>
      <div className="wt-switch" role="group" aria-label="How to play">
        <button type="button" aria-pressed={!separate} onClick={() => setSeparate(false)}>One device</button>
        <button type="button" aria-pressed={separate} onClick={() => {
          if (!code) setCode(newRound());
          setSeparate(true);
        }}>Two devices</button>
      </div>
      {separate ? <>
        <p>Share this code or enter your partner’s. Play independently and share your scores at the end.</p>
        <div className="wt-code"><strong>{code}</strong><Copy key={code} text={code} label="Copy code"/></div>
        <button className="wt-primary" onClick={() => start(code)}>Play this round</button>
        <form className="wt-join" onSubmit={event => {event.preventDefault(); start(entry);}}>
          <input aria-label="Partner’s six-digit code" inputMode="numeric" autoComplete="off"
            placeholder="Partner’s code" maxLength={6} pattern="[0-9]{6}" required value={entry}
            onChange={event => setEntry(event.target.value.replace(/[^0-9]/g,''))}/>
          <button disabled={entry.length !== 6}>Join round</button>
        </form>
      </> : <>
        <p>Player 1 goes first. We’ll hide their guesses before you pass the device to Player 2.</p>
        <button className="wt-primary" onClick={() => start(newRound(code))}>Start for Player 1</button>
      </>}
    </>}

    {playing && <GuessBook key={stage} answer={answerFor(code)}
      player={separate ? 'Round ' + code : stage === 'first' ? 'Player 1' : 'Player 2'} finish={finish}/>}

    {stage === 'pass' && <>
      <div className="wt-seal" aria-hidden="true">♥</div>
      <h2>Pass to Player 2</h2>
      <p>Player 1’s guesses are hidden. Take your time with the same word.</p>
      <button className="wt-primary" onClick={() => setStage('second')}>Start for Player 2</button>
    </>}

    {stage === 'result' && <>
      <h2>{separate ? first ? 'You solved it!' : 'Out of guesses' : verdict(first, second)}</h2>
      <div className="wt-answer">{answerFor(code)}</div>
      {separate ? <>
        <p>{resultText}</p>
        <Copy text={resultText} label="Copy result without the word"/>
      </> : <div className="wt-scores">
        <p>Player 1<strong>{score(first)}</strong></p>
        <p>Player 2<strong>{score(second)}</strong></p>
      </div>}
      {!separate && <button className="wt-primary" onClick={() => start(newRound(code))}>Play again</button>}
    </>}
    {stage !== 'setup' && !playing && stage !== 'pass' &&
      <button className={separate ? 'wt-primary' : 'wt-link'} onClick={() => {
        setCode(newRound(code));
        setStage('setup');
      }}>{separate ? 'New round' : 'Change setup'}</button>}
    {stage === 'setup' && <Legend/>}
  </section>;
}
