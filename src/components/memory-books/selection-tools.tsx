/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { fonts, type BookElement } from '@/lib/memory-books';
import { constrain, rotationAngle } from '@/lib/studio-geometry';
import s from './studio.module.css';

type Edit = (change: Partial<BookElement>, key?: string) => void;
const finishes = [
  ['plain','Borderless',0,0,'transparent'],
  ['thin','Print',3,0,'#fffdf6'],
  ['classic','Instant',5,18,'#fffcf3'],
  ['vintage','Vintage',6,20,'#e6d3af'],
] as const;
const inks = [
  ['Walnut','#493b34'],['Mulberry','#65243b'],['Forest','#384e3c'],
  ['Blue ink','#294765'],['Graphite','#252525'],['Cream','#fff7db']
] as const;
const hands = [['hand','Handwriting'],['serif','Book'],['mono','Typewriter'],['sans','Simple']] as const;

function PhotoStyles({item, photo, patch}: {
  item: BookElement; photo?: {data:string;name:string}; patch: Edit
}) {
  const framed = item.kind === 'polaroid';
  return <>
    <div className={s.finishGrid}>
      {finishes.map(([frame, label, margin, caption, paper]) =>
        <button key={frame} aria-pressed={framed ? frame===(item.frame??'classic') : frame==='plain'}
          onClick={()=>patch(frame==='plain' ? {kind:'photo',grain:0} : {
            kind:'polaroid', frame, frameMargin:margin, captionMargin:caption,
            background:paper, grain:frame==='vintage' ? .65 : .12, shadow:item.shadow??.65,
            text:!framed && item.text===photo?.name ? '' : item.text
          })}>
          <span aria-hidden style={{background:paper,padding:margin,paddingBottom:margin+caption*.6}}>
            {photo ? <img src={photo.data} alt=""/> : <i/>}
          </span>{label}
        </button>
      )}
    </div>
    {framed && (item.captionMargin??17)>0 &&
      <label className={s.captionField}>Caption
        <input value={item.text} maxLength={20000} placeholder="Write under the photo…"
          onChange={event=>patch({text:event.target.value},item.id+':caption')}/>
      </label>}
    <button aria-pressed={!!item.tape} onClick={()=>patch({tape:!item.tape})}>{item.tape?'Remove tape':'Add tape'}</button>
  </>;
}

function InkStyles({item,patch}:{item:BookElement;patch:Edit}) {
  return <>
    <div className={s.handGrid}>{hands.map(([font,label])=>
      <button key={font} style={{fontFamily:fonts[font]}} aria-pressed={item.font===font}
        onClick={()=>patch({font,italic:font==='hand'?false:item.italic})}>{label}</button>)}
    </div>
    <div className={s.inkRow}>
      {inks.map(([name,color])=><button key={color} aria-label={name} title={name} aria-pressed={item.color===color}
        onClick={()=>patch({color})}><i style={{background:color}}/></button>)}
    </div>
    <div className={s.fineTune}>
      <button aria-label="Smaller type" disabled={item.fontSize<=1} onClick={()=>patch({fontSize:Math.max(1,item.fontSize-.5)})}>A−</button>
      <button aria-label="Larger type" disabled={item.fontSize>=20} onClick={()=>patch({fontSize:Math.min(20,item.fontSize+.5)})}>A+</button>
      {(['bold','italic','underline'] as const).map((key,i)=>
        <button key={key} aria-pressed={!!item[key]} aria-label={'Toggle '+key} onClick={()=>patch({[key]:!item[key]})}>
          {[<b key="b">B</b>,<i key="i">I</i>,<u key="u">U</u>][i]}
        </button>)}
    </div>
  </>;
}

export function SelectionTools({item, photo, patch, primary, arrange, children, inspect, locked, count, layer, total}:{
  item?:BookElement; photo?:{data:string;name:string};patch:Edit; primary:ReactNode;
  arrange:ReactNode;children:ReactNode;inspect:()=>void;locked:boolean;count:number;layer:number;total:number
}) {
  const [open,setOpen]=useState('');
  const bar=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!open)return;
    const away=(event:Event)=>{
      if(!bar.current?.contains(event.target as Node))setOpen('');
      else if(event.type==='pointerdown' && (event.target as Element).closest('[data-primary]'))setOpen('');
    };
    function escape(event:KeyboardEvent){
      if(event.key!=='Escape')return;
      event.stopPropagation();
      bar.current?.querySelector<HTMLButtonElement>('[aria-expanded=true]')?.focus();
      setOpen('');
    }
    document.addEventListener('pointerdown',away,true);
    document.addEventListener('focusin',away);
    document.addEventListener('keydown',escape,true);
    return ()=>{
      document.removeEventListener('pointerdown',away,true);
      document.removeEventListener('focusin',away);
      document.removeEventListener('keydown',escape,true);
    };
  },[open]);
  function panel(label:string,content:ReactNode) {
    const active=open===label;
    return <>
      <button aria-expanded={active} aria-label={label} onClick={()=>setOpen(active?'':label)}>
        {label==='More actions'?'•••':label}
      </button>
      {active && <div role="group" aria-label={label+' options'} data-panel={label} className={s.palette}
        onClick={event=>{if(label==='More actions' && (event.target as Element).closest('button'))setOpen('');}}>
        {content}
      </div>}
    </>;
  }
  const photoSelected=item && (item.kind==='photo'||item.kind==='polaroid');
  const turn=(degrees:number)=>patch({rotation:rotationAngle(degrees,false)});
  return <div ref={bar} className={s.selectionBar} role="group" aria-label="Selection actions" data-context
    data-high={item && item.y + item.height/2 < 50}>
    <div data-primary className={s.primaryTools}>{primary}</div>
    {!locked && item && <>
      {photoSelected && panel('Frame',<PhotoStyles item={item} photo={photo} patch={patch}/>)}
      {item.sticker==='dated-postmark' && <button onClick={inspect}>Postmark</button>}
      {(item.kind==='text'||(item.kind==='note'&&!item.surprise)) && panel('Style',<InkStyles item={item} patch={patch}/>)}
      {panel('Tilt',<>
        <div className={s.fineTune}>
          <button aria-label="Tilt left" onClick={()=>turn(item.rotation-1)}>−1°</button>
          <output>{Math.round(item.rotation)}°</output>
          <button aria-label="Tilt right" onClick={()=>turn(item.rotation+1)}>+1°</button>
          <button onClick={()=>turn(0)}>Straighten</button>
        </div>
        <input aria-label="Rotation angle" type="range" min="-180" max="180" step="1" value={Math.round(item.rotation)}
          onChange={event=>patch({rotation:constrain(event.target.valueAsNumber,-180,180)},item.id+':rotate')}/>
      </>)}
    </>}
    {panel('Arrange',<>
      <small>{item?'Layer '+layer+' of '+total:count+' selected'}</small>
      <div className={s.arrangeGrid}>{arrange}</div>
    </>)}
    <button aria-label="Properties" title="Properties" onClick={()=>{setOpen('');inspect();}}>
      <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
        <path d="M2 7h5m5 0h10M2 17h11m5 0h4"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>
      </svg>
    </button>
    {panel('More actions',children)}
  </div>;
}
