'use client';

import { useState, type ReactNode } from 'react';
import { StationeryDialog } from '@/components/stationery-dialog';
import { seasons, species, type Chapter, type MemoryInput, type Settings } from '@/lib/memory-tree';

export function GardenDialog({title,children,close,busy=false}:{title:string;children:ReactNode;close:()=>void;busy?:boolean}) {
  return <StationeryDialog className="mt-dialog" title={title} onClose={close} busy={busy}>
    {children}
  </StationeryDialog>;
}
const speciesLabels={cherry:'Banyan',oak:'English oak',willow:'Weeping willow'};
export function SettingsForm({initial,plant,busy,save}:{initial:Settings;plant:boolean;busy:boolean;save:(s:Settings)=>void}){
  const [settings,setSettings]=useState(initial);
  function field<K extends keyof Settings>(key:K,value:Settings[K]){setSettings(s=>({...s,[key]:value}));}
  return <form className="mt-form" onSubmit={e=>{e.preventDefault();save({...settings,name:settings.name.trim()});}}>
    <label>Tree name<input placeholder="Our Memory Tree" maxLength={80} value={settings.name} onChange={e=>field('name',e.target.value)}/></label>
    <div className="mt-fields">
      <label>Your name<input autoComplete="given-name" maxLength={60} value={settings.you} onChange={e=>field('you',e.target.value)}/></label>
      <label>Partner’s name<input maxLength={60} value={settings.partner} onChange={e=>field('partner',e.target.value)}/></label>
      <label>When your story began<input type="date" min="1900-01-01" max="2199-12-31" value={settings.start} onChange={e=>field('start',e.target.value)}/></label>
      {!plant&&initial.species!=='cherry'&&<label>Tree species<select value={settings.species} onChange={e=>field('species',e.target.value as Settings['species'])}>{species.map(s=><option key={s} value={s}>{speciesLabels[s]}</option>)}</select></label>}
    </div>
    {!plant&&<div className="mt-fields">
      <label>Season<select value={settings.season} onChange={e=>field('season',e.target.value as Settings['season'])}>{seasons.map(s=><option key={s} value={s}>{s[0].toUpperCase()+s.slice(1)}</option>)}</select></label>
      <label className="mt-check"><input type="checkbox" checked={settings.south} onChange={e=>field('south',e.target.checked)}/> Southern Hemisphere</label>
    </div>}
    <button type="submit" className="mt-primary" disabled={busy}>{busy?'Saving…':plant?'Plant this tree':'Save appearance'}</button>
  </form>;
}

export const blankMemory=(date:string):MemoryInput=>({title:'',date,time:'',story:'',location:'',chapterId:'',tags:[],favorite:false,milestone:false,annual:false,photos:[]});

export function ChaptersForm({initial,next,busy,save}:{initial:Chapter[];next:number;busy:boolean;save:(chapters:Chapter[],next:number)=>void}){
  const [chapters,setChapters]=useState(initial),[slot,setSlot]=useState(next);
  function change(index:number,update:Partial<Chapter>){setChapters(items=>items.map((c,i)=>i===index?{...c,...update}:c));}
  function move(index:number,by:number){const changed=[...chapters];const [chapter]=changed.splice(index,1);changed.splice(index+by,0,chapter);setChapters(changed);}
  return <form className="mt-form" onSubmit={e=>{e.preventDefault();save(chapters.map(c=>({...c,name:c.name.trim()})),slot);}}>
    <p>Removing a chapter moves its memories to Unassigned.</p>
    {chapters.map((c,i)=><div className="mt-chapter-row" key={c.id}>
      <input aria-label={'Chapter '+(i+1)+' name'} required pattern=".*\S.*" maxLength={70} value={c.name} onChange={e=>change(i,{name:e.target.value})}/>
      <input aria-label={'Color for '+c.name} type="color" value={c.color} onChange={e=>change(i,{color:e.target.value})}/>
      <button type="button" aria-label={'Move '+c.name+' up'} disabled={!i} onClick={()=>move(i,-1)}>↑</button>
      <button type="button" aria-label={'Move '+c.name+' down'} disabled={i===chapters.length-1} onClick={()=>move(i,1)}>↓</button>
      <button type="button" aria-label={'Remove '+c.name} onClick={()=>setChapters(chapters.filter(item=>item!==c))}>×</button>
    </div>)}
    <button type="button" disabled={chapters.length>=24||slot>=1_000_000} onClick={()=>{setChapters([...chapters,{id:crypto.randomUUID(),slot,name:'New chapter',color:'#806756'}]);setSlot(slot+1);}}>Add a chapter</button>
    <button type="submit" className="mt-primary" disabled={busy}>Save chapters</button>
  </form>;
}
