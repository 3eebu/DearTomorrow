'use client';

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { journeyRoute, placeRoutePins } from '@/lib/journey-route';
import type { JourneyPlace } from '@/lib/journey-letters';
import { features } from './globe-landscape';

export type RouteStop={label:string;status:string;fraction:number};
type Controls={
  stops:RouteStop[]; pick:(index:number)=>void; busy?:boolean;
  active?:number; highlight?:(index?:number)=>void;
};

function transformAt(route:ReturnType<typeof journeyRoute>, progress:number, size:number, planeLeft:number) {
  const {x,y,heading}=route.at(progress);
  // On steep routes the preceding envelope can be directly above the plane.
  // Fly beside these routes, with the plane level with its scheduled position.
  const planeX=route.steep?Math.min(route.width-42*size,Math.max(x+92*size,planeLeft+40*size)):x;
  const dy=route.steep?0:-45*size;
  // The painted plane is seen from the side. Keep it upright on westbound flights.
  return `translate(${planeX} ${y+dy}) rotate(${Math.sin(heading*Math.PI/90)*12}) scale(${size})`;
}

function cityCaption(city:string) {
  const name=Array.from(city.split(',')[0]);
  return name.length>13 ? name.slice(0,12).join('')+'…' : name.join('');
}

export function JourneyMap({ from, to, progress, start = false, preview, paused=false, controls }: {
  controls?:Controls;
  preview?: {selected:number;positions:number[]}; paused?:boolean;
  from: JourneyPlace; to: JourneyPlace; progress: number; start?: boolean;
}) {
  const id = useId();
  const route = useMemo(() => journeyRoute(from.point,to.point), [from.point,to.point]);
  const stage = useRef<SVGSVGElement>(null), airplane = useRef<SVGGElement>(null), line = useRef<SVGPathElement>(null);
  const playing = useRef(false);
  const planned = useRef(progress);
  const [replay,setReplay] = useState(0);
  planned.current = progress;
  const [width,setWidth]=useState(640);
  const size=controls?Math.min(1.85,Math.max(1,540/width)):1;
  const positions=controls?.stops.map(stop=>stop.fraction);
  const layout=positions && placeRoutePins(route,positions,width);
  const planeLeft=layout?.planeLeft??0;
  const height=layout?layout.height*route.width/width:route.height;
  const top=(route.height-height)/2;
  const interactive=!!controls;
  useLayoutEffect(()=>{
    const svg=stage.current;
    if(!svg||!interactive)return;
    const initial=svg.getBoundingClientRect().width;
    if(initial>0)setWidth(initial);
    const observer=new ResizeObserver(([entry])=>{
      if(entry.contentRect.width>0)setWidth(entry.contentRect.width);
    });
    observer.observe(svg);
    return ()=>observer.disconnect();
  },[interactive]);
  const displayed = useRef(progress);
  const initialPose = useRef(transformAt(route,progress,size,planeLeft));

  useEffect(() => {
    const surface = stage.current, plane = airplane.current, draw = line.current;
    if (!surface || !plane || !draw || (!start && !replay) || typeof IntersectionObserver === 'undefined') return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0, elapsed = 0, last = 0, seen = false, done = false;
    const duration = 3450;
    function settle() {
      if (!surface || !plane || !draw) return;
      done = true;
      playing.current = false;
      surface.removeAttribute('data-intro');
      surface.removeAttribute('data-stamps');
      surface.removeAttribute('data-intro-paused');
      draw.removeAttribute('stroke-dashoffset');
      plane.removeAttribute('opacity');
      displayed.current=planned.current;
      plane.setAttribute('transform',transformAt(route,planned.current,size,planeLeft));
    }
    function tick(now: number) {
      if (!surface || !plane || !draw) return;
      if (last) elapsed += now-last;
      last = now;
      if (elapsed >= duration) { settle(); return; }
      const drawn = Math.max(0,Math.min(1,(elapsed-180)/2100));
      const journey = Math.max(0,Math.min(1,(elapsed-360)/2500));
      const eased = (1-Math.cos(Math.PI*journey))/2;
      draw.setAttribute('stroke-dashoffset', String(1-drawn));
      surface.setAttribute('data-stamps', String(Math.floor(Math.max(0,(elapsed-500))/360)));
      const fraction = elapsed >= 3060 ? planned.current : eased;
      const opacity = elapsed < 2840 ? 1 : elapsed < 3060 ? (3060-elapsed)/220 : (elapsed-3060)/390;
      plane.setAttribute('transform',transformAt(route,fraction,size,planeLeft));
      plane.setAttribute('opacity',String(opacity));
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (done) return;
      if (media.matches || paused) { settle(); return; }
      if (!seen || document.hidden) { surface?.setAttribute('data-intro-paused','true'); last = 0; return; }
      playing.current = true;
      surface?.removeAttribute('data-intro-paused');
      surface?.setAttribute('data-intro','true');
      frame = requestAnimationFrame(tick);
    }
    const observer = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; sync(); }, {threshold:.15});
    observer.observe(surface);
    document.addEventListener('visibilitychange',sync);
    media.addEventListener('change',sync);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener('visibilitychange',sync);
      media.removeEventListener('change',sync);
      settle();
    };
  },[route,start,replay,size,planeLeft,paused]);

  useEffect(() => {
    const plane=airplane.current;
    if (!plane || playing.current) return;
    const origin=displayed.current;
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const move=(fraction:number)=>{
      displayed.current=fraction;
      plane.setAttribute('transform',transformAt(route,fraction,size,planeLeft));
    };
    if (Math.abs(origin-progress)*route.span<.5 || paused || media.matches || document.hidden) {
      move(progress);
      return;
    }
    const begin=performance.now();
    let frame=0;
    function glide(now:number) {
      if (playing.current) return;
      const t=media.matches?1:Math.min(1,Math.max(0,(now-begin)/650));
      move(origin+(progress-origin)*t*t*(3-2*t));
      if(t<1)frame=requestAnimationFrame(glide);
    }
    frame=requestAnimationFrame(glide);
    return ()=>cancelAnimationFrame(frame);
  },[route,progress,size,planeLeft,paused]);

  const closeLabels=Math.abs(route.a.x-route.b.x)<220 && Math.abs(route.a.y-route.b.y)<36;
  const stamps = (preview?.positions ?? []).map(route.at);
  const highlighted=controls?.active===undefined?null:controls.stops[controls.active];
  function labelFits(x:number,y:number) {
    if(!layout)return true;
    const scale=width/route.width;
    return width>=470 && !layout.pins.some(pin=>
      Math.abs(pin.x-x*scale)<80 && Math.abs(pin.y-(y+34-top)*scale)<22);
  }
  return <figure className="jl-map">
    <div className="jl-map-paper">
      <svg ref={stage} width={route.width} height={height} viewBox={`0 ${top} ${route.width} ${height}`}
        role="img" aria-label={`Illustrated route from ${from.name} to ${to.name}` + (preview
          ? `, letter ${preview.selected+1} at ${Math.round(progress*100)}% of the route` : ' with six envelope markers')}>
        <defs>
          <pattern id={id+'-grid'} width="35" height="35" patternUnits="userSpaceOnUse">
            <path d="M35 0H0v35" fill="none" stroke="#917f64" strokeOpacity=".29" strokeWidth=".7"/>
          </pattern>
          <radialGradient id={id+'-wash'} cx=".55" cy=".36" r=".76">
            <stop stopColor="#fff1ba" stopOpacity=".05"/><stop offset="1" stopColor="#663500" stopOpacity=".2"/>
          </radialGradient>
          <image id={id+'-land'} href="/journey-land.svg" width="720" height="360"/>
          <image id={id+'-earth'} href="/journeys/earth.webp" width="720" height="360"/>
          <linearGradient id={id+'-route'}><stop stopColor="#a36e54"/><stop offset=".56" stopColor="#966d40"/><stop offset="1" stopColor="#703b46"/></linearGradient>
        </defs>
        <rect width="720" y={top} height={height} fill="#65bcb9"/>
        {route.geographic && <g className="jl-coast" transform={`translate(${route.mapX} ${route.mapY}) scale(${route.scale})`}>
          {[-720,0,720].map(x => <g key={x}>
            <use x={x} href={`#${id}-land`}/>
            <use x={x} href={`#${id}-earth`} opacity={route.scale>10 ? .48 : .85}/>
          </g>)}
        </g>}
        <rect width="720" y={top} height={height} fill={`url(#${id}-wash)`}/>
        <rect width="720" y={top} height={height} fill={`url(#${id}-grid)`}/>
        {route.geographic && features.map(([name,lon,lat,span],i)=>{
          const world=720*route.scale;
          const base=route.mapX+(lon+180)*2*route.scale;
          const x=base+world*Math.round((360-base)/world);
          const y=route.mapY+(90-lat)*2*route.scale;
          const w=Math.min(100,span*310);
          if(x<w/2||x>720-w/2||y<top+w*.6||y>route.height-top-12||
            (x<96&&y<top+100)||[route.a,route.b,...stamps].some(p=>Math.hypot(x-p.x,y-p.y)<65))return null;
          return <image key={i} href={'/journeys/'+name+'.webp'} x={x-w/2} y={y-w*.64} width={w} height={w*.64} preserveAspectRatio="xMidYMax meet"/>;
        })}
        <g className="jl-compass" transform={`translate(54 ${top+56})`} aria-hidden="true">
          <circle r="20"/><circle r="16" strokeDasharray="1 3"/>
          <path d="M0-16 3-3 16 0 3 3 0 16-3 3-16 0-3-3Z"/><text y="-27">N</text>
        </g>
        <path className="jl-map-thread" d={route.path}/>
        <path ref={line} className="jl-map-line" d={route.path} pathLength="1" stroke={`url(#${id}-route)`}/>
        {[route.a,route.b].map(({x,y},index) => <g className={index?'jl-arrival-mark':'jl-departure-mark'} key={index} transform={`translate(${x} ${y})`}>
          <circle r="12" fill="none"/><circle r="6" fill="#7e4450"/>
          {index===1&&<path d="M0-21v8m-4-4h8" fill="none"/>}
          {labelFits(x,y) &&
            <text className="jl-map-city" y={interactive?40:26} textAnchor={closeLabels
            ? ((index===0)===(route.a.x<=route.b.x)?'end':'start') : 'middle'}>
            {cityCaption(index===0?from.name:to.name)}
          </text>}
        </g>)}
        {stamps.map(({x,y},index) => {
          // Two letters can open at the same place (before departure and
          // takeoff). Always draw the chosen seal above any coincident stops.
          if (preview && index!==preview.selected && stamps.some((p,i)=>
            (i===preview.selected || i<index) && Math.hypot(x-p.x,y-p.y)<25)) return null;
          return <g className="jl-map-stamp" data-selected={preview?.selected===index || undefined} data-stamp={index} key={index} transform={`translate(${x} ${y})`}>
            <circle r={route.span<235?9:12}/><path d="M-5-3.5h10v7H-5zM-5-3.5 0 .2l5-3.7"/>
          </g>;
        })}
        {layout && <g transform={`translate(0 ${top}) scale(${route.width/width})`}>
          {layout.pins.map(({x,y,anchor},i)=><line key={i} x1={x} y1={y} x2={anchor.x} y2={anchor.y} stroke="#633324" strokeWidth="1.5"/>)}
        </g>}
        <g ref={airplane} className="jl-plane" transform={initialPose.current}>
          <image href="/journeys/plane.webp" x="-40" y="-20" width="80" height="40"
            transform={route.b.x>=route.a.x?'scale(-1 1)':undefined}/>
        </g>
        {!interactive && <text x="360" y="316" textAnchor="middle" className="jl-map-hand">A little closer with every mile.</text>}
      </svg>
      {controls && layout && <div role="group" aria-label="Envelopes on the route">
        {controls.stops.map(({label,status},i)=><button key={i} className="jl-pin" type="button" data-route-index={i}
          style={{left:layout.pins[i].x,top:layout.pins[i].y}} data-status={status}
          aria-label={`Route marker ${i+1}, ${label}, ${status}`} disabled={controls.busy}
          data-active={controls.active===i || undefined} onClick={()=>controls.pick(i)}
          onMouseEnter={()=>controls.highlight?.(i)} onMouseLeave={()=>controls.highlight?.()}
          onFocus={()=>controls.highlight?.(i)} onBlur={()=>controls.highlight?.()}>
          <span>{i+1}</span>
        </button>)}
      </div>}
    </div>
    <figcaption><span>{highlighted ? highlighted.label+' · '+highlighted.status :
      !route.geographic ? 'Schematic route · locations shown as text' : controls ? 'Choose a number to visit its envelope.' : 'Illustrated route'}</span>
      {!paused&&<button className="jl-link" type="button" onClick={() => setReplay(n => n+1)}>Replay route <span aria-hidden="true">↻</span></button>}
    </figcaption>
  </figure>;
}
