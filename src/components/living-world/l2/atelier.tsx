'use client';
import Link from 'next/link';
import {useEffect,useMemo,useRef,useState} from 'react';
import {belongs,categories,collect,initial,moveVolume,places,paintedScale,textureUrl,visible,type Node,type Options,type Place} from './model';
import {pick} from './picking';
import {useCameraCache} from './camera-cache';
import {PaintDefinitions,PaintedNode,Shadow,cameraTransform} from './painting';
import {omissions,presets,type Preset} from './presets';
import styles from './atelier.module.css';

const cabinetIds=['cabinet-left','cabinet-center','cabinet-right'];
const drawerIds=['drawer-top','drawer-middle','drawer-bottom','drawer-center'];
export function Atelier(){
  const [options,setOptions]=useState<Options>(initial);
  const [hidden,setHidden]=useState<Set<string>>(()=>new Set(['moon-stars']));
  const [studio,setStudio]=useState(false),[fit,setFit]=useState(false),[pan,setPan]=useState(.44);
  const [history,setHistory]=useState<string[]>([]),[selected,setSelected]=useState('shelf');
  const [solo,setSolo]=useState(false),[guides,setGuides]=useState(false),[response,setResponse]=useState(false);
  const [shade,setShade]=useState('With artwork'),[filter,setFilter]=useState(''),[category,setCategory]=useState('All');
  const [preset,setPreset]=useState<Preset>('Assembled room'),[notice,setNotice]=useState('');
  const clickSerial=useRef(0);
  const artwork=useRef<SVGSVGElement>(null), snapshot=useRef<HTMLCanvasElement>(null);
  const [size,setSize]=useState([1280,720]);
  const panel=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),stage=useRef<HTMLDivElement>(null);
  const scene=useMemo(()=>collect(options),[options]);
  const lookup=useMemo(()=>new Map(scene.map(n=>[n.id,n])),[scene]);
  const selectedNode=lookup.get(selected)!;
  const focus=lookup.get(history.at(-1)??'');
  const camera=solo?selectedNode:focus;
  const rendered=scene.filter(n=>!n.group&&visible(n,hidden,lookup)&&(!solo||belongs(n,selected,lookup)));
  const sunlight=!solo&&shade==='With artwork'&&rendered.some(n=>n.id==='window-shadow');
  const search=scene.filter(n=>(category==='All'||category===n.category)&&(n.name+' '+n.id).toLowerCase().includes(filter.toLowerCase()));
  const cacheRevision=useMemo(()=>({scene,hidden}),[scene,hidden]);
  const canUseCache=size[0]<=850&&!studio&&!solo&&!guides&&!response&&shade==='With artwork';
  const cacheReady=useCameraCache(canUseCache,cacheRevision,artwork,snapshot);
  useEffect(()=>{
    const svg=stage.current;if(!svg)return;
    const observer=new ResizeObserver(([entry])=>setSize([entry.contentRect.width,entry.contentRect.height]));
    observer.observe(svg);return ()=>observer.disconnect();
  },[]);
  function edit<K extends keyof Options>(key:K,value:Options[K]){
    setOptions(previous=>({...previous,[key]:value}));
  }
  function toggleFurniture(ids:string[]){
    setOptions(prev=>{
      const open=new Set(prev.openFurniture);
      const closing=ids.every(id=>open.has(id));
      for(const id of ids){if(closing)open.delete(id);else open.add(id);}
      return {...prev,openFurniture:[...open]};
    });
  }
  function toggle(key:string){
    setHidden(current=>{const next=new Set(current);if(next.has(key))next.delete(key);else next.add(key);return next;});
  }
  function select(id:string){
    setSelected(id);setHistory(h=>h.at(-1)===id?h:[...h,id]);setNotice('');
  }
  function setPanel(open:boolean){
    setStudio(open);if(open)requestAnimationFrame(()=>panel.current?.focus());else trigger.current?.focus();
  }
  function apply(value:Preset){
    setPreset(value);setHidden(new Set([...omissions(value,scene,lookup),'moon-stars']));setSolo(false);setShade('With artwork');setGuides(false);setResponse(false);setNotice('');
    setHistory([]);setFit(true);
    if(value==='Assembled room'){setOptions(initial);setSelected('shelf');setPan(.44);setFit(false);}
    if(value==='Empty bookshelf')select('shelf');
    if(value==='Bare desktop')select('desk');
    if(value==='Bare bench')select('bench');
    if(value==='Mountain layers')select('outside');
    if(value==='Vases and flowers')select('desk-vase');
    if(value==='Storage parts'){setOptions(p=>({...p,openFurniture:[...drawerIds,...cabinetIds],chest:true,gift:true}));select('chest');}
  }
  function hit(node:Node){
    const fitted=[...drawerIds,...cabinetIds].find(id=>belongs(node,id,lookup));
    if(fitted){select(fitted);toggleFurniture([fitted]);return;}
    if(node.id.startsWith('chest-')){select('chest');edit('chest',!options.chest);return;}
    if(node.id.startsWith('gift-')){select('gift-box');edit('gift',!options.gift);return;}
    select(node.id);
    if(node.tag==='volume')edit('pulled',options.pulled===node.id?null:node.id);
  }
  function moveBook(row:Place){
    const next=moveVolume(options.books,selected,row);
    setNotice(next===options.books?'This shelf has no free slot for that volume.':'Placed on the '+row+' shelf.');
    edit('books',next);
  }
  const fittedSelection=[...drawerIds,...cabinetIds].find(id=>belongs(selectedNode,id,lookup));
  const focusTitle=solo?'Isolated · '+selectedNode.name:focus?.name??'Sunset reading nook';
  return <main className={styles.room} onKeyDown={e=>{
    if(e.key==='Escape'){if(solo)setSolo(false);else if(studio)setPanel(false);else setHistory(h=>h.slice(0,-1));}
  }}>
    <h1 className={styles.sr}>Sunset reading nook</h1>
    <div ref={stage} className={styles.stage} data-checker={solo||shade==='Shadows only'}>
    <div className={styles.camera} data-room-camera="" data-cache-ready={cacheReady?'true':undefined}
      onTransitionRun={e=>{
        if(e.target!==e.currentTarget)return;
        e.currentTarget.style.willChange='transform';
        if(cacheReady){
          e.currentTarget.dataset.travelFrame='cached';
          e.currentTarget.dataset.usedCameraCache='true';
        }
      }}
      onTransitionEnd={e=>{
        if(e.target!==e.currentTarget)return;
        delete e.currentTarget.dataset.travelFrame;
        e.currentTarget.style.removeProperty('will-change');
      }}
      onTransitionCancel={e=>{
        if(e.target!==e.currentTarget)return;
        delete e.currentTarget.dataset.travelFrame;
        e.currentTarget.style.removeProperty('will-change');
      }}
      onClick={async e=>{
        const transform=artwork.current?.getScreenCTM();
        if(!transform)return;
        const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(transform.inverse());
        const serial=++clickSerial.current, target=await pick(rendered,point.x,point.y);
        if(serial===clickSerial.current&&target)hit(target);
      }}
      style={{transform:cameraTransform(camera?.box,size[0],size[1],fit,pan,solo?5:3.3,solo,paintedScale(camera))}}>
    <canvas ref={snapshot} className={styles.travelFrame} aria-hidden="true"/>
    <svg ref={artwork} width="1670" height="941" viewBox="0 0 1670 941" aria-label="Painted reading room" role="img">
      <PaintDefinitions/>
      <g>
        {rendered.map(n=><g key={n.id} data-instance={n.id} pointerEvents={['ambient','glow','mist','window','glass'].includes(n.effect??'')?'none':undefined} className={styles.art}>
          {n.shade&&shade!=='Artwork only'&&<Shadow n={n}/>}
          {(n.effect==='shelf-shadow'?shade!=='Artwork only':shade!=='Shadows only')&&<PaintedNode n={solo&&n.id===selected?{...n,opacity:1}:n} response={response} sunlight={sunlight}/>}
        </g>)}
        {guides&&<g pointerEvents="none" aria-hidden="true">{rendered.filter(n=>n.id===selected||(!solo&&search.includes(n)&&n.category===category)).map(n=><g key={n.id}>
          <rect x={n.box[0]} y={n.box[1]} width={n.box[2]} height={n.box[3]} fill="none" stroke="#fff0a5" strokeWidth="1.5" vectorEffect="non-scaling-stroke"/>
          <circle cx={n.box[0]+n.box[2]/2} cy={n.box[1]+n.box[3]} r="3" fill="#941e48" stroke="white"/></g>)}</g>}
        {guides&&selectedNode.joint&&<g stroke="#57213b" strokeWidth="2.5" fill="#ffe4ab" pointerEvents="none">
          <line x1={selectedNode.joint.from[0]} y1={selectedNode.joint.from[1]} x2={selectedNode.joint.to[0]} y2={selectedNode.joint.to[1]}/>
          {[selectedNode.joint.from,selectedNode.joint.to].map(([x,y])=><circle key={x+','+y} cx={x} cy={y} r="3.5"/>)}</g>}
        {guides&&selectedNode.group&&<rect x={selectedNode.box[0]} y={selectedNode.box[1]} width={selectedNode.box[2]} height={selectedNode.box[3]} stroke="#ffdc99" strokeDasharray="4 3" fill="none"/>}
      </g>
    </svg></div></div>
    <div className={styles.top}><Link href="/memory-books">← Memory Books</Link>
      <button ref={trigger} aria-expanded={studio} aria-controls="atelier-tools" onClick={()=>setPanel(!studio)}>{studio?'Close Studio':'Room Studio'}</button></div>
    <div className={styles.dock}>
      <output aria-live="polite">{focusTitle}</output>
      <div className={styles.travel}>
        {(focus||solo)&&<button onClick={()=>{setSolo(false);setHistory(h=>h.slice(0,-1))}}>← Back</button>}
        <button onClick={()=>{setHistory([]);setSolo(false);setFit(true)}}>Full room</button>
        <button onClick={()=>{setSolo(false);select('desk')}}>Desk</button>
        <button onClick={()=>{setSolo(false);select('shelf')}}>Bookshelf</button>
        <button onClick={()=>{setSolo(false);select('outside')}}>Window</button>
      </div>
      {size[0]<600&&!focus&&!fit&&!studio&&<label className={styles.pan}>Look around <input aria-label="Pan across the room" type="range" min="0" max="1" step=".01" value={pan} onChange={e=>setPan(Number(e.target.value))}/></label>}
    </div>
    <div className={styles.panel} id="atelier-tools" ref={panel} tabIndex={-1} hidden={!studio} aria-label="Room Studio">
      <h2>Room Studio</h2><p>Fictional study objects. Edits last for this visit.</p>
      <label>Room view<select aria-label="Room view" value={preset} onChange={e=>apply(e.target.value as Preset)}>{presets.map(p=><option key={p}>{p}</option>)}</select></label>
      <button onClick={()=>apply('Assembled room')}>Restore complete room</button>
      <details open><summary>Objects and surfaces</summary>
        <label>Category<select aria-label="Category" value={category} onChange={e=>setCategory(e.target.value)}><option>All</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
        {category!=='All'&&<button onClick={()=>toggle(category)}>{hidden.has(category)?'Show':'Hide'} category</button>}
        <label>Find an object<input type="search" value={filter} onChange={e=>setFilter(e.target.value)}/></label>
        <div className={styles.list}>{search.map(n=><div key={n.id}>
          <input data-object-id={n.id} aria-label={'Show '+n.name} type="checkbox" checked={!hidden.has(n.id)} onChange={()=>toggle(n.id)}/>
          <button aria-pressed={selected===n.id} onClick={()=>select(n.id)}>{n.name}</button></div>)}
          {!search.length&&<p>No matching objects.</p>}</div>
      </details>
      <h3>{selectedNode.name}</h3>
      <p>{selectedNode.category}{selectedNode.joint?' · '+selectedNode.joint.kind:''}{selectedNode.parent?' · '+(lookup.get(selectedNode.parent)?.name??selectedNode.parent):''}{selectedNode.surface?' · '+(lookup.get(selectedNode.surface)?.name??selectedNode.surface):''}</p>
      <div className={styles.actions}><button aria-pressed={solo} onClick={()=>{setHidden(prev=>{const h=new Set(prev);let n:Node|undefined=selectedNode;while(n){h.delete(n.id);h.delete(n.category);n=n.parent?lookup.get(n.parent):undefined;}return h;});setSolo(!solo)}}>{solo?'Return to room':'Isolate artwork'}</button>
        <button onClick={()=>toggle(selected)}>{hidden.has(selected)?'Show object':'Hide object'}</button></div>
      {fittedSelection&&<button aria-pressed={options.openFurniture.includes(fittedSelection)} onClick={()=>toggleFurniture([fittedSelection])}>{options.openFurniture.includes(fittedSelection)?'Close':'Open'} selected {fittedSelection.startsWith('drawer')?'drawer':'cabinet'}</button>}
      {selectedNode.tag==='volume'&&<div><label>Study volume shelf<select aria-label="Study volume shelf" value={options.books.find(b=>b.id===selected)?.row} onChange={e=>moveBook(e.target.value as Place)}>{places.map(r=><option key={r}>{r}</option>)}</select></label>
        <button onClick={()=>edit('pulled',options.pulled===selected?null:selected)}>{options.pulled===selected?'Return volume':'Pull forward'}</button></div>}
      <details><summary>Arrangements and storage poses</summary>
        <label>Desk vase<select aria-label="Desk vase" value={options.vase} onChange={e=>edit('vase',e.target.value as Options['vase'])}><option>porcelain</option><option>celadon</option></select></label>
        <label>Desk bouquet<select aria-label="Desk bouquet" value={options.flowers} onChange={e=>edit('flowers',e.target.value as Options['flowers'])}><option>cosmos</option><option>lavender</option></select></label>
        <div className={styles.actions}><button aria-pressed={options.openFurniture.includes('drawer-top')} onClick={()=>toggleFurniture(['drawer-top'])}>{options.openFurniture.includes('drawer-top')?'Close':'Open'} drawer</button>
          <button aria-pressed={cabinetIds.every(id=>options.openFurniture.includes(id))} onClick={()=>toggleFurniture(cabinetIds)}>{cabinetIds.every(id=>options.openFurniture.includes(id))?'Close':'Open'} cabinets</button>{(['chest','gift'] as const).map(k=><button key={k} aria-pressed={options[k]} onClick={()=>edit(k,!options[k])}>{options[k]?'Close':'Open'} {k}</button>)}</div>
      </details>
      <details><summary>Inspect painting</summary>
        <label>Shadow pass<select aria-label="Shadow pass" value={shade} onChange={e=>setShade(e.target.value)}>{['With artwork','Artwork only','Shadows only'].map(v=><option key={v}>{v}</option>)}</select></label>
        <label className={styles.check}><input type="checkbox" checked={guides} onChange={e=>setGuides(e.target.checked)}/> Bounds and contact anchors</label>
        <label className={styles.check}><input type="checkbox" checked={response} onChange={e=>setResponse(e.target.checked)}/> Material highlight study</label>
        {selectedNode.art&&<a href={textureUrl(selectedNode.art)} target="_blank" rel="noreferrer">Inspect native texture ↗</a>}
      </details>
      <output>{notice}</output><Link href="/lab/living-world">Earlier room study →</Link>
    </div>
  </main>;
}
