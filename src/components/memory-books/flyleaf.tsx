import type { MemoryBookDocument } from '@/lib/memory-books';
import s from './writing-desk.module.css';

export function Flyleaf({book,write}:{book:MemoryBookDocument;write?:(text:string)=>void}) {
  const words=book.title.trim().split(/\s+/);
  const accent=book.title.length<36?words.pop():undefined;
  const date=new Date(book.createdAt);
  return <div className={s.flyleaf}>
    <div className={s.inscription} data-long={book.title.length>35}>
      <div>{words.join(' ')}{accent && <> <em>{accent}</em></>}</div>
    </div>
    <div className={s.mountains} aria-hidden/>
    {write ? <textarea aria-label="Dedication" rows={2} maxLength={2000}
      value={book.dedication} placeholder="Add a dedication…" onChange={event=>write(event.target.value)}/>
      : <div className={s.dedication}>{book.dedication}</div>}
    <div className={s.date}>{Number.isFinite(date.getTime()) && date.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})}</div>
  </div>;
}
