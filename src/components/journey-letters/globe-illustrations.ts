import {makeLandscape} from './globe-landscape';
import {createTwilight} from './globe-light';
import {project, type Camera} from './globe-surface';

export type Destination={name:string;lon:number;lat:number;zone:string};
type Point=ReturnType<typeof project>;
// A sample great-circle flight on the opening screen. Saved itineraries
// continue to use their own dates and locations in JourneyMap.
const from={lon:74.35071,lat:31.558},to={lon:-.12574,lat:51.50853};
function along(a:Point,b:Point,t:number){
  const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,z=a.z+(b.z-a.z)*t;
  const length=Math.hypot(x,y,z);
  return {x:x/length,y:y/length,z:z/length};
}

export function makeIllustrator(canvas:HTMLCanvasElement) {
  const ctx=canvas.getContext('2d')!;
  const landscape=makeLandscape(ctx);
  let twilight:ReturnType<typeof createTwilight>|undefined;
  return {
    ready:landscape.ready,
    paint(view:Camera,city:Destination|null,time:number,width:number,px:number,night:number,now:number) {
      if(canvas.width!==px)canvas.width=canvas.height=px;
      ctx.setTransform(px/2,0,0,px/2,px/2,px/2);
      ctx.clearRect(-1,-1,2,2);
      ctx.imageSmoothingQuality='high';
      const unit=2/width;
      function label(p:Point,text:string,dir:number) {
        if(p.z<.15)return;
        ctx.save();
        ctx.globalAlpha=Math.min(1,(p.z-.15)*5);
        const font=Math.max(11.5*unit,.052);
        ctx.font='italic bold '+font+'px Georgia, serif';
        ctx.textAlign='center';
        ctx.textBaseline='middle';
        const w=Math.min(1.14,ctx.measureText(text).width+font*.76);
        const y=p.y+(dir===0?-font*1.17:dir===1?font*.69:-.018);
        // Keep the entire paper label inside its local latitude on the disc.
        const extent=Math.sqrt(Math.max(0,1-(Math.abs(y)+font*.65)**2))-.01;
        if(extent<w/2){ctx.restore();return;}
        const x=Math.min(extent-w/2,Math.max(w/2-extent,p.x+dir*(w/2+.024)));
        if(dir===0){
          ctx.fillStyle='#ffe9bc';
          ctx.beginPath();ctx.arc(p.x,p.y,font*.33,0,Math.PI*2);ctx.fill();
          ctx.strokeStyle='#702b27';ctx.lineWidth=font*.055;ctx.stroke();
        }
        ctx.fillStyle='#702b27';
        ctx.beginPath();ctx.arc(p.x,p.y,font*.21,0,Math.PI*2);ctx.fill();
        ctx.fillStyle='#ffe9bc';
        ctx.beginPath();ctx.roundRect(x-w/2,y-font*.63,w,font*1.26,.012);ctx.fill();
        ctx.fillStyle='#35241b';
        ctx.fillText(text,x,y+font*.045,w-font*.5);
        ctx.restore();
      }
      landscape.terrain(view);
      landscape.water(view,time);
      let sun:Point|undefined;
      if(night>0){
        twilight??=createTwilight();
        sun=twilight(ctx,view,night,now);
      }
      if(city){
        const p=project(view,city.lon,city.lat);
        if(Math.hypot(p.x,p.y)<.9)label(p,city.name.split(',')[0],0);
      }else if(view.zoom===1){
        const a=project(view,from.lon,from.lat),b=project(view,to.lon,to.lat);
        ctx.beginPath();
        let visible=false;
        for(let i=0;i<=64;i++){
          const p=along(a,b,i/64);
          if(p.z>0){
            if(visible)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);
          }
          visible=p.z>0;
        }
        ctx.lineWidth=Math.max(.006,unit*1.5);
        ctx.strokeStyle='#742e20';
        if(sun){
          const route=ctx.createLinearGradient(a.x,a.y,b.x,b.y);
          for(let i=0;i<=8;i++){
            const p=along(a,b,i/8);
            const dot=p.x*sun.x+p.y*sun.y+p.z*sun.z;
            const amount=Math.max(0,Math.min(1,.56-dot*4))*night;
            route.addColorStop(i/8,`rgb(${116+139*amount},${46+183*amount},${32+132*amount})`);
          }
          ctx.strokeStyle=route;
        }
        ctx.setLineDash([.022,.015]);ctx.stroke();ctx.setLineDash([]);
        const t=(.43+time/52)%1,p=along(a,b,t),next=along(a,b,t+.002);
        landscape.aircraft(p,next,t,unit);
        label(a,'Lahore',1);label(b,'London',-1);
      }
    }
  };
}
