import { useEffect, useEffectEvent, useMemo, useReducer } from 'react';
import { grade, keyboardMarks, limit, type Mark } from '@/lib/word-together';
import { colours, pattern, result } from '@/lib/word-party';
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

function Word({word, marks, active}: {word: string; marks?: Mark[]; active?: boolean}) {
  return <div className="wt-row" data-active={active}>
    {Array.from(word.padEnd(5), (letter,i) => {
      const mark = marks?.[i];
      return <span key={i} data-mark={mark}>
        {letter}
        {mark && <small aria-hidden="true">{symbols[mark]}</small>}
      </span>;
    })}
  </div>;
}

type Input = {history: string[]; draft: string; error: string};
type Props = {player: string; answer: string} & (
  {finish: (result: number) => void; opponent?: never; submit?: never} |
  {opponent: string[]; submit: (rows: string[]) => void; finish?: never}
);

function input(state: Input, {key,answer}: {key: string; answer: string}): Input {
  const {history,draft} = state;
  if (history.length === limit || history.at(-1) === answer) return state;
  if (key === 'Backspace') return {history,draft:draft.slice(0,-1),error:''};
  if (key !== 'Enter') return draft.length < 5 ? {history,draft:draft+key,error:''} : state;
  if (draft.length !== 5) return {...state,error:'Enter five letters.'};
  if (!guesses.has(draft)) return {...state,error:'Try another English word.'};
  if (history.includes(draft)) return {...state,error:'You already tried that word.'};
  return {history:[...history,draft],draft:'',error:''};
}

function progress(count: number, done: number | null) {
  if (done === null) return 'Guess ' + (count+1) + ' of ' + limit;
  return done ? 'Solved in ' + done : 'Unsolved';
}

function Opponent({rows}: {rows: string[]}) {
  return <section className="wt-opponent" aria-label="Opponent">
    <div className="wt-player"><strong>Opponent</strong><span aria-live="polite">{progress(rows.length,result(rows))}</span></div>
    <div className="wt-book">
      {Array.from({length:limit},(_,i) => {
        const marks = rows[i]?.split('').map(n => colours[Number(n)]);
        return <div key={i} className="wt-row" role="img" aria-label={marks?.map(mark => clues[mark]).join(', ') || 'Empty row'}>
          {Array.from({length:5},(_,j) => <span key={j} data-mark={marks?.[j]}/>)}
        </div>;
      })}
    </div>
  </section>;
}

export function GuessBook({player, answer, finish, opponent, submit}: Props) {
  // Apply every key to the previous queued state, including bursts before React paints.
  const [{history,draft,error},dispatch] = useReducer(input,{history:[],draft:'',error:''});
  const marks = useMemo(() => keyboardMarks(history,answer),[history,answer]);
  const last = history.at(-1);
  const done = last === answer ? history.length : history.length === limit ? 0 : null;
  const report = useEffectEvent(() => {
    if (submit) submit(history.map(word => pattern(grade(word,answer))));
    else if (done !== null) finish(done);
  });
  useEffect(() => { if (history.length) report(); }, [history]);

  function press(key: string) {
    dispatch({key,answer});
  }
  const type = useEffectEvent((event: KeyboardEvent) => {
    if (done !== null || event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
    const {key, target} = event;
    if (target instanceof Element && target.closest('input,textarea,select,[contenteditable=true]')) return;
    if (key === 'Enter' && target instanceof Element && target.closest('button,a')) return;
    if (key !== 'Enter' && key !== 'Backspace' && !/^[a-z]$/i.test(key)) return;
    event.preventDefault();
    if (!event.repeat || key === 'Backspace') press(key.length === 1 ? key.toLowerCase() : key);
  });
  useEffect(() => {
    const handle = (event: KeyboardEvent) => type(event);
    window.addEventListener('keydown',handle);
    return () => window.removeEventListener('keydown',handle);
  }, []);

  const own = <>
    <div className="wt-player"><strong>{player}</strong><span>{progress(history.length,done)}</span></div>
    <div className="wt-book" aria-label="Your guesses">
      {history.map(word => <Word key={word} word={word} marks={grade(word,answer)}/>)}
      {done === null && <Word word={draft} active/>}
      {opponent && Array.from({length:limit-history.length-1},(_,i) => <Word key={i} word=""/>)}
    </div>
  </>;

  return <>
    {opponent ? <div className="wt-boards">
      <section className="wt-own" aria-label="You">{own}</section>
      <Opponent rows={opponent}/>
    </div> : own}
    {done === null && <>
      <div className="wt-note" role="status">
        {error || (history.length ? '' : 'Guess a five-letter word.')}
        <span className="wt-sr">{player}. {draft || (last && grade(last,answer).map((mark,i) => last[i] + ' ' + clues[mark]).join(', '))}</span>
      </div>
      <Legend/>
      <div className="wt-keys" role="group" aria-label="Letter keys"
        onMouseDown={event => event.preventDefault()}>
        {keys.map((row,index) => <div key={row}>
          {index === 2 && <button className="wt-enter" onClick={() => press('Enter')}>Guess</button>}
          {Array.from(row, letter => <button key={letter} data-mark={marks[letter]}
            aria-label={marks[letter] ? letter + ', ' + clues[marks[letter]] : letter}
            onClick={() => press(letter)}>{letter}</button>)}
          {index === 2 && <button className="wt-delete" aria-label="Backspace" onClick={() => press('Backspace')}>⌫</button>}
        </div>)}
      </div>
    </>}
  </>;
}
