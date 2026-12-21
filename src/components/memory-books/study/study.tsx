import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { BookShelfEntry } from '@/lib/book-shelf';
import type { MemoryBookDocument } from '@/lib/memory-books';
import { bookPlace, furniture, initial, moveBook, place, readStudy, sample, spaces, type Decoration, type StudyState, type UpdateRoom } from './study-model';
import { ColourChoices, Decorator, decorKeys, decorNames, decorStep } from './decorator';
import { Prints } from './ornaments';
import { StudyCats, type CatControls } from './cats';
import { DeskView, flyBook, TableBook } from './desk';
import { DeskWindows, Lamp, Layers, lightStyle, type useLight, WindowSet } from './lighting';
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
        // Do not carry another owner's room or personal prints into this view.
        current.current=initial;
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
    const decorating='prints' in changes || 'fabric' in changes || 'trim' in changes || decorKeys.some(key=>key in changes);
    if(readable.current){
      try {localStorage.setItem(key,JSON.stringify(next));setIssue('');}
      catch {
        setIssue('Browser storage is full or blocked. This room change was not saved.');
        if(changes.items || changes.photo || decorating)return false;
      }
    }else if(decorating){
      setIssue('Could not save decorations. Check browser storage, then refresh the study.');
      return false;
    }
    current.current=next;setRoom(next);
  }
  return {room,update,issue};
}

type Props = {
  room:StudyState;update:UpdateRoom;books:BookShelfEntry[];ready:boolean;
  opening:boolean;error:string;
  displayName?:string;status:string;library:()=>void;locateId?:string;
  create:(where?:string)=>void;example:()=>void;guide:()=>void;
  read:(entry:BookShelfEntry,edit?:boolean)=>void;
  preview:(book:BookShelfEntry)=>Promise<MemoryBookDocument>;
  copyExample:(doc:MemoryBookDocument)=>void;
  light:ReturnType<typeof useLight>;
  creation:ReactNode;
};
const panels:Record<string,string>={
  frame:'A little picture', settings:'In the study', lamp:'Reading light',
};
const sections=['Desk','Window','Shelves'];

// Keep labels attached to the room as it pans. Hide partial labels at the
// viewport edges so they never look like clipped buttons on a phone.
function RoomTips({room,featured}:{room:StudyState;featured?:BookShelfEntry}) {
  const labels=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const el=labels.current;
    if(!el)return;
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries) entry.target.toggleAttribute('data-visible',entry.intersectionRatio>=.99);
    },{root:el.parentElement?.parentElement,threshold:.99});
    for(const child of el.children)observer.observe(child);
    return ()=>observer.disconnect();
  },[featured,room.curtains]);
  function hint(x:number,y:number,label:string,selector:string){
    return <button tabIndex={-1} style={{left:x+'%',top:y+'%'}} onClick={()=>{
      const target=labels.current?.parentElement?.querySelector<HTMLButtonElement>(selector);
      target?.focus({preventScroll:true});
      target?.click();
    }}>{label}</button>;
  }
  return <div className={s.tips} ref={labels}>
    {hint(10,41,'Desk lamp','.'+s.lamp)}
    {hint(24,69,'Open drawer','[data-storage="centre"]')}
    {hint(39,62,'New book','.'+s.pen)}
    {room.curtains.every(v=>v<.91) && hint(39,32,room.windows[1]?'Close window':'Open window','.'+s.window+':nth-child(2)')}
    {hint(68,23,room.curtains[1]>.5?'Open curtain':'Pull curtain','[data-side="1"]')}
    {hint(82,32,'Browse shelf','[data-shelf]')}
    {hint(85,65,'Open cabinet','[data-storage="cupboard2"]')}
    {featured && hint(22.7,55,featured===sample?'See example':'Look inside','[data-desk-book]')}
  </div>;
}

export function Study({room:saved,update,books,ready,opening,error,create,creation,example,guide,read,preview,copyExample,light,displayName,status,library,locateId}:Props) {
  const [panel,setPanel]=useState(locateId?'book:'+locateId:'');
  const [draft,setDraft]=useState<Partial<Decoration>>({});
  const editing=panel==='decorate'||panel==='photos';
  const room=editing?{...saved,...draft}:saved;
  const print=panel.startsWith('print:')?room.prints[Number(panel.slice(6))]:undefined;
  const decorateButton=useRef<HTMLButtonElement>(null);
  const cats=useRef<CatControls>(null);
  const [tips,setTips]=useState(false);
  const [section,setSection]=useState(0);
  const [aimPreview,setAimPreview]=useState<number>();
  const [hue,setHue]=useState(0);
  const decor=decorKeys.findIndex(key=>panel==='decor:'+key);
  const viewport=useRef<HTMLDivElement>(null);
  const stage=useRef<HTMLDivElement>(null);
  const flight=useRef<{from:DOMRect;destination:'desk'|'shelf'|'zoom';id:string}|null>(null);
  const card=useRef<HTMLDivElement>(null);
  const opener=useRef<HTMLElement|null>(null);
  const restoreFocus=useRef(false);
  const available=books.filter(b=>!b.archived).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
  const volumes=[...available,sample];
  const shelfFree=volumes.filter(book=>bookPlace(room,book.id).id==='shelf').length<=2;
  const featured=volumes.find(b=>b.id===room.featured);
  // A visit to the example never replaces the reader's own last book.
  const resume=available.find(b=>b.id===room.lastBook) ?? (featured!==sample ? featured : undefined) ?? available[0];
  const first=ready && books.length===0;
  const making=!!creation;
  const zoom=making || (panel==='desk' && !!featured);
  // Give the browser an idle frame to paint the desk behind the opaque room.
  // A click always takes priority, including before the idle callback runs.
  const [staged,setStaged]=useState(false);
  useEffect(()=>{
    if(!ready || staged || !featured || zoom || editing)return;
    if(typeof window.requestIdleCallback!=='function')return;
    const id=window.requestIdleCallback(()=>setStaged(true));
    return ()=>window.cancelIdleCallback(id);
  },[ready,staged,featured,zoom,editing]);
  useLayoutEffect(()=>{
    const el=viewport.current;
    if(!making || !el)return;
    const previous=el.scrollLeft;
    el.scrollLeft=0;
    return ()=>{el.scrollLeft=previous;};
  },[making]);
  const selected=volumes.find(b=>'book:'+b.id===panel);
  const location=spaces.find(space=>space.id===panel);
  const drawer=furniture.find(item=>item.id===panel);
  const title=print?'Above the window seat':decor>=0?decorNames[decor]:location?.name??selected?.title??panels[panel];
  const paused=room.paused;
  const style=lightStyle(room,light);

  function spine(id:string){
    return stage.current?.querySelector<HTMLElement>('[data-spine="'+CSS.escape(id)+'"]');
  }
  const locatePlace=locateId && bookPlace(room,locateId).id;
  useLayoutEffect(()=>{
    const el=viewport.current;
    if(!locateId || !locatePlace || !el)return;
    const selector=locatePlace==='desk'?'[data-desk-book]':locatePlace==='shelf'?'[data-shelf]':'[data-storage="'+locatePlace+'"]';
    const target=spine(locateId)??el.querySelector<HTMLElement>(selector);
    if(target){
      opener.current=target;
      el.scrollLeft=target.offsetLeft+(target.offsetWidth-el.clientWidth)/2;
    }
  },[locateId,locatePlace]);
  function transfer(book:BookShelfEntry,destination:'desk'|'shelf'|'zoom'){
    const source=destination==='desk'?spine(book.id):stage.current?.querySelector(destination==='zoom'?'[data-desk-book]':'[data-close-book]');
    const from=source?.getBoundingClientRect()??card.current?.getBoundingClientRect();
    if(from)flight.current={from,destination,id:book.id};
    if(destination==='zoom'){choose('desk');return;}
    update({...moveBook(room,book.id,destination),...(destination==='desk' && book!==sample?{lastBook:book.id}:{})});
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
    setTips(false);
    if(editing)setDraft({});
    if(!next || next===panel){
      setPanel('');
      restoreFocus.current=true;
      return;
    }
    if(next==='decorate'||next==='photos')opener.current=decorateButton.current;
    else if(!panel && document.activeElement instanceof HTMLElement)opener.current=document.activeElement;
    setPanel(next);
  }
  useEffect(()=>{
    if(making||(!panel&&!tips))return;
    card.current?.focus({preventScroll:true});
    function close(e:KeyboardEvent) {
      if(e.key==='Escape'&&!e.defaultPrevented){
        if(tips){setTips(false);return;}
        setDraft({});restoreFocus.current=true;setPanel('');
      }
    }
    document.addEventListener('keydown',close);
    return ()=>document.removeEventListener('keydown',close);
  },[panel,tips,making]);
  function travel(i:number) {
    const el=viewport.current;
    if(!el)return;
    setPanel('');
    el.scrollTo({left:((el.firstElementChild?.clientWidth??el.scrollWidth)-el.clientWidth)*i/2,behavior:paused||matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  function customize(i:number){
    setHue(Math.round(room[decorKeys[i]]*decorStep[i]));
    choose('decor:'+decorKeys[i]);
  }
  function tint(i:number){
    return (decor===i?hue:room[decorKeys[i]]*decorStep[i])+'deg';
  }
  function view(book:BookShelfEntry,edit?:boolean){
    if(book===sample){example();return;}
    if(edit)setPanel('');
    read(book,edit);
  }
  const actions={books:volumes,room,update,choose,create:()=>{setPanel('');create(location?.id);},read:view,
    take:(book:BookShelfEntry)=>transfer(book,book===featured?'zoom':'desk')};
  return <main className={s.study} aria-label="Adventure Book" data-decorating={editing}>
    {!zoom && <a className={s.skip} href="#study-actions">{editing?'Skip to decoration controls':'Skip to book controls'}</a>}
    <div className={s.stage} ref={stage} style={style} data-paused={paused} data-zoom={zoom} data-creating={making}>
      <div className={s.viewport} ref={viewport} data-panorama role="region" aria-label="Illustrated study" inert={zoom}
        onScroll={e=>{
          const el=e.currentTarget;
          const max=el.scrollWidth-el.clientWidth;
          if(max>0)setSection(Math.round(2*el.scrollLeft/max));
        }}>
        <div className={s.room} inert={editing}>
          <div className={s.backdrop}><Layers light={light}/></div>
          <WindowSet room={room} update={update}/>
          <Prints prints={room.prints} open={i=>choose('print:'+i)}/>
          <StorageFronts open={panel} select={choose} light={light} books={volumes} room={room}/>
          <span className={s.contacts} aria-hidden/>
          <Shelf {...actions} guide={guide} create={()=>create()}/>
          <button title="Change pot colour" aria-label="Change pot colour" className={s.plant}
            style={{...place([1475,222,129,148]),'--glaze':tint(2)} as CSSProperties} onClick={()=>customize(2)}/>
          <button className={s.frame} title="Change picture" aria-label="Change picture" style={place([1405,381,117,118])} onClick={()=>choose('frame')}>
            {room.photo && <span style={{backgroundImage:'url('+room.photo+')'}}/>}
          </button>
          <button className={s.bird} style={place([1534,397,70,103])} title="Read a surprise book" aria-label="Read a surprise book"
            onClick={()=>available.length?read(available[Math.floor(Math.random()*available.length)]):example()}/>
          <button className={s.cushion} title="Change cushion colour" aria-label="Change cushion colour"
            style={{...place([802,613,124,122]),'--tint':tint(0)} as CSSProperties} onClick={()=>customize(0)}/>
          <button className={s.throw} title="Change blanket colour" aria-label="Change blanket colour"
            style={{...place([1047,662,158,190]),'--tint':tint(1)} as CSSProperties} onClick={()=>customize(1)}/>
          <button className={s.tea} aria-label="Hot tea" title={room.tea?'Let the tea cool':'Pour hot tea'} aria-pressed={room.tea}
            style={place([560,520,83,62])} onClick={()=>update({tea:!room.tea})}>
            {room.tea && <><i/><i/></>}
          </button>
          <button className={s.pen} title="Start a new book" aria-label="Start a new book" disabled={!ready}
            style={place([571,571,157,37])} onClick={()=>create()}/>
          <TableBook book={featured} inspect={()=>featured?transfer(featured,'zoom'):choose('shelf')}/>
          <Lamp room={aimPreview===undefined?room:{...room,lamp:true,aim:aimPreview}} update={update} adjust={()=>choose('lamp')}/>
          {!room.hideCats && <StudyCats paused={paused} busy={making || !!panel || tips || opening} shelfFree={shelfFree} controls={cats}/>}
          <span aria-hidden className={s.ambient}/>
          {!making && tips && <RoomTips room={room} featured={featured}/>}
        </div>
      </div>
      {creation}
      {!making && !editing && (zoom || staged) && featured && <div className={s.deskScene} inert={!zoom} aria-hidden={!zoom}>
        <div className={s.vista} inert aria-hidden>
          <div className={s.framing}><DeskWindows light={light} room={room}/></div>
        </div>
        <DeskView active={zoom} paused={paused} key={featured.id+':'+zoom} book={featured} opening={opening} back={()=>choose('')}
          edit={doc=>doc?copyExample(doc):view(featured,true)} remember={()=>update({lastBook:featured.id})}
          preview={preview} tea={room.tea} pour={()=>update({tea:!room.tea})} create={()=>create()}
          shelve={()=>transfer(featured,'shelf')} options={()=>choose('book:'+featured.id)}/>
      </div>}
      {!making && title && <div className={s.panel} tabIndex={-1} key={panel} ref={card} role="region" aria-label={title}
        data-left={decor>=0||panel==='frame'||panel==='shelf'||(selected && bookPlace(room,selected.id).id!=='desk')||(drawer && drawer.box[0]>765)}>
        <div className={s.heading}><h2>{title}</h2><button onClick={()=>choose('')} aria-label="Close panel">×</button></div>
        {location && available.length>0 &&
          <button className={s.allBooks} onClick={library}>See all my books ({available.length}) →</button>}
        {location && <Contents {...actions} where={location.id}/>}
        {selected && <BookOptions {...actions} book={selected}/>}
        {decor>=0 && <div className={s.palette}>
          <ColourChoices decor={decor} hue={hue} select={setHue}/>
          <label>Fine-tune colour
            <input type="range" min="0" max="359" value={hue} onChange={e=>setHue(+e.target.value)}/>
          </label>
          <button className={s.filled} onClick={()=>{
            if(update({[decorKeys[decor]]:hue/decorStep[decor]})!==false)choose('');
          }}>Save colour</button>
          <button onClick={()=>choose('')}>Cancel</button>
        </div>}
        {print && <>
          <div className={s.photo} role="img" aria-label="Hanging photograph" style={{backgroundImage:'url('+print+')'}}/>
          <button className={s.filled} onClick={()=>choose('photos')}>Edit photos</button>
        </>}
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
          <p>Kulfu & Chippu</p>
          {!room.hideCats && <small>Tap or stroke their fur to pet them.</small>}
          <div className={s.row}>
            {!room.hideCats && <>
              {['Kulfu','Chippu'].map((name,i)=><button key={name} onClick={()=>{choose('');cats.current?.find(i);}}>Find {name}</button>)}
              <button onClick={()=>{choose('');travel(0);cats.current?.play();}}>Play together</button>
            </>}
            <button onClick={()=>update({hideCats:!room.hideCats})}>{room.hideCats?'Show cats':'Hide cats'}</button>
          </div>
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
          <p>Decoration</p>
          <button className={s.filled} onClick={()=>choose('decorate')}>Decorate the study</button>
          <div className={s.row}>{decorNames.map((name,i)=><button key={name} onClick={()=>customize(i)}>{name}</button>)}</div>
          <div className={s.row}><button onClick={guide}>First book guide</button><button onClick={example}>Explore example ↗</button></div>
          <small>Tap the bird for a surprise read, the pen to start writing, or the picture frame to add a photo.</small>
        </>}
      </div>}
    </div>
    {editing && <Decorator room={room} draft={draft} preview={setDraft} viewport={viewport} paused={paused} photos={panel==='photos'}
      cancel={()=>choose('')} save={()=>{if(update(draft)!==false)choose('');}}/>}
    {!zoom && !editing && <div className={s.travel} role="group" aria-label="Move around the study">
      {sections.map((name,i)=><button key={name} aria-pressed={section===i} onClick={()=>travel(i)}>{name}</button>)}
    </div>}
    {!zoom && <div className={s.dock} id={editing?undefined:'study-actions'} tabIndex={-1} hidden={editing}>
      <div className={s.welcome}>
        <svg aria-hidden="true" className={s.ribbon} viewBox="0 0 46 68" fill="none">
          <path d="M1 0h44v67L23 56 1 67Z" fill="#65283b"/>
          <path d="M4 0v62l19-9 19 9V0" stroke="#d5ab74" strokeWidth=".8"/>
          <g stroke="#ffe8b9" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.2">
            <path d="M23 43c-4-3-8-4-13-4V24q7 0 13 4 6-4 13-4v15q-7 0-13 4Zm0-15v15M13 28q3 0 7 2m-7 2q3 0 7 2m6-4q4-2 7-2m-7 6q4-2 7-2"/>
            <path d="M23 12q0 5-4 6 4 0 4 5 0-5 4-5-4-1-4-6Zm-8 6 1 2m15-2-1 2"/>
          </g>
        </svg>
        <div>
          {resume && <small>Welcome back{displayName?.trim()?', '+displayName.trim():''}</small>}
          <h1 title={resume?.title}>{resume?.title ?? <>Adventure <em>Book.</em></>}</h1>
          <p>{resume ? <>{bookPlace(room,resume.id).name} · {resume.pageCount} {resume.pageCount===1?'page':'pages'} · {status}</> :
            first?'Turn your photos and stories into a keepsake.':ready?'Your past books are in the archive.':error?'Your library is unavailable.':'Opening your library…'}</p>
        </div>
      </div>
      <div className={s.commands}>
        {resume && <>
          <button className={s.filled} disabled={opening} onClick={()=>read(resume,true)}>Continue editing</button>
          <button disabled={opening} onClick={()=>read(resume)}>Continue reading</button>
        </>}
        <button className={resume?s.newBook:s.filled} disabled={!ready||opening} onClick={()=>create()} aria-label="＋ Create a book" title="Create a book">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M3 10h14M10 3v14"/></svg>
          <span>Create a book</span>
        </button>
        {!resume && <button disabled={opening} onClick={example}>Read an example</button>}
      </div>
      <div className={s.utilities}>
        <button onClick={library} title="Find all your books in the simple library">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 4h4v16H3zm4 2h4v14H7zm6 0 4-1 4 14-4 1zm-10 9h4m0-6h4m5 8 4-1"/>
          </svg>
          Simple library{available.length>0 && <span aria-hidden>({available.length})</span>}
        </button>
        <button ref={decorateButton} onClick={()=>choose('decorate')} title="Decorate the study" className={s.decorate}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 14C13 8 20 1 22 2s-6 11-10 15Zm0 0c-7-1-3 6-7 7 7 1 10-1 10-4M12 10l3 3"/>
          </svg>
          Decorate
        </button>
        <button onClick={()=>{setPanel('');setTips(!tips);}} aria-pressed={tips} aria-label="Room tips" title={tips?'Hide room tips':'Show room tips'}>
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10"/><path d="M9 9a3 3 0 1 1 5 2.2c-1 1-2 1-2 2.8M12 17v.3"/>
          </svg>
        </button>
        <button onClick={()=>{light.refresh();choose('settings');}} aria-label="Study settings" title="Study settings" aria-expanded={panel==='settings'}>
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="M2 7h4m6 0h10M2 17h10m6 0h4"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>
        </svg>
        </button>
      </div>
    </div>}
    {(opening||error) && <div className={s.status} role="status">{error||'Opening your book…'}</div>}
  </main>;
}
