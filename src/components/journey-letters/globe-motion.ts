import {loadPicture} from './globe-landscape';
import {makeIllustrator,type Destination} from './globe-illustrations';
import {createSurface,home,type Camera} from './globe-surface';

const limit=(value:number,max:number)=>Math.min(max,Math.max(-max,value));
export function mountGlobe(surface:HTMLCanvasElement,overlay:HTMLCanvasElement,onError:()=>void,onHome:()=>void){
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const image=loadPicture('earth');
  const illustrations=makeIllustrator(overlay);
  let globe:ReturnType<typeof createSurface>|undefined;
  let frame=0,last=0,elapsed=0,size=0,width=0,visible=false,disposed=false;
  let paused=media.matches,spin=true,city:Destination|null=null;
  const view={...home};
  let rendered:Camera|undefined;
  let renderedSize=0, night=0, live=false, velocity=0;
  let lightingTime=Date.now();
  const scene=surface.closest('.jg');
  let flight:{from:Camera;to:Camera;progress:number;duration:number}|null=null;

  function schedule(){
    if(!frame&&visible&&!disposed&&globe&&!document.hidden)frame=requestAnimationFrame(update);
  }
  function update(now:number){
    frame=0;
    if(!visible||document.hidden||!globe||!width)return;
    const delta=last?Math.min(.06,(now-last)/1000):0;
    last=now;
    if(!paused){
      elapsed+=delta;
      if(live)lightingTime=Date.now();
      if(velocity){
        view.lon=(view.lon+velocity*delta)%360;
        velocity*=Math.exp(-6*delta);
        if(Math.abs(velocity)<.15)velocity=0;
      }
    }
    const fade=paused||media.matches?1:delta*1.4;
    night=live?Math.min(1,night+fade):Math.max(0,night-fade);
    if(flight){
      flight.progress=Math.min(1,flight.progress+delta/flight.duration);
      const t=flight.progress**2*(3-2*flight.progress);
      const {from,to}=flight;
      view.lat=from.lat+(to.lat-from.lat)*t;
      view.lon=from.lon+(to.lon-from.lon)*t;
      // Leave room for the continents to turn, then ease in toward the pin.
      view.zoom=1+(from.zoom-1)*(1-t)**3+(to.zoom-1)*t**2;
      if(t===1)flight=null;
    }else if(spin&&!paused)view.lon=(view.lon+delta*1.05)%360;
    if(!rendered||renderedSize!==size||rendered.lon!==view.lon||rendered.lat!==view.lat||rendered.zoom!==view.zoom){
      globe.draw(view,size);
      rendered={...view};
      renderedSize=size;
    }
    illustrations.paint(view,city,elapsed,width,size,night,lightingTime);
    if(!paused||flight)schedule();
  }
  function fly(next:Camera){
    velocity=0;
    next.lon=view.lon+((next.lon-view.lon)%360+540)%360-180;
    if(paused||media.matches){Object.assign(view,next);flight=null;}
    else {
      const distance=Math.hypot(next.lon-view.lon,next.lat-view.lat);
      flight={from:{...view},to:next,progress:0,duration:.78+Math.min(1,distance/160)*.67};
    }
    schedule();
  }
  const resize=new ResizeObserver(([entry])=>{
    width=entry.contentRect.width;
    size=Math.min(1600,Math.round(width*Math.min(2,Math.max(1.25,devicePixelRatio))));
    schedule();
  });
  const observer=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    scene?.toggleAttribute('data-outside',!visible);
    last=0;schedule();
  });
  observer.observe(surface);
  resize.observe(surface);
  function resume(){last=0;schedule();}
  function init(){
    if(disposed)return;
    try{
      rendered=undefined;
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
  let pinch=0, lastX=0,lastMove=0,throwSpeed=0;
  function distance(){
    const [a,b]=pointers.values();
    return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  }
  function down(e:PointerEvent){
    if(e.button!==0)return;
    velocity=0;throwSpeed=0;
    lastX=e.clientX;lastMove=e.timeStamp;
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
      if(e.pointerType==='touch'&&Math.abs(dx)<5&&lastX===drag.x)return;
      const dt=e.timeStamp-lastMove;
      if(dt>0){
        const speed=(lastX-e.clientX)*145000/(dt*width*view.zoom);
        throwSpeed=throwSpeed*.35+limit(speed,150)*.65;
        lastX=e.clientX;lastMove=e.timeStamp;
      }
      spin=false;flight=null;
      view.lon=(drag.lon-dx*145/width/view.zoom)%360;
      view.lat=limit(drag.lat+dy*140/width/view.zoom,89);
      schedule();
    }
  }
  function up(e:PointerEvent){
    if(drag?.id===e.pointerId&&e.type==='pointerup'&&!paused&&!media.matches&&e.timeStamp-lastMove<65){
      velocity=throwSpeed;
    }
    pointers.delete(e.pointerId);drag=null;
  }
  function zoom(factor:number){
    spin=false;flight=null;velocity=0;
    view.zoom=Math.max(1,Math.min(3,view.zoom*factor));
    schedule();
  }
  function reset(){city=null;spin=true;fly({...home});}
  function key(e:KeyboardEvent){
    if(e.key==='Home'){reset();onHome();}
    else if(e.key==='+'||e.key==='=')zoom(1.25);
    else if(e.key==='-')zoom(.8);
    else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
      spin=false;flight=null;velocity=0;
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
      fly({lat:place.lat,lon:place.lon,zoom:2.1});
    },
    daylight(value:boolean){
      live=value;
      lightingTime=Date.now();
      schedule();
    },
    pause(value:boolean){
      paused=value;
      velocity=0;
      if(paused&&flight){Object.assign(view,flight.to);flight=null;}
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
