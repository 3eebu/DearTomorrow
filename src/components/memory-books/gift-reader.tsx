'use client';

import { useRef, useState } from 'react';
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
    {book ? <BookReader book={book} startWrapped exitLabel="Close gift" onExit={()=>setBook(undefined)}/> :
      <main className={s.receive}>
        <div className={s.parcel} aria-hidden><GiftPaper gift={defaultGift}/></div>
        <section>
          <small>ADVENTURE BOOK</small>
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
          <Link href="/memory-books">Go to the library</Link>
        </section>
      </main>}
  </div>;
}
