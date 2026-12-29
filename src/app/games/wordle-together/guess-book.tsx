import { useEffect, useEffectEvent, useState } from 'react';
import { grade, keyboardMarks, limit, type Mark } from '@/lib/word-together';
import { guesses } from './words';

const keys = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const clues = {exact:'Right spot', near:'Move it', absent:'Missing'};
const symbols = {exact:'✓', near:'↔', absent:'×'};

export function Legend() {
  return <div className="wt-legend">
    {(['exact','near','absent'] as const).map(mark =>
      <span key={mark}><b data-mark={mark}>{symbols[mark]}</b>{clues[mark]}</span>)}
  </div>;
}

function Word({word, marks}: {word: string; marks?: Mark[]}) {
  return <div className="wt-row">
    {Array.from(word.padEnd(5), (letter,i) => {
      const mark = marks?.[i];
      return <span key={i} data-mark={mark}>
        {letter}
        {mark && <small aria-hidden="true">{symbols[mark]}</small>}
      </span>;
    })}
  </div>;
}

type Props = {player: string; answer: string; finish: (result: number) => void};

export function GuessBook({player, answer, finish}: Props) {
  const [history, setHistory] = useState<string[]>([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const marks = keyboardMarks(history, answer);
  const last = history.at(-1);

  function input(key: string) {
    setError('');
    if (key === 'Backspace') {
      setDraft(draft.slice(0,-1));
    } else if (key === 'Enter') {
      if (draft.length !== 5) return setError('Enter five letters.');
      if (!guesses.has(draft)) return setError('Try another English word.');
      if (history.includes(draft)) return setError('You already tried that word.');
      if (draft === answer) return finish(history.length + 1);
      if (history.length + 1 === limit) return finish(0);
      setHistory([...history, draft]);
      setDraft('');
    } else if (draft.length < 5) setDraft(draft + key);
  }

  const type = useEffectEvent((event: KeyboardEvent) => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
    const {key, target} = event;
    if (key === 'Enter' && target instanceof Element && target.closest('button,a')) return;
    if (key !== 'Enter' && key !== 'Backspace' && !/^[a-z]$/i.test(key)) return;
    event.preventDefault();
    if (!event.repeat || key === 'Backspace') input(key.length === 1 ? key.toLowerCase() : key);
  });
  useEffect(() => {
    const handle = (event: KeyboardEvent) => type(event);
    window.addEventListener('keydown',handle);
    return () => window.removeEventListener('keydown',handle);
  }, []);

  return <>
    <div className="wt-player"><strong>{player}</strong><span>Guess {history.length + 1} of {limit}</span></div>
    <div className="wt-book" aria-label="Your guesses">
      {history.map(word => <Word key={word} word={word} marks={grade(word,answer)}/>)}
      <Word word={draft}/>
    </div>
    <div className="wt-note" role="status">
      {error || (history.length ? '' : 'Guess a five-letter word.')}
      <span className="wt-sr">{player}. {draft || (last && grade(last,answer).map((mark,i) => last[i] + ' ' + clues[mark]).join(', '))}</span>
    </div>
    <Legend/>
    <div className="wt-keys" role="group" aria-label="Letter keys"
      onMouseDown={event => event.preventDefault()}>
      {keys.map((row,index) => <div key={row}>
        {index === 2 && <button className="wt-enter" onClick={() => input('Enter')}>Guess</button>}
        {Array.from(row, letter => <button key={letter} data-mark={marks[letter]}
          aria-label={marks[letter] ? letter + ', ' + clues[marks[letter]] : letter}
          onClick={() => input(letter)}>{letter}</button>)}
        {index === 2 && <button className="wt-delete" aria-label="Backspace" onClick={() => input('Backspace')}>⌫</button>}
      </div>)}
    </div>
  </>;
}
