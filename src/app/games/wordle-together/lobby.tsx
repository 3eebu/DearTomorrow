import { useEffect, useRef, useState } from 'react';
import { answerFor, verdict } from '@/lib/word-together';
import { partyCode, readCode, result } from '@/lib/word-party';
import { GuessBook } from './guess-book';
import type { connect, Invite, View } from './party';

export function PartySetup({open}: {open: (invite: Invite) => void}) {
  const [joining,setJoining] = useState(false);
  const [entry,setEntry] = useState('');
  const code = readCode(entry);
  if (joining) return <>
    <form className="wt-join" onSubmit={event => {
      event.preventDefault();
      if (code) open({code,host:false});
    }}>
      <input aria-label="Enter code" placeholder="Enter code" autoFocus autoComplete="off"
        autoCapitalize="characters" spellCheck={false} maxLength={12} value={entry}
        onChange={event => setEntry(event.target.value.toUpperCase())}/>
      <button disabled={!code}>Join party</button>
    </form>
    <p>{entry && !code ? 'Check the eight characters in your code.' : 'Enter the code from your host.'}</p>
    <button className="wt-link" onClick={() => setJoining(false)}>Back</button>
  </>;
  return <>
    <p>Play side by side. Your opponent sees only the colours of each submitted guess.</p>
    <div className="wt-actions">
      <button className="wt-primary" onClick={() => open({code:partyCode(),host:true})}>Generate code</button>
      <button className="wt-secondary" onClick={() => setJoining(true)}>Join party</button>
    </div>
  </>;
}

function Copy({code}: {code: string}) {
  const [message,setMessage] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setMessage('Copied!');
    } catch {
      setMessage('Select the code to copy it');
    }
  }
  return <button type="button" className="wt-link" onClick={copy} aria-live="polite">{message || 'Copy code'}</button>;
}

function Player({host,you,here}: {host: boolean; you: boolean; here: boolean}) {
  return <div className="wt-seat" data-present={here}>
    <b aria-hidden="true">{here ? host ? 'A' : 'B' : '+'}</b>
    <strong>{you ? 'You' : here ? 'Opponent' : 'Open seat'}</strong>
    <span>{host ? 'Host' : here ? 'Joined' : 'Waiting'}</span>
  </div>;
}

export function Party({invite,leave}: {invite: Invite; leave: () => void}) {
  const {host,code} = invite;
  const room = useRef<ReturnType<typeof connect> | null>(null);
  const [view,setView] = useState<View>({online:false,paired:false,round:'',opponent:[]});
  const [error,setError] = useState('');
  const [mine,setMine] = useState<{round: string; rows: string[]}>({round:'',rows:[]});
  const heading = useRef<HTMLHeadingElement>(null);
  const {online,paired,round,opponent} = view;
  const own = mine.round === round ? result(mine.rows) : null;
  const other = result(opponent);
  const complete = own !== null && other !== null;

  useEffect(() => {
    let active = true;
    import('./party').then(({connect}) => {
      if (active) room.current = connect(invite,setView,setError);
    }).catch(() => { if (active) setError('Online play is unavailable. Please try again later.'); });
    return () => {
      active = false;
      room.current?.close();
    };
  },[invite]);

  useEffect(() => { heading.current?.focus(); },[round]);

  return <section className={round ? 'wt-play wt-duel' : 'wt-panel wt-lobby'}>
    <h1 tabIndex={-1} ref={heading}>Wordle Together</h1>
    {error ? <p role="alert">{error}</p> : !round ? <>
      <h2>Party lobby</h2>
      {!online || (!host && !paired) ? <p role="status">{host ? 'Connecting to your party…' : 'Looking for your host…'}</p> : <>
        <div className="wt-ticket">
          <p>Party code</p>
          <div className="wt-code"><strong>{code}</strong><Copy code={code}/></div>
          <div className="wt-seats">
            <Player host you={host} here={host || paired}/>
            <span aria-hidden="true">vs</span>
            <Player host={false} you={!host} here={!host || paired}/>
          </div>
        </div>
        <p role="status">{!paired ? 'Share the code with your opponent and keep this tab open.'
          : host ? 'Both players are here. Ready to play?' : 'Waiting for the host to start the game.'}</p>
        {host && <button className="wt-primary" disabled={!paired} onClick={() => room.current?.start()}>Start game</button>}
      </>}
    </> : <>
      <GuessBook key={round} answer={answerFor(round)} player="You" opponent={opponent}
        submit={rows => {
          setMine({round,rows});
          room.current?.submit(round,rows);
        }}/>
      {!paired && <p role="status">{view.left ? 'Opponent left the party.' :
        online ? 'Opponent disconnected. Waiting for them to return…' : 'Reconnecting…'}</p>}
      {complete ? <div className="wt-summary" role="status">
        <h2>{verdict(own,other,true)}</h2>
        <div className="wt-answer">{answerFor(round)}</div>
        {host ? <button className="wt-primary" disabled={!paired} onClick={() => room.current?.start()}>Play again</button>
          : <p>The host can start a rematch.</p>}
      </div> : own !== null && paired && <p className="wt-summary" role="status">Waiting for your opponent to finish…</p>}
    </>}
    <button className="wt-link" onClick={leave}>{error ? 'Back to setup' : 'Leave party'}</button>
  </section>;
}
