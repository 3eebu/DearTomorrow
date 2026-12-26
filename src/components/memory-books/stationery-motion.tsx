import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { newElement, type BookElement } from '@/lib/memory-books';
import { tapeLength, type Size } from '@/lib/studio-geometry';
import { stampDate } from '@/lib/stationery';
import { CreativeGraphic } from './creative-objects';
import m from './stationery-motion.module.css';

type Piece = Partial<BookElement>;
export type PlacePiece = (item:Piece, x:number, y:number)=>void;
type Pickup = {
  pointer:number; button:HTMLButtonElement; x:number; y:number; active:boolean;
};
type Preview = {item:Piece; image?:string; width:number; height:number};

export function material(item:Piece) {
  if(item.sticker?.endsWith('-tape'))return 'washi';
  if(item.kind!=='sticker' && !item.sticker)return;
  switch(item.sticker) {
    case 'alpine': case 'wild-rose': case 'postcard': case 'railway':
    case 'cinema': case 'melody': case 'ruled-paper': return 'paper';
    case 'dated-postmark': case 'postmark': case 'always-yours': case 'love-you': return 'ink';
    default: return 'keepsake';
  }
}

// Only a freshly placed piece moves. Switching pages or replaying history never replays a landing.
export function settle(node:HTMLElement,tear=false) {
  if(!node.dataset.material || window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  node.classList.add(tear?m.tear:m.landing);
  // An interrupted lift can send animationcancel after the new landing begins.
  node.addEventListener('animationend',()=>node.classList.remove(m.tear,m.landing),{once:true});
}

export function TapeGrip({item,size,start,resize}:{
  item:BookElement;size:Size;start:(ev:PointerEvent<HTMLElement>)=>void;
  resize:(item:BookElement,key:string)=>void;
}) {
  return <div role="slider" tabIndex={0} className={m.pull} aria-label="Tape length"
    aria-valuemin={1} aria-valuemax={200} aria-valuenow={Number(item.width.toFixed(1))}
    aria-valuetext={Math.round(item.width)+'% of page width'} title="Pull to lengthen or shorten, release to tear"
    onPointerDown={start}
    onKeyDown={ev=>{
      const step=ev.shiftKey?5:1;
      const widths:Record<string,number>={ArrowLeft:item.width-step,ArrowRight:item.width+step,
        ArrowUp:item.width+step,ArrowDown:item.width-step,Home:1,End:200};
      if(!Object.hasOwn(widths,ev.key))return;
      ev.preventDefault();ev.stopPropagation();
      resize(tapeLength(item,widths[ev.key],size),item.id+':pull');
    }}>
    <svg aria-hidden viewBox="0 0 20 16" width="18" height="15" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 8h16M6 4 2 8l4 4m8-8 4 4-4 4"/>
    </svg>
  </div>;
}

export function usePiecePickup(drop:PlacePiece) {
  const pending=useRef<Pickup|null>(null);
  const moved=useRef(false);
  const preview=useRef<HTMLDivElement>(null);
  const position=useRef({x:0,y:0});
  const [held,setHeld]=useState<Preview|null>(null);

  function paint() {
    if(preview.current)preview.current.style.translate=position.current.x+'px '+position.current.y+'px';
  }
  function cancel() {
    const pickup=pending.current;
    if(!pickup)return;
    pending.current=null;
    delete pickup.button.dataset.picked;
    setHeld(null);
  }
  useEffect(()=>{
    function escape(event:KeyboardEvent) {
      if(event.key==='Escape' && pending.current){
        event.stopPropagation();
        moved.current=true;
        cancel();
      }
    }
    window.addEventListener('blur',cancel);
    window.addEventListener('keydown',escape,true);
    return ()=>{
      window.removeEventListener('blur',cancel);
      window.removeEventListener('keydown',escape,true);
    };
  },[]);

  function bind(item:Piece,insert:()=>void,image?:string) {
    return {
      className:m.source,
      draggable:false,
      onPointerDown(event:PointerEvent<HTMLButtonElement>) {
        if(event.button!==0 || !event.isPrimary || pending.current)return;
        moved.current=false;
        const button=event.currentTarget;
        button.setPointerCapture(event.pointerId);
        pending.current={pointer:event.pointerId,button,x:event.clientX,y:event.clientY,active:false};
      },
      onPointerMove(event:PointerEvent<HTMLButtonElement>) {
        const pickup=pending.current;
        if(!pickup || pickup.pointer!==event.pointerId)return;
        const x=event.clientX,y=event.clientY;
        position.current={x,y};
        if(!pickup.active) {
          if(Math.hypot(x-pickup.x,y-pickup.y)<(event.pointerType==='touch'?9:4))return;
          const page=pickup.button.closest('[data-workbench]')?.querySelector('[data-current-page]');
          if(!page)return;
          const box=page.getBoundingClientRect();
          pickup.active=true;
          moved.current=true;
          pickup.button.dataset.picked='true';
          const piece=item.sticker==='dated-postmark'?{...item,dateLabel:stampDate([])}:item;
          setHeld({item:piece,image,width:box.width*(item.width??20)/100,height:box.height*(item.height??20)/100});
        } else paint();
      },
      onPointerUp(event:PointerEvent<HTMLButtonElement>) {
        const pickup=pending.current;
        if(!pickup || pickup.pointer!==event.pointerId)return;
        cancel();
        if(pickup.active)drop(item,event.clientX,event.clientY);
      },
      onLostPointerCapture:cancel,
      onPointerCancel:cancel,
      onClick(event:React.MouseEvent) {
        if(!moved.current || event.detail===0)insert();
      },
    };
  }

  const floating=held && createPortal(
    <div aria-hidden className={m.floating} data-material={material(held.item)} ref={node=>{preview.current=node;paint();}}
      style={{width:held.width,height:held.height,rotate:(held.item.rotation??0)+'deg',opacity:held.item.opacity}}>
      {held.image ? <span style={{display:'block',width:'100%',height:'100%',background:`center/contain no-repeat url("${held.image}")`}}/>
        : <CreativeGraphic element={{...newElement('sticker','held'),...held.item}}/>}
    </div>,document.body);
  return {bind,floating};
}
