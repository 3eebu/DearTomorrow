import { useCallback, useEffect, useLayoutEffect, useState, useRef, type CSSProperties, type PointerEvent } from 'react';
import { clamp, linen, place, sunlight, type Coordinates, type StudyState, type UpdateRoom } from './study-model';
import { Garland } from './ornaments';
import s from './study.module.css';

function deviceClock() {
  const now=new Date();
  // Capture the offset now. A later zone change can also affect old Date objects.
  return {now,minute:Math.floor(now.getTime()/60000),offset:now.getTimezoneOffset()};
}

export function useLight(active=true) {
  const [clock,setClock]=useState(deviceClock);
  const lastClock=useRef(clock);
  const [coords,setCoords]=useState<Coordinates>();
  const [message,setMessage]=useState('');
  const request=useRef(0);
  const refresh=useCallback(()=>{
    const next=deviceClock();
    if(next.minute===lastClock.current.minute && next.offset===lastClock.current.offset)return;
    lastClock.current=next;
    setClock(next);
  },[]);
  useEffect(()=>{
    if(!active)return;
    // There is no portable clock-change event. Check only while visible and
    // wake immediately when the user returns from the device settings.
    let timer:number|undefined;
    function visibility(){
      window.clearInterval(timer);
      if(document.hidden)return;
      refresh();
      timer=window.setInterval(refresh,250);
    }
    visibility();
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('focus',refresh);
    window.addEventListener('pageshow',refresh);
    return ()=>{
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange',visibility);
      window.removeEventListener('focus',refresh);
      window.removeEventListener('pageshow',refresh);
    };
  },[active,refresh]);
  function matchSun() {
    refresh();
    const id=++request.current;
    if(coords){setCoords(undefined);setMessage('');return;}
    if(!navigator.geolocation){setMessage('Location unavailable. Using local time.');return;}
    setMessage('Finding local sunlight…');
    navigator.geolocation.getCurrentPosition(p=>{
      if(id!==request.current)return;
      refresh();
      setCoords({lat:Math.round(p.coords.latitude),lon:Math.round(p.coords.longitude)});
      setMessage('');
    },()=>{if(id===request.current)setMessage('Location unavailable. Using local time.');},
    {timeout:12000,maximumAge:1800000});
  }
  const auto=sunlight(clock.now,coords);
  return { ...auto, refresh,matchSun,message,solar:!!coords,clock:clock.now.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}) };
}

export function Layers({light}:{light:ReturnType<typeof sunlight>}) {
  return <>
    <span className={s.day}/>
    {light.dawn>0 && <span className={s.dawn} style={{opacity:light.dawn}}/>}
    {light.night>0 && <span className={s.night} style={{opacity:light.night}}/>}
  </>;
}

type Props={room:StudyState;update:UpdateRoom};
export function lightStyle(room:StudyState,light:ReturnType<typeof useLight>) {
  const dark=(room.curtains[0]+room.curtains[1])/2;
  return {
    '--shade':1-light.night*.46, '--curtains':dark,
    '--noon':light.midday,'--lamp':room.lamp?1:0,'--aim':room.aim/100,
    '--dawn':light.dawn*(1-light.night),
    '--cast':light.direction,
    '--night':light.night,
    '--wind':room.windows.some(Boolean)?1:0,
  } as CSSProperties;
}

// The desk only exposes a strip of the view. Keep the interactive study
// mounted at its original scale and frame just the windows above the desk.
export function DeskWindows({room,light}:{room:StudyState;light:ReturnType<typeof useLight>}) {
  return <div className={s.room}>
    <div className={s.backdrop}><Layers light={light}/></div>
    <WindowSet room={room} update={()=>{}} scenery/>
  </div>;
}

export function ReadingDesk({room,light}:{room:StudyState;light:ReturnType<typeof useLight>}) {
  return <div className={s.scenery+' '+s.study} style={lightStyle(room,light)} inert aria-hidden data-paused={room.paused}>
    <DeskWindows room={room} light={light}/>
    <div className={s.closeup}><div className={s.tabletop}/></div>
  </div>;
}
const curtainWidth=(value:number)=>119+value*440;

function Drapery({room,update,index,pending,setPending}:Props & {
  index:number;pending?:number;setPending:(value?:number)=>void
}) {
  const right=index===1;
  const label=right?'Right':'Left';
  const start=useRef<{x:number;value:number;range:number} | null>(null);
  const dragged=useRef(false);
  const value=pending??room.curtains[index];
  function move(x:number){
    const curtains=room.curtains.slice();
    curtains[index]=clamp(x);
    update({curtains});
  }
  function drag(event:PointerEvent<HTMLButtonElement>) {
    if(!start.current)return;
    const dx=event.clientX-start.current.x;
    if(Math.abs(dx)>4)dragged.current=true;
    if(dragged.current)setPending(clamp(start.current.value+dx/start.current.range));
  }
  const w=curtainWidth(value);
  const rail=useRef<HTMLButtonElement>(null);
  const previous=useRef(w);
  // Lay out the fabric, rings and tie once per click. The previous visible
  // width includes any unfinished pull interrupted by a second click.
  useLayoutEffect(()=>{
    const el=rail.current;
    const before=previous.current;
    previous.current=w;
    if(!el || pending!==undefined || room.paused || before===w)return;
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    if(motion.matches)return;
    const scale=before/w;
    const pull=el.animate([{transform:'scaleX('+scale+')'},{transform:'scaleX(1)'}],
      {duration:460,easing:'cubic-bezier(.22,.74,.2,1)'});
    const cancel=()=>pull.cancel();
    motion.addEventListener('change',cancel);
    return ()=>{
      if(pull.playState==='running'){
        previous.current=w*new DOMMatrix(getComputedStyle(el).transform).a;
      }
      motion.removeEventListener('change',cancel);
      cancel();
    };
  },[w,pending,room.paused]);
  return <button ref={rail} data-breeze={room.windows.some(Boolean)} className={s.curtain} data-side={index} data-dragging={pending!==undefined}
    style={place([right?1200-w:94,64,w,465])}
    aria-label={label+' curtain'} aria-pressed={value>.5}
    title={label+' curtain · Pull or click'} onPointerDown={e=>{
      if(!e.isPrimary || e.button!==0)return;
      dragged.current=false;
      e.currentTarget.setPointerCapture(e.pointerId);
      // A user can catch the curtain partway through a click animation.
      const unit=e.currentTarget.parentElement!.getBoundingClientRect().width/1672;
      const current=clamp((e.currentTarget.getBoundingClientRect().width/unit-119)/440);
      start.current={x:e.clientX,value:current,range:unit*440*(right?-1:1)};
    }} onPointerMove={drag} onPointerUp={()=>{
      if(pending!==undefined)move(value);
      start.current=null;
      setPending(undefined);
    }} onPointerCancel={()=>{start.current=null;setPending(undefined);}}
    onClick={e=>{if(!e.detail||!dragged.current)move(value>.5?0:1);}}
    onKeyDown={e=>{
      if(['ArrowLeft','ArrowRight'].includes(e.key)){
        e.preventDefault();
        move(value+((e.key==='ArrowLeft')===right ? .1 : -.1));
      }
    }}>
    <span className={s.fabric} style={{'--gather':1-value,'--dye':linen[room.fabric]} as CSSProperties}>
      <span className={s.hem}/>
    </span>
    <span className={s.rings}>{Array.from({length:10},(_,i)=><i key={i}/>)}</span>
    <span className={s.tie} style={{opacity:clamp(1-10*value)}}/>
  </button>;
}

export function WindowSet({room,update,scenery}:Props & {scenery?:boolean}) {
  // During a pull only the windows and the projected light need to change.
  // The rest of the room and the saved preferences update on release.
  const [left,setLeft]=useState<number>();
  const [right,setRight]=useState<number>();
  return <>
    <div className={s.sky} style={place([153,96,988,403])} aria-hidden>
      <span className={s.cloud}/><span className={s.cloud}/>
      <span className={s.stream}><i/><i/><i/></span>
      <span className={s.birch}/>
    </div>
    <div className={s.windows} style={place([148,94,1000,410])}>
      {room.windows.map((isOpen,i)=>{
        const name=['Left','Middle','Right'][i]+' window';
        return <button key={i} className={s.window} aria-label={name} title={(isOpen?'Close ':'Open ')+name.toLowerCase()}
          aria-pressed={isOpen} onClick={()=>update({windows:room.windows.map((v,j)=>i===j?!v:v)})}>
          <span className={s.sash}>
            <span className={s.glass}/>
            <span className={s.reveal}/>
            <span className={s.railDepth}/>
            <i/>
          </span>
        </button>;
      })}
    </div>
    <span className={s.rod} style={place([87,51,1122,10])}/>
    <Drapery room={room} update={update} index={0} pending={left} setPending={setLeft}/>
    <Drapery room={room} update={update} index={1} pending={right} setPending={setRight}/>
    <Garland trim={room.trim}/>
    {!scenery && <WindowLight left={left??room.curtains[0]} right={right??room.curtains[1]}
      dragging={left!==undefined||right!==undefined}/>}
  </>;
}

function WindowLight({left,right,dragging}:{left:number;right:number;dragging:boolean}) {
  const start=94+curtainWidth(left);
  const end=1200-curtainWidth(right);
  return <>
    <span className={s.curtainShade} aria-hidden data-dragging={dragging}
      style={{opacity:(left+right)*.16}}/>
    <div className={s.projection} aria-hidden data-dragging={dragging} style={{
      '--sun-start':start/1672*100+'%', '--sun-end':(1-end/1672)*100+'%',
      '--right-light':clamp((end-815)/150), '--opening':1-(left+right)/2,
    } as CSSProperties}>
      <div className={s.sunlight}>
        <span className={s.deskLight}/>
        <span className={s.seatLight}/>
        <span className={s.floorLight}/>
      </div>
      <span className={s.leafShadow}/>
    </div>
  </>;
}

export function Lamp({room,update,adjust}:{adjust:()=>void}&Props) {
  const start=useRef<{x:number;range:number}|null>(null);
  const dragged=useRef(false);
  const [pending,setPending]=useState<number>();
  const aim=pending??room.aim;
  return <>
    <span aria-hidden className={s.beam} data-aiming={pending!==undefined}
      style={{...place([0,420,840,201]),opacity:room.lamp||pending!==undefined?1:0,
        '--reach':aim/100} as CSSProperties}/>
    <button aria-label="Desk lamp" title="Lamp · Click to switch or drag to aim" aria-pressed={room.lamp}
      className={s.lamp} style={{...place([97,333,163,232]),'--tilt':(aim-35)*-.14+'deg'} as CSSProperties}
      onPointerDown={e=>{
        if(!e.isPrimary||e.button!==0)return;
        dragged.current=false;
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current={x:e.clientX,range:e.currentTarget.offsetWidth};
      }} onPointerMove={e=>{
        if(!start.current)return;
        const delta=e.clientX-start.current.x;
        if(Math.abs(delta)>4)dragged.current=true;
        if(dragged.current)setPending(Math.round(clamp(room.aim/100+delta/start.current.range)*100));
      }} onPointerUp={()=>{
        if(pending!==undefined)update({aim,lamp:true});
        start.current=null;setPending(undefined);
      }} onPointerCancel={()=>{start.current=null;setPending(undefined);}}
      onClick={e=>{
        if(e.detail && dragged.current)return;
        update({lamp:!room.lamp});adjust();
      }} onKeyDown={e=>{
        if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
          e.preventDefault();update({aim:Math.max(0,Math.min(100,aim+(e.key==='ArrowLeft'?-5:5))),lamp:true});
        }
      }}>
      <span className={s.lampStand}/><span className={s.lampHead}/>
      <span className={s.bulb} style={{opacity:room.lamp||pending!==undefined?1:0}}/>
    </button>
  </>;
}
