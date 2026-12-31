'use client';

import { useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { newElement, uid, type BookElement, type BookPage, type MemoryBookDocument } from '@/lib/memory-books';
import { deskStock } from '@/lib/bookmaking';
import { guidedLayout } from '@/lib/adventure-templates';
import { PaperBackground } from './creative-objects';
import { insertPhoto } from '@/lib/studio-document';
import { readPhoto } from '@/lib/memory-book-storage';
import { StationeryDialog } from '@/components/stationery-dialog';
import { ElementContent, PageContent, elementStyle } from './page-content';
import s from './writing-desk.module.css';

type Props={
  book:MemoryBookDocument; page:BookPage; number:number; strip?:[number,number];
  update:(book:MemoryBookDocument)=>void; busy:(value:boolean)=>void;
  tools:()=>void; error:(message:string)=>void;
};

// Keep ordinary Studio objects as the only source of saved page content.
function layout(ratio:number,withPhoto:boolean) {
  const tall=ratio<.85;
  const height=tall?43:51;
  const textTop=withPhoto?height+13:10;
  return {
    photo:{x:12,y:8,width:76,height,rotation:0},
    writing:{x:12,y:textTop,width:76,height:91-textTop,fontSize:Math.min(tall?5:4.3,5.6/ratio),lineHeight:1.55},
  };
}

function matches(element:BookElement,shape:Partial<BookElement>) {
  return !element.hidden && !element.locked && !element.runs && !element.rotation &&
    !element.surprise && !element.voice && Object.entries(shape).every(([key,value])=>element[key as keyof BookElement]===value);
}

function PhotoEditor({photo,book,save,close,replace,remove}:{
  photo:BookElement;book:MemoryBookDocument;save:(next:BookElement)=>void;close:()=>void;replace:()=>void;remove:()=>void;
}) {
  const [draft,setDraft]=useState(photo);
  const drag=useRef<{x:number;y:number;left:number;top:number} | null>(null);
  const clamp=(n:number)=>Math.min(100,Math.max(0,n));
  function pan(e:PointerEvent<HTMLDivElement>) {
    const from=drag.current;
    if(!from||!e.currentTarget.hasPointerCapture(e.pointerId))return;
    // React clears currentTarget before queued updates may run.
    const cropX=clamp(from.left+(from.x-e.clientX)*100/e.currentTarget.clientWidth);
    const cropY=clamp(from.top+(from.y-e.clientY)*100/e.currentTarget.clientHeight);
    setDraft(old=>({...old,cropX,cropY}));
  }
  return <StationeryDialog size="small" title="Adjust photo" onClose={close}>
    <div className={s.adjust}>
      <div className={s.crop} style={{'--crop':book.widthMm*photo.width/(book.heightMm*photo.height),aspectRatio:'var(--crop)'} as CSSProperties}
        onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,y:e.clientY,left:draft.cropX,top:draft.cropY};}}
        onPointerMove={pan} onLostPointerCapture={()=>{drag.current=null;}}>
        <ElementContent book={book} element={draft}/>
      </div>
      {([['Zoom','imageZoom'],['Horizontal','cropX'],['Vertical','cropY']] as const).map(([label,key])=>
        <label key={key}>{label}<input type="range" min={key==='imageZoom'?1:0} max={key==='imageZoom'?5:100}
          step={key==='imageZoom'?.05:1} value={draft[key]??1} onChange={e=>setDraft({...draft,[key]:Number(e.target.value)})}/></label>)}
      <div><button onClick={replace}>Replace</button><button onClick={remove}>Remove</button>
        <button className={s.save} onClick={()=>save(draft)}>Done</button></div>
    </div>
  </StationeryDialog>;
}

export function MemoryPage({book,page,number,strip,update,busy,tools,error}:Props) {
  const file=useRef<HTMLInputElement>(null);
  const [adjust,setAdjust]=useState(false);
  const [uploading,setUploading]=useState(false);
  const guide=page.deskGuide;
  const decoration=guide?page.elements.filter(e=>(e.kind==='text' && e.id.startsWith('heading-')) ||
    (e.kind==='sticker' && e.id.startsWith('accent-'))):[];
  const photo=page.elements.find(e=>e.kind==='photo');
  const writing=page.elements.find(e=>e.kind==='text' && !decoration.includes(e));
  const letter=guide?guide.layout==='letter':book.bookmaking?.desk==='blank';
  const blank=letter && !photo;
  const ratio=book.widthMm/book.heightMm;
  const geometry=guide?guidedLayout:layout;
  const shape=geometry(ratio,!blank);
  const text=writing??{...newElement('text','pending'),...shape.writing,text:'',italic:true,color:'#502d28'};
  const frame=photo??{...newElement('photo','pending'),...shape.photo,text:''};
  // A freeform page belongs to Studio. Never flatten its layers into a template.
  const custom=page.backgroundAssetId || page.gradient || !deskStock(page) ||
    page.elements.some(e=>!decoration.includes(e) && (e===photo ? !e.id.startsWith('mount-') || !matches(e,shape.photo)
      : e!==writing || !e.id.startsWith('line-') || !matches(e,shape.writing)));
  if(custom)return <>
    <div className={s.custom}><PageContent page={page} book={book} strip={strip} editing/></div>
    <button className={s.customEdit} onClick={tools}>Edit in Studio</button>
  </>;

  function revise(elements:BookElement[]) {
    return {...book,pages:book.pages.map(p=>p===page?{...p,elements:[...decoration,...elements]}:p)};
  }
  function write(value:string) {
    const next={...text,id:writing?.id??'line-'+uid(),text:value};
    update(revise([...(photo?[photo]:[]),...(value?[next]:[])]));
  }
  function framePage(next?:BookElement) {
    const box=geometry(ratio,!!next || !letter);
    return revise([...(next?[next]:[]),...(writing?[{...writing,...box.writing}]:[])]);
  }
  async function upload(image:File) {
    busy(true);setUploading(true);
    try {
      const data=await readPhoto(image);
      const target={...frame,id:photo?.id??'mount-'+uid(),cropX:50,cropY:50,imageZoom:1,text:image.name.slice(0,300)};
      update(insertPhoto(framePage(target),page.id,data,image.name,target.id));
    } catch(reason) {error(reason instanceof Error?reason.message:'Could not load the photograph.');}
    finally {busy(false);setUploading(false);}
  }
  const choose=()=>{setAdjust(false);file.current?.click();};
  return <>
    {guide ? <PageContent book={book} page={{...page,elements:decoration}} strip={strip}/> :
      <PaperBackground page={page} book={book}/>}
    {!strip && <input hidden ref={file} type="file" accept="image/jpeg,image/png,image/webp" aria-label={'Choose photo for page '+number}
      onChange={e=>{const picked=e.target.files?.[0];e.target.value='';if(picked)void upload(picked);}}/>}
    <button className={blank?s.addSmall:s.mount} aria-label={strip?undefined:(photo?'Adjust photo':'Add a photo')+' on page '+number}
      style={blank?undefined:elementStyle(frame)} onClick={()=>photo?setAdjust(true):choose()}>
      {photo ? <ElementContent element={photo} book={book}/> :
        <span><svg viewBox="0 0 42 33" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="M5 8H12L16 3H26L30 8H37Q40 8 40 11V27Q40 30 37 30H5Q2 30 2 27V11Q2 8 5 8Z"/>
          <circle cx="21" cy="18" r="8"/><path d="M32 13h4"/>
        </svg>{uploading?'Preparing…':'Add a photo'}</span>}
      {!blank && <><i/><i/><i/><i/></>}
    </button>
    <textarea className={s.writing} readOnly={!!strip} aria-label={strip?undefined:'Write a memory on page '+number} data-writing={strip?undefined:true} data-ruled={["lines","graph","dots"].includes(page.texture)}
      style={{...elementStyle(text),'--rule':text.fontSize*(text.lineHeight??1.55)+'cqw'} as CSSProperties}
      placeholder={guide?.prompt??'Write a memory…'} value={text.text} maxLength={20000} onChange={e=>write(e.target.value)}/>
    <span className={s.number}>{number}</span>
    {adjust && photo && <PhotoEditor book={book} photo={photo} close={()=>setAdjust(false)} replace={choose}
      remove={()=>{setAdjust(false);update(framePage());}} save={next=>{setAdjust(false);update(framePage(next));}}/>}
  </>;
}
