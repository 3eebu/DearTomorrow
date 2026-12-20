import { memo, useId } from 'react';
import { place, type Finishes } from './study-model';
import s from './study.module.css';

type Trim = Finishes['trim'];

// The ornaments share the same curve as the thread, including in the swatches.
export const Garland=memo(function Garland({trim,sample=false}:{trim:Trim;sample?:boolean}) {
  const id=useId();
  if(trim==='Bare')return null;
  const lights=trim==='Fireflies';
  const leaves=trim==='Olive';
  const count=leaves?15:lights?9:5;
  const spans=sample?1:3;
  return <svg className={sample?s.trimSample:s.garland} data-lit={lights||undefined} aria-hidden="true"
    style={sample?undefined:place([179,55,936,112])}
    viewBox={sample?'-6 -10 324 125':'0 0 936 112'} preserveAspectRatio="none" fill="none">
    <defs>
      <linearGradient id={id+'gold'} x2=".94" y2=".27">
        <stop stopColor="#8f5421"/><stop offset=".3" stopColor="#ffeca2"/>
        <stop offset=".55" stopColor="#d69440"/><stop offset="1" stopColor="#ffda77"/>
      </linearGradient>
      <radialGradient id={id+'glow'}>
        <stop stopColor="#fff4aa"/><stop offset=".26" stopColor="#ffbf54" stopOpacity=".47"/>
        <stop offset="1" stopColor="#ff931a" stopOpacity="0"/>
      </radialGradient>
    </defs>
    {Array.from({length:spans},(_,j)=>{
      const dip=j===1?65:53;
      return <g key={j} transform={'translate('+312*j+' 0)'}>
        <path d={'M0 0 Q156 '+dip*2+' 312 0'} stroke="#4e301c" strokeWidth={leaves?2.6:1.65}/>
        <path d={'M0 0 Q156 '+dip*2+' 312 0'} stroke="#ffcf7b" strokeWidth=".65" transform="translate(0 -1)"/>
        {[0,312].map(x=><ellipse key={x} cx={x} rx="3" ry="7" stroke="#74461d" strokeWidth="1.6" fill={'url(#'+id+'gold)'}/>)}
        {Array.from({length:count},(_,i)=>{
          const t=(i+.5)/count;
          const y=4*dip*t*(1-t);
          const len=i%2?10:17+(i+j*2)%6;
          return <g key={i} transform={'translate('+312*t+' '+y+')'}>
            {lights?<g transform={'rotate('+(i%2?12:-9)+')'}>
              <path d="M0 0v7" stroke="#674326" strokeWidth="3"/>
              <circle cy="11" r="24" fill={'url(#'+id+'glow)'} className={s.halo}/>
              <ellipse cy="10" ry="5.4" rx="4" stroke="#efab42" fill="#fffdda"/>
            </g>:leaves?<g transform={'rotate('+((i%2?33:-25)+13*Math.sin(i*5+j))+') scale('+(0.9+0.14*Math.sin(i*4+j))+')'}>
              <path d="M0 0Q-2 16 7 26Q20 8 0 0" fill={i%3?'#526132':'#7c7933'} stroke="#434923"/>
              <path d="M0 0Q8 8 7 26" stroke="#b9bb69"/>
              <path d="M1 1Q-15 -1 -19 -13Q-5 -16 1 1" fill={i%2?'#697738':'#88944b'} stroke="#565a30"/>
              {i%3===1 && <circle cx="-5" cy="3" r="3.4" fill="#8b3630" stroke="#71341d"/>}
            </g>:<g stroke="#895821" fill={'url(#'+id+'gold)'}>
              <path d={'M0 0v'+len} strokeWidth="1.3"/>
              <circle cy="1" r="2.8"/>
              <path transform={'translate(0 '+(len+9)+')'} strokeLinejoin="round"
                d={i===2 && (sample||j===1)?'M5 -13A14 14 0 1 0 13 7Q-6 8 5 -13Z':
                  i===2?'M0 -15 3 -4 10 -10 5 -2 14 0 5 2 10 10 3 4 0 15 -3 4 -10 10 -5 2 -14 0 -5 -2 -10 -10 -3 -4Z':
                  'M0 -10 3 -3 10 0 3 3 0 10 -3 3 -10 0 -3 -3Z'}/>
            </g>}
          </g>;
        })}
      </g>;
    })}
  </svg>;
});

export function Prints({prints,open}:{prints:string[];open:(index:number)=>void}) {
  if(!prints.length)return null;
  return <>
    <svg className={s.cord} style={place([884,541,268,28])} aria-hidden="true" viewBox="0 0 268 28" preserveAspectRatio="none">
      <path d="M4 5 Q134 39 264 5" fill="none" stroke="#77502f" strokeWidth="2"/>
      {[4,264].map(x=><circle key={x} cx={x} cy="5" r="3.5" fill="#dbb36b" stroke="#633915"/>)}
    </svg>
    {prints.map((src,i)=>{
      const dx=(i-(prints.length-1)/2)*76;
      return <button key={i} className={s.print} aria-label={'View hanging photo '+(i+1)}
        style={{...place([988+dx,561-17*(dx/130)**2,60,70]),rotate:(i%2?5:-4)+'deg'}}
        onClick={()=>open(i)}>
        <span style={{backgroundImage:'url('+src+')'}}/>
      </button>;
    })}
  </>;
}
