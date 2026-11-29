'use client';

import Link from 'next/link';
import {useEffect,useRef,useState, type ReactNode} from 'react';
import {Drawer} from './drawer';
import {camera,label,local,objects,textures,variants,world,type Flowers,type ObjectId,type Vase} from './scene';
import styles from './room-study.module.css';

function Painted({name,x,y,w,h}:{name:string;x:number;y:number;w:number;h:number}) {
  return <image href={textures+name+'.webp'} x={x} y={y} width={w} height={h} preserveAspectRatio="none" pointerEvents="none"/>;
}
function Target({id,path,onPick,children}:{id:ObjectId;path:string;onPick:(id:ObjectId)=>void;children?:ReactNode}) {
  return <g transform={local(id)} data-node={id}>
    {children}
    <path d={path} className={styles.target} role="button" tabIndex={0} aria-label={'Explore '+label(id)}
      onClick={()=>onPick(id)} onKeyDown={event=>{
        if(event.key==='Enter'||event.key===' '){event.preventDefault();onPick(id)}
      }}><title>{label(id)}</title></path>
  </g>;
}
function Switches<T extends string>({title,choices,value,choose}:{title:string;choices:readonly T[];value:T;choose:(v:T)=>void}) {
  return <fieldset className={styles.choices}><legend>{title}</legend><div>{choices.map(item=>
    <button key={item} type="button" aria-pressed={item===value} onClick={()=>choose(item)}>{item}</button>)}</div></fieldset>;
}

export function RoomStudy() {
  const [studio,setStudio]=useState(false);
  const [history,setHistory]=useState<ObjectId[]>([]);
  const focus=history.at(-1)??null;
  const [chair,setChair]=useState(true),[drawer,setDrawer]=useState(false);
  const [flowers,setFlowers]=useState<Flowers>('cosmos'),[vase,setVase]=useState<Vase>('porcelain');
  const [narrow,setNarrow]=useState(false);
  const studioToggle=useRef<HTMLButtonElement>(null);
  const frame=useRef<SVGSVGElement>(null);
  useEffect(()=>{
    const screen=matchMedia('(max-width: 700px)');
    const resize=()=>setNarrow(screen.matches);
    resize();screen.addEventListener('change',resize);
    return ()=>screen.removeEventListener('change',resize);
  },[]);
  function select(id:ObjectId) {
    setHistory(prior=>prior.at(-1)===id?prior:[...prior,id]);
  }
  function interact(id:ObjectId) {
    select(id);
    if(id==='drawer')setDrawer(value=>!value);
    if(id==='vase'||id==='flowers'||id==='chair')setStudio(true);
  }
  function back() {
    const prior=focus;
    setHistory(items=>items.slice(0,-1));
    if(prior) frame.current?.querySelector<SVGElement>('[data-node="'+prior+'"] > [role="button"]')?.focus({preventScroll:true});
  }
  function leaveStudio() {
    setStudio(false);
    studioToggle.current?.focus({preventScroll:true});
  }
  const ceiling = vase==='celadon'? -93 : -81;
  return <main className={styles.page} onKeyDown={e=>{
    if(e.key==='Escape'){if(studio)leaveStudio();else if(focus)back();}
  }}>
    <header className={styles.mast}><Link href="/" className={styles.wordmark}>Dear <i>Tomorrow.</i></Link>
      <Link href="/memory-books" className={styles.collection}>← Memory Books</Link></header>
    <div className={styles.titleRow}><div><p className={styles.kicker}>Living World <span> / </span> Room study</p>
      <h1>The reading nook</h1></div>
      <button ref={studioToggle} type="button" className={styles.studioButton} aria-controls="room-tools" aria-expanded={studio} onClick={()=>setStudio(s=>!s)}>
        <svg width="17" height="17" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M3 6h14M3 14h14" stroke="currentColor"/><path d="M7 3v6m6 2v6" stroke="currentColor" strokeWidth="3"/></svg>
        {studio?'Close Studio':'Room Studio'}</button></div>
    <div className={styles.layout} data-studio={studio}>
      <section className={styles.canvasArea} aria-label="Painted reading room">
        <svg ref={frame} viewBox={'0 0 '+world.width+' '+world.height} className={styles.scene} aria-label="A sunset mountain view from a wooden room with a writing desk and two sleeping cats">
          <defs><radialGradient id="room-contact"><stop stopColor="#391b15" stopOpacity=".65"/><stop offset="1" stopColor="#391b15" stopOpacity="0"/></radialGradient></defs>
          <g className={styles.camera} style={{transform:camera(focus,narrow)}}>
            <Painted name="room" x={0} y={0} w={1670} h={941}/>
            <g transform={local('bench')}>
              <Target id="tabby" onPick={interact} path="M-70 -4Q-70 -15 -63 -23L-67 -40L-54 -34Q-13 -64 34 -46Q74 -38 72 -11Q59 8 1 3Z">
                <ellipse cy="0" rx="81" ry="10" fill="url(#room-contact)"/><Painted name="tabby" x={-69} y={-55} w={141} h={57}/>
              </Target>
            </g>
            <g transform={local('rug')}>
              <Target id="ginger" onPick={interact} path="M-88 -5L-87 -32L-81 -60L-64 -49Q-31 -87 23 -78Q93 -75 91 -22Q94 8 41 3Z">
                <ellipse cy="0" rx="103" ry="13" fill="url(#room-contact)"/><Painted name="ginger" x={-91} y={-81} w={183} h={83}/>
              </Target>
            </g>
            <g transform={local('desk')}>
              <g transform={local('vase')} data-node="vase">
                <ellipse cy="0" rx="49" ry="8" fill="url(#room-contact)"/>
                <Painted name={vase} x={vase==='porcelain'?-54:-31} y={ceiling-8} w={vase==='porcelain'?108:62} h={-ceiling+9}/>
                <path className={styles.target} d="M-28 -80Q-74 -91 -49 -42L-39 -38Q-35 6 0 2Q39 6 42 -42Q72 -76 35 -80Z"
                  tabIndex={0} role="button" aria-label="Explore Desk vase" onClick={()=>interact('vase')} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();interact('vase')}}}/>
                <g transform={'translate(0 '+(ceiling+81)+')'}>
                  <Target id="flowers" onPick={interact} path="M-6 0Q-19 -35 -63 -55L-90 -71Q-84 -119 -28 -111Q20 -142 68 -109Q95 -96 85 -65L29 -38L6 0Z">
                    <Painted name={flowers} x={-91} y={-120} w={182} h={119}/>
                  </Target>
                </g>
              </g>
              <Target id="drawer" onPick={interact} path={drawer?'M1 28L152 2L214 34L214 91L63 119L1 84Z':'M1 28L153 2L153 60L2 89Z'}>
                <Drawer open={drawer}/>
              </Target>
            </g>
            {chair&&<Target id="chair" onPick={interact} path="M2 217L89 163L156 29Q235 -11 340 4L367 39L320 235L351 342L4 349Z">
              <Painted name="chair" x={0} y={0} w={371} h={501}/>
            </Target>}
          </g>
        </svg>
        <div className={styles.caption}><output aria-live="polite">{focus?label(focus):'Full room'}{focus==='drawer'?' · '+(drawer?'Open · one study note':'Closed'):''}</output>
          <div>{history.length>1&&<button onClick={back}>Previous view</button>}
            {focus&&<button onClick={()=>{setHistory([]);studioToggle.current?.focus({preventScroll:true})}}>↶ Full room</button>}</div></div>
      </section>
      <aside id="room-tools" className={styles.inspector} hidden={!studio} aria-label="Room Studio">
        <h2>Room Studio</h2><p>Try an arrangement. Changes last for this visit.</p>
        <fieldset className={styles.choices}><legend>Writing chair</legend><button aria-pressed={chair} onClick={()=>{setChair(v=>!v);select('chair')}}>{chair?'Remove chair':'Restore chair'}</button></fieldset>
        <Switches title="Desk vase" choices={variants.vase} value={vase} choose={v=>{setVase(v);select('vase')}}/>
        <Switches title="Flowers" choices={variants.flowers} value={flowers} choose={v=>{setFlowers(v);select('flowers')}}/>
        <fieldset className={styles.choices}><legend>Keepsake drawer</legend><button aria-expanded={drawer} onClick={()=>interact('drawer')}>{drawer?'Close drawer':'Open drawer'}</button></fieldset>
      </aside>
    </div>
    <nav aria-label="Focus on a room object" className={styles.views}>
      <span>Look closer</span>{objects.map(id=><button key={id} aria-pressed={focus===id} onClick={()=>select(id)}>{label(id)}</button>)}
    </nav>
    <p className={styles.footnote}>Fictional room study. The books, photographs and note belong to this illustration.</p>
  </main>;
}
