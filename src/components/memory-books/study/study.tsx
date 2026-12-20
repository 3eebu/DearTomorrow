import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { BookShelfEntry } from '@/lib/book-shelf';
import type { MemoryBookDocument } from '@/lib/memory-books';
import { furniture, initial, moveBook, place, readStudy, sample, spaces, type StudyState, type UpdateRoom } from './study-model';
import { DeskView, flyBook, TableBook } from './desk';
import { Lamp, Layers, lightStyle, type useLight, WindowSet } from './lighting';
import { BookOptions, Contents, StorageFronts, PhotoPicker, Shelf } from './storage';
import s from './study.module.css';

export function useStudy(owner:string) {
  const key='dear-tomorrow.study.1:'+owner;
  const [room,setRoom]=useState<StudyState>();
  const [issue,setIssue]=useState('');
  const current=useRef(initial);
  const readable=useRef(false);
  useEffect(()=>{
    function load(){
      try {current.current=readStudy(key);readable.current=true;setIssue('');}
      catch {
        readable.current=false;
        setIssue('Room preferences could not be read. Changes will only last this visit.');
      }
      setRoom(current.current);
    }
    function sync(event:StorageEvent){if(!event.key || event.key===key)load();}
    load();
    window.addEventListener('storage',sync);
    return ()=>window.removeEventListener('storage',sync);
  },[key]);
  function update(changes:Partial<StudyState>) {
    const next={...current.current,...changes};
    if(readable.current){
      try {localStorage.setItem(key,JSON.stringify(next));setIssue('');}
      catch {
        setIssue('Browser storage is full or blocked. This room change was not saved.');
        if(changes.items || changes.photo)return;
      }
    }
    current.current=next;setRoom(next);
  }
  return {room,update,issue};
}

type Props = {
  room:StudyState;update:UpdateRoom;books:BookShelfEntry[];ready:boolean;
  opening:boolean;error:string;
  create:(where?:string)=>void;example:()=>void;guide:()=>void;
  read:(entry:BookShelfEntry,edit?:boolean)=>void;
  preview:(book:BookShelfEntry)=>Promise<MemoryBookDocument>;
  light:ReturnType<typeof useLight>;
};
const panels:Record<string,string>={
  frame:'A little picture', settings:'In the study', lamp:'Reading light',
};
const decorNames=['Cushion','Blanket','Plant pot'] as const;
const decorKeys=['cushion','blanket','pot'] as const;
const sections=['Desk','Window','Shelves'];
const hints=['Tap the book to look closer.','Pull the curtains or tap a window.','Choose a spine or open a cabinet.'];

export function Study({room,update,books,ready,opening,error,create,example,guide,read,preview,light}:Props) {
  const [panel,setPanel]=useState('');
  const [section,setSection]=useState(0);
  const [aimPreview,setAimPreview]=useState<number>();
  const viewport=useRef<HTMLDivElement>(null);
  const stage=useRef<HTMLDivElement>(null);
  const flight=useRef<{from:DOMRect;destination:'desk'|'shelf'|'zoom';id:string}|null>(null);
  const card=useRef<HTMLDivElement>(null);
  const opener=useRef<HTMLElement|null>(null);
  const restoreFocus=useRef(false);
  const available=books.filter(b=>!b.archived).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
  const volumes=[...available,sample];
  const featured=volumes.find(b=>b.id===room.featured);
  const zoom=panel==='desk' && !!featured;
  const selected=volumes.find(b=>'book:'+b.id===panel);
  const location=spaces.find(space=>space.id===panel);
  const drawer=furniture.find(item=>item.id===panel);
  const title=location?.name??selected?.title??panels[panel];
  const paused=room.paused;
  const style=lightStyle(room,light);

  function spine(id:string){
    return stage.current?.querySelector<HTMLElement>('[data-spine="'+CSS.escape(id)+'"]');
  }
  function transfer(book:BookShelfEntry,destination:'desk'|'shelf'|'zoom'){
    const source=destination==='desk'?spine(book.id):stage.current?.querySelector(destination==='zoom'?'[data-desk-book]':'[data-close-book]');
    const from=source?.getBoundingClientRect()??card.current?.getBoundingClientRect();
    if(from)flight.current={from,destination,id:book.id};
    if(destination==='zoom'){choose('desk');return;}
    update(moveBook(room,book.id,destination));
    travel(destination==='desk'?0:2);
  }
  useLayoutEffect(()=>{
    const trip=flight.current;
    if(!trip)return;
    flight.current=null;
    const target=trip.destination==='shelf'?(spine(trip.id)??stage.current?.querySelector<HTMLElement>('[data-shelf]')):
      stage.current?.querySelector<HTMLElement>(trip.destination==='zoom'?'[data-close-book]':'[data-desk-book]');
    if(!target)return;
    if(trip.destination!=='zoom')target.focus({preventScroll:true});
    if(!target.hasAttribute('data-shelf'))flyBook(trip.from,target,paused);
  },[panel,featured,paused]);

  useLayoutEffect(()=>{
    if(!panel&&restoreFocus.current){
      restoreFocus.current=false;
      const target=opener.current?.isConnected?opener.current:stage.current?.querySelector<HTMLElement>('[data-shelf]');
      target?.focus({preventScroll:true});
    }
  },[panel]);
  function choose(next:string) {
    if(!next || next===panel){
      setPanel('');
      restoreFocus.current=true;
      return;
    }
    if(!panel && document.activeElement instanceof HTMLElement)opener.current=document.activeElement;
    setPanel(next);
  }
  useEffect(()=>{
    if(!panel)return;
    card.current?.focus({preventScroll:true});
    function close(e:KeyboardEvent) {
      if(e.key==='Escape'&&!e.defaultPrevented){
        restoreFocus.current=true;setPanel('');
      }
    }
    document.addEventListener('keydown',close);
    return ()=>document.removeEventListener('keydown',close);
  },[panel]);
  function travel(i:number) {
    const el=viewport.current;
    if(!el)return;
    setPanel('');
    el.scrollTo({left:((el.firstElementChild?.clientWidth??el.scrollWidth)-el.clientWidth)*i/2,behavior:paused||matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  function changeView(simple:boolean) {
    update({simple});
    window.scrollTo({top:0,behavior:'instant'});
  }
  function changeTint(i:number){
    const key=decorKeys[i];
    update({[key]:(room[key]+1)%5});
  }
  function view(book:BookShelfEntry,edit?:boolean){if(book===sample)example();else read(book,edit);}
  const actions={books:volumes,room,update,choose,create:()=>{setPanel('');create(location?.id);},read:view,
    take:(book:BookShelfEntry)=>transfer(book,book===featured?'zoom':'desk')};
  return <main className={s.study} aria-label="Adventure Book">
    <div className={s.stage} ref={stage} style={style} data-paused={paused} data-zoom={zoom}>
      <div className={s.viewport} ref={viewport} role="region" aria-label="Illustrated study" inert={zoom}
        onScroll={e=>{
          const el=e.currentTarget;
          const max=el.scrollWidth-el.clientWidth;
          if(max>0)setSection(Math.round(2*el.scrollLeft/max));
        }}>
        <div className={s.room}>
          <div className={s.backdrop}><Layers light={light}/></div>
          <WindowSet room={room} update={update}/>
          <StorageFronts open={panel} select={choose} light={light} books={volumes} room={room}/>
          <span className={s.contacts} aria-hidden/>
          <Shelf {...actions} guide={guide} create={()=>create()}/>
          <button title="Change pot colour" aria-label="Change pot colour" className={s.plant}
            style={{...place([1475,222,129,148]),'--tint':room.pot*70+'deg'} as CSSProperties} onClick={()=>changeTint(2)}/>
          <button className={s.frame} title="Change picture" aria-label="Change picture" style={place([1405,381,117,118])} onClick={()=>choose('frame')}>
            {room.photo && <span style={{backgroundImage:'url('+room.photo+')'}}/>}
          </button>
          <button className={s.bird} style={place([1534,397,70,103])} title="Read a surprise book" aria-label="Read a surprise book"
            onClick={()=>available.length?read(available[Math.floor(Math.random()*available.length)]):example()}/>
          <button className={s.cushion} title="Change cushion colour" aria-label="Change cushion colour"
            style={{...place([802,613,124,122]),'--tint':room.cushion*65+'deg'} as CSSProperties} onClick={()=>changeTint(0)}/>
          <button className={s.throw} title="Change blanket colour" aria-label="Change blanket colour"
            style={{...place([1047,662,158,190]),'--tint':room.blanket*65+'deg'} as CSSProperties} onClick={()=>changeTint(1)}/>
          <button className={s.tea} aria-label="Hot tea" title={room.tea?'Let the tea cool':'Pour hot tea'} aria-pressed={room.tea}
            style={place([560,520,83,62])} onClick={()=>update({tea:!room.tea})}>
            {room.tea && <><i/><i/></>}
          </button>
          <button className={s.pen} title="Start a new book" aria-label="Start a new book" disabled={!ready}
            style={place([571,571,157,37])} onClick={()=>create()}/>
          <TableBook book={featured} inspect={()=>featured?transfer(featured,'zoom'):choose('shelf')}/>
          <Lamp room={aimPreview===undefined?room:{...room,lamp:true,aim:aimPreview}} update={update} adjust={()=>choose('lamp')}/>
          <span aria-hidden className={s.sunlight}/>
          <span aria-hidden className={s.ambient}/>
        </div>
      </div>
      {zoom && <DeskView book={featured} opening={opening} back={()=>choose('')} read={edit=>view(featured,edit)}
        preview={preview} tea={room.tea} pour={()=>update({tea:!room.tea})} create={()=>create()}
        shelve={()=>transfer(featured,'shelf')} options={()=>choose('book:'+featured.id)}/>}
      {title && <div className={s.panel} tabIndex={-1} key={panel} ref={card} role="region" aria-label={title}
        data-left={panel==='frame'||panel==='shelf'||selected!==undefined||(drawer && drawer.box[0]>765)}>
        <div className={s.heading}><h2>{title}</h2><button onClick={()=>choose('')} aria-label="Close panel">×</button></div>
        {location && <Contents {...actions} where={location.id}/>}
        {selected && <BookOptions {...actions} book={selected}/>}
        {panel==='frame' && <>
          <p>Place a small copy in the frame on your shelf. Only this browser will see it.</p>
          <div className={s.row}>
            <PhotoPicker save={photo=>update({photo})} label="Choose photo"/>
            {room.photo && <button onClick={()=>update({photo:''})}>Restore lighthouse</button>}
          </div>
        </>}
        {(panel==='lamp'||panel==='settings') && <>
          <div className={s.row}>
            <button aria-pressed={room.lamp} onClick={()=>update({lamp:!room.lamp})}>Lamp {room.lamp?'on':'off'}</button>
            <label className={s.aim}>Aim light
              <input type="range" min="0" max="100" value={aimPreview??room.aim}
                onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);setAimPreview(room.aim);}}
                onChange={e=>aimPreview===undefined?update({lamp:true,aim:+e.target.value}):setAimPreview(+e.target.value)}
                onPointerUp={e=>{update({lamp:true,aim:+e.currentTarget.value});setAimPreview(undefined);}}
                onPointerCancel={()=>setAimPreview(undefined)}/>
            </label>
          </div>
        </>}
        {panel==='settings' && <>
          <p>{light.phase} · {light.clock}</p>
          <small>{light.solar?'Using rounded coordinates for this visit.':'Light follows your device clock. For seasonal sunrise and sunset, optionally use your location for this visit.'}</small>
          <div className={s.row}>
            <button aria-pressed={light.solar} onClick={light.matchSun}>{light.solar?'Use clock only':'Match local sunlight'}</button>
            <button aria-pressed={paused} onClick={()=>update({paused:!paused})}>{paused?'Resume motion':'Pause motion'}</button>
          </div>
          {light.message && <p role="status">{light.message}</p>}
          <p>Windows & curtains</p>
          <div className={s.row}>
            {['Left','Middle','Right'].map((name,i)=><button key={name} aria-pressed={room.windows[i]}
              onClick={()=>update({windows:room.windows.map((v,j)=>i===j?!v:v)})}>{name} {room.windows[i]?'open':'shut'}</button>)}
          </div>
          <div className={s.row}>
            <button onClick={()=>update({curtains:[0,0]})}>Open curtains</button>
            <button onClick={()=>update({curtains:[1,1]})}>Close curtains</button>
          </div>
          <label>Browse storage<select value="" onChange={e=>choose(e.target.value)}>
            <option disabled value="">Find a drawer or cabinet…</option>
            {spaces.map(slot=><option key={slot.id} value={slot.id}>{slot.name}</option>)}
          </select></label>
          <p>Change colours</p>
          <div className={s.row}>{decorNames.map((name,i)=><button key={name} onClick={()=>changeTint(i)}>{name}</button>)}</div>
          <div className={s.row}><button onClick={guide}>First book guide</button><button onClick={example}>Explore example ↗</button></div>
          <small>Tap the bird for a surprise read, the pen to start writing, or the picture frame to add a photo.</small>
        </>}
      </div>}
    </div>
    <div className={s.travel} aria-label="Move around the study">
      {sections.map((name,i)=><button key={name} aria-pressed={section===i} onClick={()=>travel(i)}>{name}</button>)}
    </div>
    <p className={s.hint}>{zoom?'Tap the cover to open your book.':!featured&&!section?'Choose a book from the shelves.':hints[section]}</p>
    <div className={s.dock}>
      <h1>Adventure <em>Book.</em></h1>
      <div className={s.commands}>
        <button className={s.filled} disabled={!ready} onClick={()=>create()}>＋ Create a book</button>
        <button onClick={()=>choose('shelf')}>Browse shelf</button>
        <button onClick={()=>changeView(true)}>Simple library</button>
      </div>
      <button className={s.settings} onClick={()=>choose('settings')} aria-label="Study settings" title="Study settings" aria-expanded={panel==='settings'}>
        <span>{light.phase} · {light.clock}</span>
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="M2 7h4m6 0h10M2 17h10m6 0h4"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>
        </svg>
      </button>
    </div>
    {(opening||error) && <div className={s.status} role="status">{error||'Opening your book…'}</div>}
  </main>;
}
