'use client';

import {useEffect,useState} from 'react';

async function embeddedTexture(url:string,signal:AbortSignal){
  const response=await fetch(url,{signal,cache:'force-cache'});
  if(!response.ok)throw new Error('Room texture unavailable');
  const blob=await response.blob();
  return new Promise<string>((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result));
    reader.onerror=()=>reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function capture(svg:SVGSVGElement,signal:AbortSignal){
  const copy=svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute('xmlns','http://www.w3.org/2000/svg');
  const urls=new Map<string,Promise<string>>();
  await Promise.all(Array.from(copy.querySelectorAll('image'),async image=>{
    const url=image.getAttribute('href');
    if(!url)return;
    const data=urls.get(url)??embeddedTexture(url,signal);
    urls.set(url,data);
    image.setAttribute('href',await data);
  }));
  signal.throwIfAborted();
  const source=new XMLSerializer().serializeToString(copy);
  const resource=URL.createObjectURL(new Blob([source],{type:'image/svg+xml'}));
  try{
    const snapshot=new Image();
    snapshot.src=resource;
    await snapshot.decode();
    signal.throwIfAborted();
    return snapshot;
  }finally{
    URL.revokeObjectURL(resource);
  }
}

/** Prepaint one frame for mobile Safari camera travel. Keep the live SVG for edits and settled views. */
export function useCameraCache(enabled:boolean,revision:object,svg:React.RefObject<SVGSVGElement|null>,surface:React.RefObject<HTMLCanvasElement|null>){
  const [ready,setReady]=useState<object|null>(null);
  useEffect(()=>{
    const webkit=/AppleWebKit/.test(navigator.userAgent)&&!/(Chrom(?:e|ium)|Edg)\//.test(navigator.userAgent);
    if(!enabled||!webkit||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const controller=new AbortController();
    const timer=window.setTimeout(async()=>{
      if(!svg.current||!surface.current)return;
      try{
        const shot=await capture(svg.current,controller.signal);
        const canvas=surface.current;
        if(!canvas||controller.signal.aborted)return;
        canvas.width=1670;
        canvas.height=941;
        const context=canvas.getContext('2d');
        if(!context)return;
        context.drawImage(shot,0,0);
        setReady(revision);
      }catch{
        // If a browser cannot decode the snapshot, the live scene still travels.
      }
    },180);
    return ()=>{
      controller.abort();
      window.clearTimeout(timer);
    };
  },[enabled,revision,svg,surface]);
  return enabled&&ready===revision;
}
