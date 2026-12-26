import { useState } from 'react';
import { newElement, pressedFlowers, type BookElement } from '@/lib/memory-books';
import { CreativeGraphic } from './creative-objects';
import s from './studio.module.css';

const dock = [
  ['writing','Write','M4 20l2-6L17 3q1-1 3 1t1 3L10 18zM6 14l4 4M15 5l4 4M4 20h16'],
  ['photos','Photos','M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM3 16l5-5 6 6m-2-2 4-4 5 5M14 8a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0'],
  ['media','Media','M5 5h14q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V7q0-2 2-2Zm5 4 5 3-5 3Z'],
  ['decorations','Decorate','M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4M10 9C3 0 21 0 14 9C25 3 25 21 14 15C21 24 3 24 10 15C-1 21-1 3 10 9Z'],
  ['draw','Draw','M10 14Q18 1 21 3T12 17M10 14C3 13 7 20 2 20Q12 23 12 17Z'],
  ['pages','Pages','M3 8q0-2 2-2h10q2 0 2 2v11q0 2-2 2H5q-2 0-2-2ZM7 3h12q2 0 2 2v12']
] as const;
export type DockTool=typeof dock[number][0];
export const pageTools = ['pages','templates','paper','layers','book'] as const;
export const pageLabels = ['Pages','Templates','Paper','Layers','Book settings'];

export function StudioDock({active,choose}:{active?:string;choose:(tool:DockTool)=>void}) {
  return <nav className={s.dock} aria-label="Creative tools">
    {dock.map(([name,label,path])=>
      <button key={name} aria-pressed={active===name} onClick={()=>choose(name)}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d={path}/>
        </svg>{label}
      </button>)}
  </nav>;
}

const sets=['Pressed flowers','Tape','Stamps','All'] as const;
const extras=[
  ['Honey','tape','#e7c581','#aa743d'],['Rose','tape','#e9b7af','#9e635f'],
  ['Sage','tape','#bbc7a2','#707854'],['Sky','tape','#bbd0da','#677d96'],
  ['Love','stamp','#f0d0bf','#8a3a46'],['Postmark','postmark','#faf1d5','#514537'],
  ['Admit one','ticket','#e2d8b0','#87582f'],['Keepsake','label','#cdd4bf','#45634c']
] as const;

export function Decorations({insert,children,ratio,drag}:{
  insert:(item:Partial<BookElement>)=>void; drag:(item?:Partial<BookElement>)=>void; children:React.ReactNode;ratio:number
}) {
  const [set,change]=useState<typeof sets[number]>('Pressed flowers');
  const items:Partial<BookElement>[]=set==='Pressed flowers'
    ? pressedFlowers.map(sticker=>({sticker,name:sticker.slice(8),aspectLocked:true,width:Math.min(30,38/ratio),height:Math.min(30*ratio,38)}))
    : extras.filter(([,sticker])=>(set==='Tape')===(sticker==='tape')).map(([name,sticker,background,color])=>
      ({name,sticker,background,color,width:sticker==='tape'?32:24,height:sticker==='tape'?12:24}));
  return <>
    <div className={s.tabs}>{sets.map(tab=><button key={tab} aria-pressed={set===tab} onClick={()=>change(tab)}>{tab}</button>)}</div>
    {set==='All'?children:<div className={s.specimens}>
      {items.map(item=><button key={item.name} aria-label={'Add '+item.name} draggable
        onDragStart={event=>{
          event.dataTransfer.effectAllowed='copy';
          event.dataTransfer.setData('application/x-dear-decoration',item.sticker!);
          drag(item);
        }}
        onDragEnd={()=>drag()}
        onClick={()=>insert({...item,rotation:-5,text:'',x:35,y:32})}>
        <span aria-hidden><CreativeGraphic element={{...newElement('sticker','sample'),...item}}/></span>
        {item.name}
      </button>)}
    </div>}
  </>;
}
