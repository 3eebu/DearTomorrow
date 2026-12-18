'use client';

import { useEffect, useMemo, useRef, type MouseEvent, type RefObject } from 'react';
import type { PaintedLeaf } from '@/lib/memory-tree-illustration';
import type { Memory } from '@/lib/memory-tree';
import type { cherryArt } from './cherry';

type Props = {
  art: ReturnType<typeof cherryArt>;
  leaves: PaintedLeaf[];
  memories: Map<string,Memory>;
  nodes: RefObject<Map<string,SVGElement>>;
  choose: (id:string)=>void;
  zoomed: boolean;
};

// The foreground leaves are the actual buttons. On touch screens a finger can
// easily land between them. Extend the nearest leaf's target only into foliage,
// leaving the sky, holes, bark and roots inert. Read the small mask once.
export function Canopy({art,leaves,memories,nodes,choose,zoomed}:Props) {
  const src='/memory-tree/'+art.name+'.webp';
  const detail=zoomed && (art.name==='grove' || art.name==='crown');
  const mask=useRef<ImageData | null>(null);
  const current=useRef<SVGElement | undefined>(undefined);
  const interactive=leaves.length>0 && art.name!=='bud';
  const centers=useMemo(()=>leaves.map(leaf=>{
    const angle=leaf.angle*Math.PI/180, reach=leaf.size*27;
    return {id:leaf.id,x:leaf.x+Math.cos(angle)*reach,y:leaf.y+Math.sin(angle)*reach};
  }),[leaves]);

  useEffect(()=>{
    if (!interactive) return;
    const image=new Image();
    image.onload=()=>{
      const canvas=document.createElement('canvas');
      canvas.width=640;
      canvas.height=Math.round(640*image.naturalHeight/image.naturalWidth);
      const context=canvas.getContext('2d');
      if (!context) return;
      context.drawImage(image,0,0,canvas.width,canvas.height);
      mask.current=context.getImageData(0,0,canvas.width,canvas.height);
    };
    image.src=src;
    return ()=>{image.onload=null;mask.current=null;};
  },[src,interactive]);

  function nearest(event: MouseEvent<SVGImageElement>) {
    const pixels=mask.current;
    if (!pixels) return;
    const bounds=event.currentTarget.getBoundingClientRect();
    const u=(event.clientX-bounds.left)/bounds.width;
    const v=(event.clientY-bounds.top)/bounds.height;
    const p=(Math.floor(v*pixels.height)*pixels.width+Math.floor(u*pixels.width))*4;
    const rgba=pixels.data;
    if (rgba[p+3]<100 || rgba[p+1]<=rgba[p]) return;
    const x=art.x+u*art.width, y=art.y+v*art.height;
    let distance=Infinity, result;
    for (const leaf of centers) {
      const d=(leaf.x-x)**2+(leaf.y-y)**2;
      if (d<distance) { distance=d; result=leaf.id; }
    }
    return result;
  }

  function point(element:SVGImageElement,id?:string) {
    const next=id?nodes.current.get(id):undefined;
    if (next===current.current) return;
    current.current?.removeAttribute('data-pointed');
    current.current=next;
    next?.setAttribute('data-pointed','true');
    element.style.cursor=next?'pointer':'';
    const title=element.querySelector('title');
    if (title) title.textContent=id?memories.get(id)?.title??'':'';
  }

  return <image href={detail?'/memory-tree/'+art.name+'-detail.webp':src}
    preserveAspectRatio="none" x={art.x} y={art.y} width={art.width} height={art.height}
    onPointerMove={interactive?event=>point(event.currentTarget,nearest(event)):undefined}
    onPointerLeave={event=>point(event.currentTarget)}
    onClick={interactive?event=>{
      const id=nearest(event);
      point(event.currentTarget);
      if (id) choose(id);
    }:undefined}>
    <title/>
  </image>;
}
