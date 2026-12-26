import { useState } from 'react';
import { newElement, type BookElement, type MemoryBookDocument } from '@/lib/memory-books';
import { collections, pieces, stampDate, stationeryItem } from '@/lib/stationery';
import { artworkPlacement } from '@/lib/studio-document';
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

const extras=[
  ['Honey','tape','#e7c581','#aa743d'],['Rose','tape','#e9b7af','#9e635f'],
  ['Sage','tape','#bbc7a2','#707854'],['Sky','tape','#bbd0da','#677d96'],
  ['Love','stamp','#f0d0bf','#8a3a46'],['Postmark','postmark','#faf1d5','#514537'],
  ['Admit one','ticket','#e2d8b0','#87582f'],['Keepsake','label','#cdd4bf','#45634c']
] as const;

const favouritesKey='dt-stationery-favourites-v1';
function readFavourites():string[] {
  try {
    const saved=JSON.parse(localStorage.getItem(favouritesKey) || '[]');
    return Array.isArray(saved) ? pieces.map(([id])=>id).filter(id=>saved.includes(id)) : [];
  } catch { return []; }
}

function Heart({filled}:{filled:boolean}) {
  return <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden fill={filled?'currentColor':'none'} stroke="currentColor" strokeWidth="1.6">
    <path d="M12 21 4 13C-3 5 7-1 12 6c5-7 15-1 8 7Z"/>
  </svg>;
}

export function UploadArt({upload,busy}:{upload:()=>void;busy:boolean}) {
  return <button className={s.uploadArt} disabled={busy} aria-label="Upload artwork" title="Upload artwork" onClick={upload}>
    <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 16V3m-5 5 5-5 5 5M3 14v5q0 2 2 2h14q2 0 2-2v-5"/>
    </svg><span>Upload artwork</span>
  </button>;
}

export function Decorations({insert,children,ratio,drag,assets,upload,busy,set,change}:{
  insert:(item:Partial<BookElement>)=>void; drag:(item?:Partial<BookElement>)=>void; children:React.ReactNode;ratio:number;
  assets:MemoryBookDocument['assets'];upload:()=>void;busy:boolean;set:string;change:(next:string)=>void;
}) {
  const [favourites,save]=useState(readFavourites);
  const [previous,remember]=useState('The Post Office');
  const filter=set==='Favourites';
  function choose(next:string) {
    if(next==='Favourites')remember(set);
    change(next);
  }
  const [warning,warn]=useState(false);
  function favourite(key:string) {
    const next=favourites.includes(key)?favourites.filter(id=>id!==key):[...favourites,key];
    save(next);
    try { localStorage.setItem(favouritesKey,JSON.stringify(next)); }
    catch { warn(true); }
  }
  const showClassic=!filter && set==='Classics & shapes';
  const showUploads=!filter && set==='My artwork';
  const selection=filter ? pieces.filter(([id])=>favourites.includes(id)) :
    collections[set as keyof typeof collections] ?? [];
  const items:Partial<BookElement>[]=selection.map(piece=>stationeryItem(piece,ratio));
  if(showClassic) for(const [name,sticker,background,color] of extras) {
    items.push({name,sticker,background,color,width:sticker==='tape'?32:24,height:sticker==='tape'?12:24,
      text:'',x:35,y:32,rotation:-5});
  }
  if(showUploads) for(const [assetId,asset] of Object.entries(assets)) {
    if(asset.artwork) items.push({...artworkPlacement,kind:'photo',assetId,name:asset.name.slice(0,100),text:asset.name});
  }
  return <>
    <div className={s.stationeryBar}>
      <select aria-label="Stationery collection" value={set} onChange={ev=>choose(ev.target.value)}>
        {[...Object.keys(collections),'My artwork','Favourites','Classics & shapes'].map(name=><option key={name}>{name}</option>)}
      </select>
      <button aria-pressed={filter} aria-label="Show favourites" title={filter?'Back to collection':'Show favourites'} onClick={()=>choose(filter?previous:'Favourites')}>
        <Heart filled={filter}/>
      </button>
    </div>
    {warning && <p role="status" className={s.help}>This browser could not save your favourites.</p>}
    {filter && !items.length && <p className={s.help}>Use the heart beside a piece to keep it here on this device.</p>}
    {showUploads && <p className={s.help}>Upload a PNG, WebP or JPEG up to 8 MB. Your artwork stays with this book.</p>}
    <div className={s.specimens} key={set}>
      {items.map(item=>{
        const key=item.assetId || item.sticker!;
        const liked=favourites.includes(key);
        const art=item.assetId && assets[item.assetId];
        const sample={...newElement('sticker','sample'),...item};
        if(item.sticker==='dated-postmark')sample.dateLabel=stampDate([]);
        return <div className={s.piece} key={showClassic?item.name:key}>
          <button aria-label={'Add '+item.name} draggable
            onDragStart={event=>{
              event.dataTransfer.effectAllowed='copy';
              event.dataTransfer.setData('application/x-dear-decoration',key);
              drag(item);
            }}
            onDragEnd={()=>drag()}
            onClick={()=>insert(item)}>
            <span aria-hidden style={art?{background:`center/contain no-repeat url("${art.data}")`}:undefined}>
              {!art && (item.sticker?.endsWith('-tape') ?
                <span style={{display:'block',width:'100%',aspectRatio:3.6}}><CreativeGraphic element={sample}/></span>
                : <CreativeGraphic element={sample}/>)}
            </span>
            <em>{item.name}</em>
          </button>
          {!art && !showClassic && <button className={s.favourite} aria-pressed={liked} aria-label={'Favourite '+item.name}
            title={liked?'Remove from favourites':'Save to favourites'} onClick={()=>favourite(key)}>
            <Heart filled={liked}/>
          </button>}
        </div>;
      })}
    </div>
    {showClassic && children}
    <div className={s.uploadRow}><UploadArt upload={upload} busy={busy}/></div>
  </>;
}
