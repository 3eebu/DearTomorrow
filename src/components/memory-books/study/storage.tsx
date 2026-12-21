import { useState, type CSSProperties } from 'react';
import type { BookShelfEntry } from '@/lib/book-shelf';
import { bookPlace, furniture, moveBook, place, sample, spaces, spines, type StudyState, type UpdateRoom } from './study-model';
import { BookSpine } from '../valley-cover';
import { Layers } from './lighting';
import type { sunlight } from './study-model';
import s from './study.module.css';

export function StorageFronts({open,select,light,books,room}:{
  open:string; select:(id:string)=>void; light:ReturnType<typeof sunlight>; books:BookShelfEntry[]; room:StudyState
}) {
  return furniture.map(({id,name,box,hinge})=>{
    const [x,y,w,h]=box;
    const stored=books.filter(b=>room.locations[b.id]===id);
    const notes=room.items.filter(m=>m.where===id);
    const count=stored.length+notes.length;
    return <button className={s.front} key={id} data-storage={id} data-hinge={hinge} aria-expanded={open===id}
      title={name+(count?' · '+count:'')} aria-label={name}
      style={place(box)} onClick={()=>select(id)}>
      <span className={s.inside} aria-hidden>
        {stored.slice(0,4).map(book=>matched(room,book)
          ? <i key={book.id}><BookSpine vertical book={book} inscription={room.spineTitles[book.id]}/></i>
          : <i key={book.id} style={{backgroundImage:'url(/study/'+binding(room,book)+'.webp)'}}/>)}
        {notes.slice(0,2).map(m=><b key={m.id} style={m.photo?{backgroundImage:'url('+m.photo+')'}:undefined}/>)}
      </span>
      <span className={s.frontPanel}>
        <span className={s.face}>
          <span style={{position:'absolute',width:1672/w*100+'%',height:941/h*100+'%',left:-x/w*100+'%',top:-y/h*100+'%'}}>
            <Layers light={light}/>
          </span>
        </span>
      </span>
    </button>;
  });
}

export function PhotoPicker({save,label,onBusy}:{save:(url:string)=>void; label:string; onBusy?:(busy:boolean)=>void}) {
  const [error,setError]=useState('');
  async function pick(file:File) {
    setError('');
    if(file.size>12*1024*1024 || !['image/png','image/jpeg','image/webp'].includes(file.type)){
      setError('Choose a PNG, JPEG or WebP up to 12 MB.');return;
    }
    onBusy?.(true);
    try {
      const img=await createImageBitmap(file);
      const canvas=document.createElement('canvas');
      const scale=Math.min(1,640/Math.max(img.width,img.height));
      canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
      const context=canvas.getContext('2d');
      if(!context)throw new Error();
      context.drawImage(img,0,0,canvas.width,canvas.height);
      img.close();
      save(canvas.toDataURL('image/webp',.85));
    } catch {setError('Could not read that picture. Try a different photo.');}
    finally {onBusy?.(false);}
  }
  return <><label className={s.picker}>{label}
    <input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{
      const file=e.target.files?.[0];e.target.value='';if(file)void pick(file);
    }}/>
  </label>{error && <p role="alert">{error}</p>}</>;
}

type Props={
  books:BookShelfEntry[]; room:StudyState; update:UpdateRoom;
  take:(book:BookShelfEntry)=>void;
  choose:(id:string)=>void; create:()=>void; read:(entry:BookShelfEntry,edit?:boolean)=>void;
};

function matched(room:StudyState,book:BookShelfEntry) {
  return book.cover.design?.motif==='valley' && room.bindings[book.id]===undefined;
}

function binding(room:StudyState,book:BookShelfEntry){
  const index=room.bindings[book.id]??(book===sample?0:book.id.charCodeAt(0)%spines.length);
  return spines[index]??spines[0];
}

export function BookOptions({book,room,update,read,choose,take}:Omit<Props,'books'|'create'> & {book:BookShelfEntry}) {
  const location=bookPlace(room,book.id);
  return <>
    <p>{book.pageCount} pages · {location.name}</p>
    <div className={s.row}>
      <button className={s.filled} onClick={()=>take(book)}>{location.id==='desk'?'View on desk':'Bring to desk'}</button>
      <button onClick={()=>read(book)}>Read</button>
      {book!==sample && <button onClick={()=>read(book,true)}>Edit book</button>}
    </div>
    <label>Keep this book in
      <select value={location.id} onChange={e=>e.target.value==='desk'?take(book):update(moveBook(room,book.id,e.target.value))}>
        <option value="desk">Writing desk</option>
        {spaces.map(space=><option key={space.id} value={space.id}>{space.name}</option>)}
      </select>
    </label>
    <div className={s.row}>
      {location.id!=='desk' && <button onClick={()=>choose(location.id)}>Show {location.name.toLowerCase()}</button>}
    </div>
    <label>Spine inscription
      <input key={book.id} defaultValue={room.spineTitles[book.id]??''} maxLength={24}
        placeholder={book.cover.design?.spineTitle||book.title} onBlur={e=>update({spineTitles:{...room.spineTitles,[book.id]:e.target.value.trim()}})}
        onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/>
    </label>
    <p>Spine design</p>
    <div className={s.spines}>
      {book.cover.design?.motif==='valley' && <button aria-label="Match book cover" title="Match book cover"
        aria-pressed={matched(room,book)} onClick={()=>{
          const bindings={...room.bindings};
          delete bindings[book.id];
          update({bindings});
        }}><BookSpine book={book} vertical/></button>}
      {spines.map((name,i)=><button key={name} aria-label={name+' spine'} aria-pressed={!matched(room,book)&&name===binding(room,book)}
        style={{backgroundImage:'url(/study/'+name+'.webp)'}} onClick={()=>update({bindings:{...room.bindings,[book.id]:i}})}/>)}
    </div>
    <small>Placement and spine stay in this browser. Taking out a book returns the last one to the shelf.</small>
  </>;
}

export function Contents({where,room,books,update,choose,create}:Props & {where:string}) {
  const [note,setNote]=useState('');
  const [adding,setAdding]=useState(false);
  const [view,setView]=useState('');
  const [confirm,setConfirm]=useState(false);
  const here=books.filter(b=>bookPlace(room,b.id).id===where);
  const rest=books.filter(b=>bookPlace(room,b.id).id!==where);
  const items=room.items.filter(m=>m.where===where);
  const item=items.find(m=>m.id===view);
  function keep(text:string,photo?:string) {
    update({items:[...room.items,{text,photo,where,id:crypto.randomUUID()}]});
    setNote('');setAdding(false);
  }
  if(item)return <>
    {item.photo && <div className={s.photo} role="img" aria-label="Stored photo" style={{backgroundImage:'url('+item.photo+')'}}/>}
    <p className={s.note}>{item.text}</p>
    <div className={s.row}>
      <button onClick={()=>{setView('');setConfirm(false);}}>Back</button>
      <button onClick={()=>{
        if(!confirm){setConfirm(true);return;}
        update({items:room.items.filter(m=>m.id!==view)});setView('');setConfirm(false);
      }}>{confirm?'Delete permanently':'Remove…'}</button>
    </div>
  </>;
  return <>
    {!items.length&&!here.length && <p>{where==='shelf'?'This shelf is empty.':'A little space for your books, photos and notes.'}</p>}
    <div className={s.list}>
      {here.map(book=><button key={book.id} onClick={()=>choose('book:'+book.id)}>
        <i style={{background:book.cover.color}}/>{book.title}{book===sample?' (example)':''}<span>↗</span>
      </button>)}
      {items.map(m=><button key={m.id} onClick={()=>setView(m.id)}>
        {m.photo && <b style={{backgroundImage:'url('+m.photo+')'}}/>}{m.text.slice(0,50)}<span>↗</span>
      </button>)}
    </div>
    {rest.length>0 && <label>Move a book here
      <select value="" onChange={e=>{
        if(e.target.value)update(moveBook(room,e.target.value,where));
      }}>
        <option value="">Choose a book…</option>
        {rest.map(b=><option key={b.id} value={b.id}>{b.title} · {bookPlace(room,b.id).name}</option>)}
      </select>
    </label>}
    <div className={s.row}>
      <button onClick={create}>New book</button>
      <button aria-expanded={adding} onClick={()=>setAdding(!adding)}>Add note</button>
      <PhotoPicker label="Add photo" save={url=>keep('Photograph',url)}/>
    </div>
    {adding && <form onSubmit={e=>{e.preventDefault();if(note.trim())keep(note.trim());}}>
      <textarea aria-label="Your note" maxLength={2000} placeholder="Something to remember…" value={note} onChange={e=>setNote(e.target.value)}/>
      <button disabled={!note.trim()} className={s.filled}>Keep note</button>
    </form>}
    <small>Room placement, notes and small photo copies stay in this browser only. Keep your originals.</small>
  </>;
}

export function Shelf({room,books,choose,guide,create}:Pick<Props,'room'|'books'|'choose'|'create'> & {
  guide:()=>void;
}) {
  const entries=books.filter(book=>bookPlace(room,book.id).id==='shelf')
    .sort((a,b)=>Number(b.id===room.lastShelved)-Number(a.id===room.lastShelved));
  const tools=[{title:'First book guide',action:guide},{title:'Start a blank album',action:create}];
  return <>
    <button data-shelf className={s.shelf} aria-label="Bookshelf" title="Browse shelf" onClick={()=>choose('shelf')} style={place([1210,170,392,329])}/>
    {[...entries,...tools].slice(0,7).map((b,i)=>{
      const tool='action' in b;
      const original=!tool && matched(room,b);
      const spine=tool?(b.action===guide?'sun':'north'):binding(room,b);
      const height=i<4?[145,158,153,142][i]:108;
      return <button className={s.spine} key={tool?b.title:b.id} title={b.title} aria-label={b.title}
        data-spine={tool?undefined:b.id}
        onClick={tool?b.action:()=>choose('book:'+b.id)}
        style={{...place([1223+(i%4)*58,(i<4?342:497)-height,60,height]),
          backgroundImage:original?'none':'url(/study/'+spine+'.webp)'} as CSSProperties}>
        {original ? <BookSpine vertical book={b} inscription={room.spineTitles[b.id]}/> : !tool && <span style={{maxWidth:(height-18)/16.72+'cqw'}}>
          {room.spineTitles[b.id]||b.cover.design?.spineTitle||(b===sample?'Little Things':b.title)}
        </span>}
      </button>;
    })}
  </>;
}
