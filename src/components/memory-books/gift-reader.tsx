'use client';

import { useEffect, useRef, useState } from 'react';
import { giftRequest } from '@/lib/gift-links';
import { GiftLinks } from './gift-links';
import Link from 'next/link';
import { LIMITS, type MemoryBookDocument } from '@/lib/memory-books';
import { unwrapBook } from '@/lib/wrapped-book';
import { BookReader } from './book-reader';
import { GiftPaper } from './gift-presentation';
import { defaultGift } from '@/lib/book-gift';
import shared from './memory-books.module.css';
import s from './gift-file.module.css';

export function GiftReader() {
  const [book,setBook] = useState<MemoryBookDocument>();
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const [token,setToken]=useState<string>();
  const [locked,setLocked]=useState(false);
  const [password,setPassword]=useState('');
  const [manage,setManage]=useState(false);
  const request=useRef<AbortController | null>(null);
  async function open(link:string,passcode='') {
    request.current?.abort();
    const controller=new AbortController();
    request.current=controller;
    setBusy(true);setError('');
    try {
      const value=await giftRequest<{locked?:boolean}>({action:'open',token:link,password:passcode},undefined,controller.signal);
      if (controller.signal.aborted) return;
      if (value.locked) setLocked(true);
      else { setBook(unwrapBook(value));setPassword(''); }
    } catch (err) {
      if (!controller.signal.aborted) setError(err instanceof Error?err.message:'Could not open this gift.');
    } finally { if (!controller.signal.aborted) setBusy(false); }
  }
  useEffect(()=>{
    function follow() {
      request.current?.abort();
      const link=new URLSearchParams(location.hash.slice(1)).get('gift')??'';
      setToken(link);setBook(undefined);setError('');setPassword('');setLocked(false);setBusy(false);
      if (link) void open(link);
    }
    follow();
    window.addEventListener('hashchange',follow);
    return ()=>{request.current?.abort();window.removeEventListener('hashchange',follow);};
  },[]);
  function close() {
    request.current?.abort();
    setBusy(false);
    if (token) history.replaceState(history.state,'',location.pathname);
    setToken('');setBook(undefined);setLocked(false);setError('');setPassword('');
  }
  async function read(file:File) {
    setBusy(true);
    setError('');
    try {
      if (file.size > LIMITS.projectBytes + 1024) throw Error('This gift exceeds the 30 MB book limit.');
      setBook(unwrapBook(JSON.parse(await file.text())));
    } catch (err) {
      setError(err instanceof Error && !(err instanceof SyntaxError) ? err.message : 'This file could not be opened. Choose the original .dtgift file.');
    } finally { setBusy(false); }
  }
  return <div className={shared.app}>
    {book ? <BookReader book={book} startWrapped exitLabel="Close gift" onExit={close}/> :
      <main className={s.receive}>
        <div className={s.parcel} aria-hidden><GiftPaper gift={defaultGift}/></div>
        <section>
          <small>ADVENTURE BOOK</small>
          {token===undefined || (token && busy && !locked) ? <h1 role="status">Opening your gift…</h1> :
            token ? <>
              <h1>{locked?'A gift for you':'Your gift couldn’t open'}</h1>
              {locked && <form className={s.unlock} onSubmit={ev=>{ev.preventDefault();void open(token,password);}}>
                <label>Gift password<input type="password" value={password} required maxLength={128}
                  autoComplete="off" onChange={ev=>setPassword(ev.target.value)}/></label>
                <button className={shared.primary} disabled={busy}>{busy?'Opening…':'Open gift'}</button>
              </form>}
              {error && <p role="alert">{error}</p>}
              {!locked && <button onClick={()=>open(token)}>Try again</button>}
              <button onClick={close}>Close gift</button>
            </> : <>
          <h1>Someone made you a book.</h1>
          <p>Choose the .dtgift file they sent you, then untie the ribbon.</p>
          <button className={shared.primary} disabled={busy} onClick={()=>input.current?.click()}>
            {busy ? 'Opening…' : 'Choose gift file'}
          </button>
          <input ref={input} hidden type="file" aria-label="Wrapped book" onChange={ev=>{
            const file=ev.target.files?.[0];
            ev.target.value='';
            if (file) void read(file);
          }}/>
          {error && <p role="alert">{error}</p>}
          <p>The file opens in this browser. Keep it to read again.</p>
          <button onClick={()=>setManage(!manage)} aria-expanded={manage}>Manage my gift links</button>
          {manage && <GiftLinks/>}
          </>}
          <Link href="/memory-books">Go to the library</Link>
        </section>
      </main>}
  </div>;
}
