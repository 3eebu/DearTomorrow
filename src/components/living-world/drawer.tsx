'use client';

import {useEffect,useRef} from 'react';
import {textures} from './scene';

// The mouth stays in the desk. Only the box travels along the guide rails.
// The four visible surfaces share the same moving corners at every intermediate pose.
export function Drawer({open}:{open:boolean}) {
  const group=useRef<SVGGElement>(null);
  const progress=useRef(0);
  useEffect(()=>{
    const element=group.current;
    if (!element) return;
    const floor=element.querySelector('[data-floor]')!;
    const liner=element.querySelector('[data-liner]')!;
    const inner=element.querySelector('[data-inner]')!;
    const near=element.querySelector('[data-near]')!;
    const far=element.querySelector('[data-far]')!;
    const front=element.querySelector('[data-front]')!;
    const slip=element.querySelector('[data-slip]')!;
    const shade=element.querySelector('[data-shade]')!;
    function paint(t:number) {
      progress.current=t;
      const dx=61*t,dy=31*t;
      const top = `3,30 151,5 ${151+dx},${5+dy} ${3+dx},${30+dy}`;
      floor.setAttribute('points',top);
      const insetX=9*t, insetY=5*t;
      const lining=`${3+insetX},${30+insetY} ${148+insetX},${6+insetY} ${148+dx},${6+dy} ${4+dx},${30+dy}`;
      liner.setAttribute('points',lining);
      inner.setAttribute('points',`3,30 151,5 ${148+insetX},${6+insetY} ${3+insetX},${30+insetY}`);
      near.setAttribute('points',`1,28 ${1+dx},${28+dy} ${1+dx},${84+dy} 1,84`);
      far.setAttribute('points',`152,2 ${152+dx},${2+dy} ${152+dx},${7+dy} 152,7`);
      front.setAttribute('transform',`translate(${dx} ${dy})`);
      // A fictional folded note rides on the floor and disappears inside the cabinet.
      slip.setAttribute('transform',`matrix(1 -0.16 ${t*.7} ${t*.52} ${45+dx*.45} ${23+dy*.45})`);
      shade.setAttribute('opacity',String(t*.23));
    }
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const end=open?1:0, start=progress.current;
    const began=performance.now(), duration=540*Math.abs(end-start);
    let frame=0;
    function tick(now:number) {
      const u=media.matches||!duration?1:Math.min(1,(now-began)/duration);
      paint(start+(end-start)*(u*u*(3-2*u)));
      if(u<1) frame=requestAnimationFrame(tick);
    }
    tick(began);
    return ()=>cancelAnimationFrame(frame);
  },[open]);
  return <g ref={group} aria-hidden="true" pointerEvents="none">
    <defs>
      <pattern id="room-grain" patternUnits="userSpaceOnUse" width="53" height="48" patternTransform="rotate(72)"><image href={textures+'wood-grain.webp'} width="53" height="48"/></pattern>
      <pattern id="room-fabric" patternUnits="userSpaceOnUse" width="29" height="27" patternTransform="matrix(1 -.16 .6 .48 0 0)"><image href={textures+'drawer-linen.webp'} width="29" height="27" preserveAspectRatio="none"/></pattern>
      <linearGradient id="room-liner" x2="0.3" y2="1"><stop stopColor="#4b2a28"/><stop offset=".5" stopColor="#8b5c4c"/><stop offset="1" stopColor="#ab785b"/></linearGradient>
    </defs>
    <path data-shade d="M4 85L153 59l68 35-153 34z" opacity="0" fill="#30160f"/>
    <polygon data-floor fill="url(#room-liner)"/>
    <polygon data-liner fill="url(#room-fabric)" opacity=".72"/>
    <polygon data-inner fill="#593519"/>
    <polygon data-far fill="#c38446"/>
    <g data-slip><rect width="57" height="25" rx="1.5" fill="#efce96"/><path d="M0 0l29 15L57 0" fill="none" stroke="#aa794a"/><circle cx="29" cy="14" r="3" fill="#8a4331"/></g>
    <polygon data-near fill="url(#room-grain)" stroke="#613412" strokeWidth="1"/>
    <image data-front href={textures+'drawer-front.webp'} width="155" height="90"/>
  </g>;
}
