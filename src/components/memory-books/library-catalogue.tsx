import { useState, type CSSProperties } from 'react';
import { StationeryDialog } from '@/components/stationery-dialog';
import type { BookShelfEntry } from '@/lib/book-shelf';
import { Cover } from './cover-renderer';
import { bookPlace, desk, moveBook, sample, spaces, type StudyState, type UpdateRoom } from './study/study-model';
import s from './library-catalogue.module.css';

export const initialFilters = { search:'', location:'', collection:'', sort:'recent', archive:false };
export type LibraryAction = 'read'|'studio'|'cover'|'organize'|'gift'|'archive'|'duplicate'|'export'|'delete';
type Props = {
  room:StudyState;
  updateRoom:UpdateRoom;
  books:BookShelfEntry[];
  filters:typeof initialFilters;
  filter:(filters:typeof initialFilters)=>void;
  action:(book:BookShelfEntry,action:LibraryAction)=>void;
  details:(book:BookShelfEntry,title:string,collection:string)=>void;
  enterRoom:(book?:BookShelfEntry)=>void;
  create:()=>void;
  example:()=>void;
  guide:()=>void;
  importBackup:()=>void;
  cloud:boolean;
  loaded:boolean;
  opening:boolean;
  loadMs?:number;
  issue:string;
  loadError:string;
  status:string;
};

const places=[desk,...spaces];
const edited=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric'});
function editedOn(value:string) {
  const date=new Date(value);
  return Number.isFinite(date.getTime()) ? ' · Edited '+edited.format(date) : '';
}

function match(value:string){
  return value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
}

type Dialog = {id:string;view:'options'|'move'|'details'};

export function LibraryCatalogue({room,updateRoom,books,filters,filter,action,details,enterRoom,create,example,guide,
  importBackup,cloud,loaded,opening,loadMs,issue,loadError,status}:Props) {
  const [dialog,setDialog]=useState<Dialog>();
  const [move,setMove]=useState<{message:string;before:StudyState;after:Partial<StudyState>}>();
  const selected=books.find(b=>b.id===dialog?.id);
  const {archive,search,collection,location,sort}=filters;
  const available=books.filter(b=>b.archived===archive);
  const collections=[...new Set(books.map(b=>b.bookmaking?.collection?.trim()).filter((v):v is string=>!!v))].sort();
  const words=match(search).split(/\s+/);
  const visible=available.filter(book=>{
    const place=bookPlace(room,book.id);
    const meta=book.bookmaking;
    if(location && place.id!==location)return false;
    if(collection && meta?.collection?.trim()!==collection)return false;
    const index=match([book.title,book.subtitle,book.cover.design?.spineTitle,room.spineTitles[book.id],meta?.collection,meta?.series,place.name].join(' '));
    return words.every(word=>index.includes(word));
  }).sort((a,b)=>{
    if(sort==='title')return a.title.localeCompare(b.title,undefined,{numeric:true});
    if(sort==='pages')return b.pageCount-a.pageCount;
    if(sort==='location')return bookPlace(room,a.id).name.localeCompare(bookPlace(room,b.id).name);
    if(sort==='created')return b.createdAt.localeCompare(a.createdAt);
    return b.updatedAt.localeCompare(a.updatedAt);
  });
  const filtered=!!(search || collection || location);
  const reset=()=>filter({...initialFilters,archive,sort});
  function run(book:BookShelfEntry,command:LibraryAction){
    setDialog(undefined);
    setMove(undefined);
    action(book,command);
  }
  function relocate(book:BookShelfEntry,where:string){
    const after={...moveBook(room,book.id,where),lastBook:where===desk.id?book.id:room.lastBook};
    const destination=places.find(p=>p.id===where);
    if(!destination)return;
    updateRoom(after);
    setMove({message:'“'+book.title+'” moved to '+destination.name.toLowerCase()+'.',before:room,after});
    setDialog(undefined);
  }
  // Only offer undo while the exact placement from our move is still current.
  // Another tab may have changed the room in the meantime.
  const canUndo=move && room.locations===move.after.locations && room.featured===move.after.featured;
  const first=loaded && !books.length;
  return <main className={s.catalogue} data-library-load-ms={loadMs}>
    <div className={s.top}>
      <button onClick={()=>enterRoom()}>← Return to study</button>
      <span role="status">{loadError?'Library unavailable':opening?'Opening…':status}</span>
    </div>
    {issue && <p role="alert">{issue}</p>}
    <div className={s.mast}>
      <div className={s.drawing} aria-hidden/>
      <div>
        <span className={s.kicker}>Adventure Book</span>
        <h1>My <em>books.</em></h1>
      </div>
      <button data-create-book className={s.primary} disabled={!loaded||opening} onClick={create}>＋ Create a book</button>
    </div>
    {loadError && <p role="alert">{loadError} Reload to retry. Your stored library has not been changed.</p>}
    {first && <section className={s.invitation}>
      <div><h2>Every story deserves a beginning.</h2>
        <p>Start with a photo, a sentence or a place you remember.</p>
        <button onClick={guide}>First book guide →</button>
      </div>
    </section>}
    {loaded && !first && <>
      <div className={s.tabs}>
        <button aria-pressed={!archive} onClick={()=>filter({...initialFilters,sort})}>All books <span>{books.filter(b=>!b.archived).length}</span></button>
        <button aria-pressed={archive} onClick={()=>filter({...initialFilters,sort,archive:true})}>Archived books <span>{books.filter(b=>b.archived).length}</span></button>
      </div>
      <div className={s.filters}>
        <label className={s.search}>
          <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
          <input type="search" value={search} aria-label="Search books" placeholder="Search your books" onChange={e=>filter({...filters,search:e.target.value})}/>
        </label>
        {!archive && <select aria-label="Filter by location" value={location} onChange={e=>filter({...filters,location:e.target.value})}>
          <option value="">All locations</option>
          {places.filter(p=>p.id===location || available.some(b=>bookPlace(room,b.id).id===p.id)).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
        </select>}
        {!!collections.length && <select aria-label="Collection" value={collection} onChange={e=>filter({...filters,collection:e.target.value})}>
          <option value="">All collections</option>
          {collections.map(name=><option key={name}>{name}</option>)}
        </select>}
        <select aria-label="Arrange by" value={sort} onChange={e=>filter({...filters,sort:e.target.value})}>
          <option value="recent">Recently edited</option><option value="created">Recently created</option>
          <option value="title">Title A–Z</option><option value="pages">Most pages</option><option value="location">Location</option>
        </select>
      </div>
      {filtered && <div className={s.results}><span role="status">{visible.length} of {available.length} books</span><button onClick={reset}>Clear filters</button></div>}
      {canUndo && <div className={s.moved}><span role="status">{move.message}</span>
        <button onClick={()=>{
          const {locations,featured,lastShelved,lastBook}=move.before;
          updateRoom({locations,featured,lastShelved,lastBook});setMove(undefined);
        }}>Undo move</button>
        <button aria-label="Dismiss move confirmation" onClick={()=>setMove(undefined)}>×</button>
      </div>}
      {!visible.length && <div className={s.empty}>
        <h2>{filtered?'No matching books':archive?'Your archive is empty.':'All your books are archived.'}</h2>
        {!filtered && <button onClick={()=>filter({...initialFilters,archive:!archive,sort})}>{archive?'Show my books':'View archive'} →</button>}
      </div>}
      <fieldset aria-label="Your books" disabled={opening} className={s.books}>
        {visible.map(book=>{
          const meta=book.bookmaking;
          const place=bookPlace(room,book.id);
          return <article key={book.id} className={s.volume}>
            <button className={s.cover} style={{'--ratio':book.widthMm/book.heightMm} as CSSProperties}
              aria-label={'Read '+book.title} onClick={()=>run(book,'read')}>
              <div inert><Cover book={book}/></div>
            </button>
            <div className={s.info}>
              <div className={s.place}>
                <svg aria-hidden viewBox="0 0 20 22" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <path d="M10 20S3 13 3 8a7 7 0 1 1 14 0c0 5-7 12-7 12Z"/><circle cx="10" cy="8" r="2.4"/>
                </svg>
                {archive?'Archived':place.name}
              </div>
              <h2 title={book.title}>{book.title}</h2>
              <p>{[meta?.collection,meta?.series,meta?.volume && 'Vol. '+meta.volume].filter(Boolean).join(' · ')}</p>
              <p>{book.pageCount} {book.pageCount===1?'page':'pages'}{editedOn(book.updatedAt)}</p>
              <div className={s.actions}>
                <button onClick={()=>run(book,'read')}>Read</button>
                {archive?<button onClick={()=>run(book,'archive')}>Restore</button>:<>
                  <button onClick={()=>run(book,'studio')}>Edit</button>
                  <button onClick={()=>setDialog({id:book.id,view:'move'})}>Move</button>
                </>}
                <button aria-label={'Options for '+book.title} title="Book options" onClick={()=>setDialog({id:book.id,view:'options'})}>•••</button>
              </div>
            </div>
          </article>;
        })}
      </fieldset>
    </>}
    {loaded && <section className={s.example} aria-label="An example Adventure Book">
      <div><span className={s.kicker}>Example · {sample.pageCount} pages</span><h2>{sample.title}</h2></div>
      <button disabled={opening} onClick={example}>Explore example ↗</button>
      {!first && <button onClick={guide}>First book guide</button>}
    </section>}
    <footer className={s.footer}>
      <p>{cloud?'Books and photos save in My Space. Room locations stay in this browser.':'Guest books and photos stay in this browser. Clearing browser data can remove them.'} Choose Export backup in a book’s options to keep a copy.</p>
      <a href="/memory-books/gift" target="_blank" rel="noopener">Open a gift ↗</a>
      <button disabled={!loaded||opening} onClick={importBackup}>Import a backup ↗</button>
    </footer>
    {selected && dialog && <StationeryDialog title={<span title={selected.title} className={s.dialogTitle}>{selected.title}</span>} size="small" dismissOnBackdrop
      eyebrow={<span className={s.kicker}>{dialog.view==='move'?'Move book':dialog.view==='details'?'Book details':'Book options'}</span>}
      onClose={()=>setDialog(undefined)}>
      {dialog.view==='move'?<MoveForm room={room} book={selected} books={books} move={where=>relocate(selected,where)}/>:
        dialog.view==='details'?<form className={s.form} onSubmit={event=>{
          event.preventDefault();
          const data=new FormData(event.currentTarget);
          const title=String(data.get('title')).trim();
          if(!title)return;
          setDialog(undefined);setMove(undefined);
          details(selected,title,String(data.get('collection')).trim());
        }}>
          <label>Book title<input autoFocus name="title" defaultValue={selected.title} maxLength={120} required pattern=".*\S.*"/></label>
          <label>Collection<input name="collection" list="book-collections" defaultValue={selected.bookmaking?.collection} placeholder="Choose or name a collection" maxLength={100}/></label>
          <datalist id="book-collections">{collections.map(name=><option value={name} key={name}/>)}</datalist>
          <button className={s.primary}>Save details</button>
        </form>:<div className={s.options}>
          <p>{selected.chapterCount} {selected.chapterCount===1?'chapter':'chapters'} · {selected.widthMm} × {selected.heightMm} mm</p>
          {!archive && <button onClick={()=>enterRoom(selected)}>Find in room</button>}
          <button onClick={()=>setDialog({id:selected.id,view:'details'})}>Rename &amp; collection</button>
          <button onClick={()=>run(selected,'cover')}>Cover Studio</button>
          <button onClick={()=>run(selected,'organize')}>Chapters &amp; pages</button>
          <button onClick={()=>run(selected,'gift')}>Wrap as a gift</button>
          <button onClick={()=>run(selected,'duplicate')}>Duplicate</button>
          <button onClick={()=>run(selected,'export')}>Export backup</button>
          <button onClick={()=>run(selected,'archive')}>{archive?'Restore':'Archive'}</button>
          <button onClick={()=>run(selected,'delete')}>Delete…</button>
        </div>}
    </StationeryDialog>}
  </main>;
}

function MoveForm({room,book,books,move}:{room:StudyState;book:BookShelfEntry;books:BookShelfEntry[];move:(where:string)=>void}) {
  const here=bookPlace(room,book.id);
  const [where,setWhere]=useState(here.id);
  const occupant=[...books,sample].find(b=>b.id===room.featured && !b.archived);
  return <form className={s.form} onSubmit={event=>{event.preventDefault();if(where!==here.id)move(where);}}>
    <label>Keep this book in
      <select autoFocus value={where} onChange={event=>setWhere(event.target.value)}>
        {places.map(p=><option key={p.id} value={p.id}>{p.name}{p.id===here.id?' (current)':''}</option>)}
      </select>
    </label>
    {where===desk.id && occupant && occupant.id!==book.id && <p role="status">“{occupant.title}” will return to the bookshelf.</p>}
    <small>Room locations stay in this browser. Your pages won’t change.</small>
    <button disabled={where===here.id} className={s.primary}>Move book</button>
  </form>;
}
