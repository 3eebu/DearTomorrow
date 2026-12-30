'use client';
import { useState } from 'react';
import { defaultGift, giftBows, giftPatterns, ribbonMaterials, type GiftDesign } from '@/lib/book-gift';
import type { MemoryBookDocument } from '@/lib/memory-books';
import { BookReader } from './book-reader';
import { GiftPaper } from './gift-presentation';
import making from './bookmaking.module.css';
import shared from './memory-books.module.css';
import s from './gift-file.module.css';
import { wrapBook } from '@/lib/wrapped-book';
export function GiftStudio({ book, onChange, onDone, status, exitLabel = '← Library' }: {
  book: MemoryBookDocument; onChange: (book: MemoryBookDocument) => void; onDone: () => void; status: string; exitLabel?: string;
}) {
  const [preview, setPreview] = useState(false);
  const [notice,setNotice] = useState('');
  const gift = book.gift ?? defaultGift;
  function update(values: Partial<GiftDesign>) { setNotice(''); onChange({ ...book, gift: { ...gift, ...values } }); }
  function download() {
    try {
      const file = new Blob([JSON.stringify(wrapBook(book))],{type:'application/octet-stream'});
      const link = document.createElement('a');
      link.href = URL.createObjectURL(file);
      link.download = (book.title.replace(/[^\p{L}\p{N} -]/gu,'').trim().slice(0,70) || 'For you') + '.dtgift';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      if (!book.gift) update({});
      setNotice('Send the downloaded file together with the opening link.');
    } catch (err) { setNotice(err instanceof Error ? err.message : 'Could not wrap this book.'); }
  }
  if (preview) return <BookReader book={{ ...book, gift }} startWrapped
    onExit={() => setPreview(false)} onEdit={() => setPreview(false)}
    exitLabel="← Gift Studio" editLabel="Edit wrapping ↗"/>;

  return <div className={making.workshop}>
    <header className={making.bar}>
      <button onClick={onDone}>{exitLabel}</button><h1>Wrap the book</h1><span role="status">{status}</span>
      <button onClick={() => { if (!book.gift) update({}); setPreview(true); }}>Preview opening ↗</button>
    </header>
    <div className={making.coverGrid}>
      <main className={making.preview}><div style={{ aspectRatio: book.widthMm / book.heightMm }}><GiftPaper gift={gift}/></div></main>
      <aside className={making.controls}>
        <label>Wrapping paper<input type="color" value={gift.color} onChange={event => update({ color: event.target.value })}/></label>
        <label>Paper pattern<select value={gift.pattern} onChange={event => update({ pattern: event.target.value as GiftDesign['pattern'] })}>
          {giftPatterns.map(option => <option key={option}>{option}</option>)}</select></label>
        <label>Ribbon colour<input type="color" value={gift.ribbon} onChange={event => update({ ribbon: event.target.value })}/></label>
        <label>Ribbon material<select value={gift.material} onChange={event => update({ material: event.target.value as GiftDesign['material'] })}>
          {ribbonMaterials.map(option => <option key={option}>{option}</option>)}</select></label>
        <label>Bow style<select value={gift.bow} onChange={event => update({ bow: event.target.value as GiftDesign['bow'] })}>
          {giftBows.map(option => <option key={option}>{option}</option>)}</select></label>
        {(['tag', 'to', 'from'] as const).map(key => <label key={key}>{{ tag: 'Gift tag', to: 'Recipient', from: 'Sender' }[key]}
          <input maxLength={key === 'tag' ? 60 : 80} value={gift[key]} onChange={event => update({ [key]: event.target.value })}/>
        </label>)}
        <label>Opening message<textarea maxLength={1000} value={gift.message} onChange={event => update({ message: event.target.value })}/></label>
        <section className={s.send}>
          <h2>Give them a copy</h2>
          <p>Send the .dtgift file and the <a target="_blank" rel="noopener" href="/memory-books/gift">opening link</a> together. The link alone opens an empty reader.</p>
          <p>Anyone with the file can read it and access the full media, including trimmed footage. Share it privately.</p>
          <button className={shared.primary} onClick={download}>Download wrapped book</button>
          <button onClick={async()=>{
            const url = new URL('/memory-books/gift',location.origin).href;
            try { await navigator.clipboard.writeText(url); setNotice('Opening link copied. Remember to attach the file.'); }
            catch { setNotice(url); }
          }}>Copy opening link</button>
          {notice && <p role="status" style={{overflowWrap:'anywhere'}}>{notice}</p>}
        </section>
      </aside>
    </div>
  </div>;
}
