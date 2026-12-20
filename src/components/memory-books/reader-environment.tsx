'use client';
import {useEffect,useState} from 'react';
import s from './reader-environment.module.css';
export function useEnvironment(id:string,desk=false){
  const [scene,setScene]=useState(desk?'study':'morning');
  useEffect(()=>{
    if(desk)return;
    try{
      const v=sessionStorage.getItem('dt-scene:'+id);
      if(v&&['morning','candle','rain'].includes(v))setScene(v);
    }catch{}
  },[id,desk]);
  return {scene,choose:(v:string)=>{
    setScene(v);
    if(v!=='study')try{sessionStorage.setItem('dt-scene:'+id,v);}catch{}
  }};
}
export function ReaderEnvironment({ scene, choose, desk=false }: { scene: string; choose: (value: string) => void; desk?:boolean }) {
  const [paused, setPaused] = useState(false);
  return <>
    <nav className={s.picker} aria-label="Reading environment">
      {desk && <button aria-pressed={scene==='study'} onClick={()=>choose('study')}>At the desk</button>}
      {[['morning', 'Morning Sun'], ['candle', 'Candlelight'], ['rain', 'Rainy Afternoon']].map(([value, label]) =>
        <button key={value} aria-pressed={scene === value} onClick={() => choose(value)}>{label}</button>
      )}
      {scene!=='study' && <button type="button" aria-pressed={paused} onClick={() => setPaused(value => !value)}>Pause scene motion</button>}
    </nav>
    {scene!=='study' && <ReadingAtmosphere scene={scene} paused={paused}/>}
  </>;
}

export function ReadingAtmosphere({ scene, paused }: { scene: string; paused: boolean }) {
  return <div className={s.decor} data-paused={paused} aria-hidden="true">
    <div className={s.table}/>
    {scene === 'candle' ? <div className={s.candle}>
      <i className={s.glow}/><i className={s.flame}/><i className={s.wick}/><div className={s.wax}/><div className={s.saucer}/>
    </div> : scene === 'rain' ? <div className={s.window}><i className={s.rainDrops}/></div> :
      <div className={s.sun}/>}
  </div>;
}
