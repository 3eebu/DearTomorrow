import {loadPicture,makeIllustrator,type Destination} from './globe-illustrations';
import {createSurface,home,type Camera} from './globe-surface';

const limit=(value:number,max:number)=>Math.min(max,Math.max(-max,value));
export function mountGlobe(surface:HTMLCanvasElement,overlay:HTMLCanvasElement,onError:()=>void){
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const image=loadPicture('earth');
  const illustrations=makeIllustrator(overlay);
  let globe:ReturnType<typeof createSurface>|undefined;
  let frame=0,last=0,elapsed=0,size=0,width=0,visible=false,disposed=false;
  let paused=media.matches,spin=true,city:Destination|null=null;
  let view={...home};
  let flight:{from:Camera;to:Camera;progress:number}|null=null;

  function schedule(){
    if(!frame&&visible&&!disposed&&globe&&!document.hidden)frame=requestAnimationFrame(update);
  }
  function update(now:number){
    frame=0;
    if(!visible||document.hidden||!globe||!width)return;
    const delta=last?Math.min(.06,(now-last)/1000):0;
    last=now;
    if(!paused)elapsed+=delta;
    if(flight){
      flight.progress=Math.min(1,flight.progress+delta/1.05);
      const t=flight.progress**2*(3-2*flight.progress);
      for(const k of ['lat','lon','zoom'] as const)view[k]=flight.from[k]+(flight.to[k]-flight.from[k])*t;
      if(t===1)flight=null;
    }else if(spin&&!paused)view.lon=(view.lon+delta*1.05)%360;
    globe.draw(view,size);
    illustrations.paint(view,city,elapsed,width,size);
    if(!paused||flight)schedule();
  }
  function fly(next:Camera){
    next.lon=view.lon+((next.lon-view.lon)%360+540)%360-180;
    if(paused||media.matches){view=next;flight=null;}
    else flight={from:{...view},to:next,progress:0};
    schedule();
  }
  const resize=new ResizeObserver(([entry])=>{
    width=entry.contentRect.width;
    size=Math.min(1600,Math.round(width*Math.min(2,Math.max(1.25,devicePixelRatio))));
    schedule();
  });
  const observer=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;last=0;schedule();
  });
  observer.observe(surface);
  resize.observe(surface);
  function resume(){last=0;schedule();}
  function init(){
    if(disposed)return;
    try{
      globe=createSurface(surface,image);
      schedule();
    }catch{onError();}
  }
  function lost(e:Event){e.preventDefault();globe=undefined;}
  surface.addEventListener('webglcontextlost',lost);
  surface.addEventListener('webglcontextrestored',init);
  document.addEventListener('visibilitychange',resume);
  image.decode().then(init,()=>{if(!disposed)onError();});
  illustrations.ready.then(schedule);

  // Vertical swipes scroll the page. Two fingers zoom the map inside the disc.
  let drag:{id:number;x:number;y:number;lon:number;lat:number}|null=null;
  const pointers=new Map<number,PointerEvent>();
  let pinch=0;
  function distance(){
    const [a,b]=pointers.values();
    return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  }
  function down(e:PointerEvent){
    if(e.button!==0)return;
    overlay.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,e);
    if(pointers.size===2){pinch=distance();drag=null;return;}
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,lon:view.lon,lat:view.lat};
  }
  function move(e:PointerEvent){
    if(!pointers.has(e.pointerId))return;
    pointers.set(e.pointerId,e);
    if(pointers.size===2){
      const d=distance();
      if(pinch)zoom(d/pinch);
      pinch=d;
    }else if(drag&&drag.id===e.pointerId){
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(e.pointerType==='touch'&&Math.abs(dx)<5&&spin)return;
      spin=false;flight=null;
      view.lon=(drag.lon-dx*145/width/view.zoom)%360;
      view.lat=limit(drag.lat+dy*140/width/view.zoom,89);
      schedule();
    }
  }
  function up(e:PointerEvent){pointers.delete(e.pointerId);drag=null;}
  function zoom(factor:number){
    spin=false;flight=null;
    view.zoom=Math.max(1,Math.min(3,view.zoom*factor));
    schedule();
  }
  function reset(){city=null;spin=true;fly({...home});}
  function key(e:KeyboardEvent){
    if(e.key==='Home')reset();
    else if(e.key==='+'||e.key==='=')zoom(1.25);
    else if(e.key==='-')zoom(.8);
    else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
      spin=false;flight=null;
      view.lon+=(e.key==='ArrowLeft'?-10:e.key==='ArrowRight'?10:0)/view.zoom;
      view.lat=limit(view.lat+(e.key==='ArrowUp'?10:e.key==='ArrowDown'?-10:0)/view.zoom,89);
      schedule();
    }else return;
    e.preventDefault();
  }
  const events={pointerdown:down,pointermove:move,pointerup:up,pointercancel:up,lostpointercapture:up,keydown:key};
  const controller=new AbortController();
  for(const [name,fn] of Object.entries(events))overlay.addEventListener(name,fn as EventListener,{signal:controller.signal});
  return {
    reset,zoom,
    focus(place:Destination){
      spin=false;city=place;
      fly({lat:place.lat,lon:place.lon,zoom:1.65});
    },
    pause(value:boolean){
      paused=value;
      if(paused&&flight){view=flight.to;flight=null;}
      resume();
    },
    dispose(){
      disposed=true;controller.abort();observer.disconnect();resize.disconnect();
      cancelAnimationFrame(frame);globe?.dispose();
      surface.removeEventListener('webglcontextlost',lost);
      surface.removeEventListener('webglcontextrestored',init);
      document.removeEventListener('visibilitychange',resume);
    }
  };
}
