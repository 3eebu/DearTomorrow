import { useEffectEvent, useLayoutEffect, useRef, type RefObject } from 'react';

type View = { width:number; x:number; y:number };
type Point = { x:number; y:number };
const clamp = (n:number,max:number) => Math.min(Math.max(0,n),Math.max(0,max));

// The SVG uses xMidYMax meet. Measure the actual drawing, including the
// letterboxing in the overview, to travel between the two views.
function drawing(svg:SVGSVGElement):View {
  const rect=svg.getBoundingClientRect();
  const box=svg.viewBox.baseVal;
  const aspect=box.width/box.height;
  const width=Math.min(rect.width,rect.height*aspect);
  return {width,x:rect.x+(rect.width-width)/2,y:rect.bottom-width/aspect};
}

export function useCanopyZoom(frame:RefObject<HTMLDivElement|null>,zoomed:boolean,paused:boolean,
  selected:string,reveal:object|null,exit:()=>void) {
  const from=useRef<View|null>(null);
  const step=useRef<(factor:number)=>void>(undefined);
  const finish=useRef<()=>void>(undefined);
  const isPaused=useEffectEvent(()=>paused);

  function rememberView() {
    finish.current?.();
    const svg=frame.current?.querySelector('svg');
    if(svg && !paused)from.current=drawing(svg);
  }

  // Only a new selection from the journal or a freshly saved leaf should
  // move the camera. Opening the scroll in place preserves the reader's pan.
  useLayoutEffect(()=>{
    const pane=frame.current;
    if(!pane || !zoomed || !selected || !reveal)return;
    finish.current?.();
    const leaf=pane.querySelector('[aria-pressed=true] .mt-leaf-pigment, .mt-compact-leaf[aria-pressed=true]');
    if(!leaf)return;
    const target=leaf.getBoundingClientRect(),rect=pane.getBoundingClientRect();
    pane.scrollBy({left:target.x-rect.x+(target.width-rect.width)/2,
      top:target.y-rect.y+(target.height-rect.height)/2,behavior:'instant'});
  },[frame,zoomed,selected,reveal]);

  useLayoutEffect(()=>{
    const pane=frame.current;
    const svg=pane?.querySelector('svg');
    if(!pane || !svg)return;
    const before=from.current;
    from.current=null;
    if(zoomed){
      const rect=pane.getBoundingClientRect();
      if(rect.top<65 || rect.bottom>window.innerHeight){
        pane.scrollIntoView({block:'center',behavior:isPaused()?'instant':'smooth'});
      }
      pane.focus({preventScroll:true});
    }
    let flight:Animation|undefined;
    if(before && !isPaused() && before.width){
      const after=drawing(svg),box=svg.getBoundingClientRect();
      const ratio=before.width/after.width;
      const dx=before.x-box.x-(after.x-box.x)*ratio,dy=before.y-box.y-(after.y-box.y)*ratio;
      flight=svg.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+ratio+')'},{transform:'none'}],
        {duration:360,easing:'cubic-bezier(.23,.7,.24,1)'});
    }
    if(!zoomed)return ()=>flight?.cancel();
    const aspect=svg.viewBox.baseVal.width/svg.viewBox.baseVal.height;
    let goal:View|undefined,current:View|undefined,raf=0;
    let base:View,start:View,started=0,lastFrame=0;
    let drag:Point|undefined,pinch=0,dragged=false;
    const pointers=new Map<number,Point>();

    // While zooming, move one layer. Repaint the detailed SVG at the new
    // resolution once the gesture settles. Native scroll handles panning.
    const settle=()=>{
      flight?.cancel();
      cancelAnimationFrame(raf);
      raf=0;
      if(current){
        svg.style.transform='';
        svg.style.width=current.width+'px';
        pane.scrollTo({left:current.x,top:current.y,behavior:'instant'});
        current=goal=undefined;
      }
      if(!pointers.size)delete pane.dataset.moving;
    };
    const tick=(now:number)=>{
      if(!goal || !current)return;
      lastFrame=now;
      // Use time instead of a fixed number of frames, including on phones
      // with a lower refresh rate. Pinching always tracks the fingers 1:1.
      const t=isPaused() || pointers.size ? 1 : clamp((now-started)/225,1);
      if(t===1 && !pointers.size){
        current=goal;
        settle();
        return;
      }
      const remaining=(1-t)**3;
      current.width=goal.width+(start.width-goal.width)*remaining;
      current.x=goal.x+(start.x-goal.x)*remaining;
      current.y=goal.y+(start.y-goal.y)*remaining;
      const dx=base.x-current.x,dy=base.y-current.y;
      svg.style.transform='translate('+dx+'px,'+dy+'px) scale('+current.width/base.width+')';
      raf=pointers.size?0:requestAnimationFrame(tick);
    };
    const zoom=(factor:number,point?:Point,shift:Point={x:0,y:0})=>{
      flight?.cancel();
      const w=pane.clientWidth,h=pane.clientHeight;
      const min=Math.max(w,h*aspect);
      const anchor=point??{x:w/2,y:h/2};
      // The SVG width and scroll origin stay fixed until settle(). Read them
      // once per gesture instead of forcing layout after each transform.
      if(!current){
        base={width:svg.clientWidth,x:pane.scrollLeft,y:pane.scrollTop};
        current={...base};
      }
      const old=goal??current;
      start={...current};
      started=raf ? lastFrame : performance.now();
      lastFrame=started;
      const width=Math.min(Math.max(5600,min*2),Math.max(min,old.width*factor));
      const scale=width/old.width;
      goal={width,x:clamp((old.x+anchor.x)*scale-anchor.x-shift.x,width-w),
        y:clamp((old.y+anchor.y)*scale-anchor.y-shift.y,width/aspect-h)};
      if(pane.dataset.moving!=='zoom')pane.dataset.moving='zoom';
      if(!raf)raf=requestAnimationFrame(tick);
    };
    step.current=zoom;
    finish.current=settle;
    const wheel=(event:WheelEvent)=>{
      if(!event.deltaY || pointers.size || event.metaKey)return;
      const rect=pane.getBoundingClientRect();
      const unit=event.deltaMode===1 ? 18 : event.deltaMode===2 ? pane.clientHeight : 1;
      const delta=Math.max(-160,Math.min(160,event.deltaY*unit));
      event.preventDefault();
      zoom(Math.exp(-delta*(event.ctrlKey ? .009 : .002)),{x:event.clientX-rect.x,y:event.clientY-rect.y});
    };
    const down=(event:PointerEvent)=>{
      if(event.button!==0 || pointers.size>=2)return;
      settle();
      if(!pointers.size)dragged=false;
      drag={x:event.clientX,y:event.clientY};
      pointers.set(event.pointerId,drag);
      if(pointers.size===2){
        const [a,b]=[...pointers.values()];
        drag={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
        pinch=Math.hypot(a.x-b.x,a.y-b.y);
        dragged=true;
      }
    };
    const move=(event:PointerEvent)=>{
      if(!drag || !pointers.has(event.pointerId))return;
      const point={x:event.clientX,y:event.clientY};
      pointers.set(event.pointerId,point);
      if(pointers.size===2){
        const [a,b]=[...pointers.values()];
        const span=Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
        const middle={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
        const rect=pane.getBoundingClientRect();
        zoom(span/Math.max(1,pinch),{x:drag.x-rect.x,y:drag.y-rect.y},{x:middle.x-drag.x,y:middle.y-drag.y});
        pinch=span;
        drag=middle;
        return;
      }
      const dx=point.x-drag.x,dy=point.y-drag.y;
      if(!dragged && Math.hypot(dx,dy)<5)return;
      if(!dragged)pane.setPointerCapture(event.pointerId);
      dragged=true;
      if(pane.dataset.moving!=='pan')pane.dataset.moving='pan';
      pane.scrollBy({left:-dx,top:-dy,behavior:'instant'});
      drag=point;
    };
    const up=(event:PointerEvent)=>{
      if(!pointers.delete(event.pointerId))return;
      drag=pointers.values().next().value;
      if(goal)current=goal;
      settle();
      if(dragged && !pointers.size)pane.focus({preventScroll:true});
    };
    const click=(event:MouseEvent)=>{
      if(dragged && event.detail){event.preventDefault();event.stopPropagation();}
    };
    // Pointer events own panning here. Suppress the browser's second,
    // inertial scroll gesture so a quick drag cannot swallow the next tap.
    const touchMove=(event:TouchEvent)=>{
      if(event.cancelable)event.preventDefault();
    };
    const resize=new ResizeObserver(()=>{
      if(!pane.clientWidth)return;
      const min=Math.max(pane.clientWidth,pane.clientHeight*aspect);
      if(svg.clientWidth<min)svg.style.width=Math.ceil(min)+'px';
    });
    resize.observe(pane);
    pane.addEventListener('wheel',wheel,{passive:false});
    pane.addEventListener('touchmove',touchMove,{passive:false});
    pane.addEventListener('pointerdown',down);
    pane.addEventListener('pointermove',move);
    window.addEventListener('pointerup',up);
    window.addEventListener('pointercancel',up);
    pane.addEventListener('click',click,true);
    return ()=>{
      resize.disconnect();
      pane.removeEventListener('wheel',wheel);
      pane.removeEventListener('touchmove',touchMove);
      pane.removeEventListener('pointerdown',down);
      pane.removeEventListener('pointermove',move);
      window.removeEventListener('pointerup',up);
      window.removeEventListener('pointercancel',up);
      pane.removeEventListener('click',click,true);
      settle();
      delete pane.dataset.moving;
      step.current=finish.current=undefined;
      svg.style.width='';
    };
  },[frame,zoomed]);

  return {
    rememberView,
    adjust:(factor:number,button:HTMLButtonElement)=>{
      button.focus({preventScroll:true});
      step.current?.(factor);
    },
    onKeyDown:(event:React.KeyboardEvent)=>{
      if(!zoomed || event.metaKey || event.ctrlKey || event.altKey)return;
      if(event.key==='Escape' || event.key==='0'){rememberView();exit();}
      else if(['+','=','-'].includes(event.key))step.current?.(event.key==='-'?1/1.35:1.35);
      else return;
      event.preventDefault();
    },
  };
}
