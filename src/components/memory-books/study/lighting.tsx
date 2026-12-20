import { useEffect, useState, useRef, type CSSProperties, type PointerEvent } from 'react';
import { clamp, place, sunlight, type Coordinates, type StudyState, type UpdateRoom } from './study-model';
import s from './study.module.css';

export function useLight(active=true) {
  const [now,setNow]=useState(()=>new Date());
  const [coords,setCoords]=useState<Coordinates>();
  const [message,setMessage]=useState('');
  const request=useRef(0);
  useEffect(()=>{
    if(!active)return;
    function refresh(){if(!document.hidden)setNow(new Date());}
    refresh();
    const timer=setInterval(refresh,30000);
    document.addEventListener('visibilitychange',refresh);
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',refresh);};
  },[active]);
  function matchSun() {
    const id=++request.current;
    if(coords){setCoords(undefined);setMessage('');return;}
    if(!navigator.geolocation){setMessage('Location unavailable. Using local time.');return;}
    setMessage('Finding local sunlight…');
    navigator.geolocation.getCurrentPosition(p=>{
      if(id!==request.current)return;
      setCoords({lat:Math.round(p.coords.latitude),lon:Math.round(p.coords.longitude)});
      setMessage('');
    },()=>{if(id===request.current)setMessage('Location unavailable. Using local time.');},
    {timeout:12000,maximumAge:1800000});
  }
  const auto=sunlight(now,coords);
  return { ...auto, matchSun,message,solar:!!coords,clock:now.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}) };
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
    '--shade':(1-light.night*.48)*(1-dark*.27), '--fill':1-dark*.29,
    '--noon':light.midday,'--lamp':room.lamp?1:0,
    '--night':light.night,'--daylight':(1-light.night)*(1-dark),
    '--wind':room.windows.some(Boolean)?1:0,
  } as CSSProperties;
}

export function ReadingDesk({room,light}:{room:StudyState;light:ReturnType<typeof useLight>}) {
  return <div className={s.scenery+' '+s.study} style={lightStyle(room,light)} inert aria-hidden data-paused={room.paused}>
    <div className={s.room}>
      <div className={s.backdrop}><Layers light={light}/></div>
      <WindowSet room={room} update={()=>{}}/>
    </div>
    <div className={s.closeup}><div className={s.tabletop}/></div>
  </div>;
}
function Drapery({room,update,index}:{index:number}&Props) {
  const right=index===1;
  const label=right?'Right':'Left';
  const start=useRef<{x:number;value:number;range:number} | null>(null);
  const dragged=useRef(false);
  const [pending,setPending]=useState<number>();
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
  const w=119+value*440;
  return <button className={s.curtain} data-side={index} data-dragging={pending!==undefined}
    style={place([right?1200-w:94,64,w,465])}
    aria-label={label+' curtain'} aria-pressed={value>.5}
    title={label+' curtain · Pull or click'} onPointerDown={e=>{
      if(!e.isPrimary || e.button!==0)return;
      dragged.current=false;
      e.currentTarget.setPointerCapture(e.pointerId);
      start.current={x:e.clientX,value,range:e.currentTarget.offsetWidth/w*440*(right?-1:1)};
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
    <span className={s.fabric} style={{'--gather':1-value} as CSSProperties}/>
    <span className={s.rings}>{Array.from({length:10},(_,i)=><i key={i}/>)}</span>
    <span className={s.tie} style={{opacity:clamp(1-10*value)}}/>
  </button>;
}

export function WindowSet({room,update}:Props) {
  return <>
    <div className={s.sky} style={place([153,100,988,398])} aria-hidden>
      <span/><span/>
    </div>
    <div className={s.windows} style={place([148,94,1000,410])}>
      {room.windows.map((isOpen,i)=>{
        const name=['Left','Middle','Right'][i]+' window';
        return <button key={i} className={s.window} aria-label={name} title={(isOpen?'Close ':'Open ')+name.toLowerCase()}
          aria-pressed={isOpen} onClick={()=>update({windows:room.windows.map((v,j)=>i===j?!v:v)})}>
          <span className={s.sash}>
            <span className={s.glass}/>
            <span className={s.reveal}/>
            <i/>
          </span>
        </button>;
      })}
    </div>
    <span className={s.rod} style={place([87,51,1122,10])}/>
    {[0,1].map(i=><Drapery key={i} room={room} update={update} index={i}/>)}
  </>;
}

export function Lamp({room,update,adjust}:{adjust:()=>void}&Props) {
  const start=useRef<{x:number;range:number}|null>(null);
  const dragged=useRef(false);
  const [pending,setPending]=useState<number>();
  const aim=pending??room.aim;
  return <>
    <span aria-hidden className={s.beam} style={{...place([0,430,820,250]),opacity:room.lamp?1:0,transform:'skewX('+((aim-35)*.88)+'deg)'}}/>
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
      <span className={s.bulb} style={{opacity:room.lamp?1:0}}/>
    </button>
  </>;
}
