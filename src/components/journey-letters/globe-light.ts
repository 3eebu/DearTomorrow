import {project, type Camera} from './globe-surface';
import lights from './city-lights.json';

// Approximate subsolar point from UTC. The scene never asks for location.
function sunlight(camera:Camera,now:number) {
  const date=new Date(now);
  const elapsed=(now-Date.UTC(date.getUTCFullYear(),0,1))/86400000;
  const b=2*Math.PI*(elapsed-80)/365.25;
  const minutes=9.87*Math.sin(2*b)-7.53*Math.cos(b)-1.5*Math.sin(b);
  const lon=180-(elapsed%1)*360-minutes/4;
  const lat=23.44*Math.sin(b);
  return project({...camera,zoom:1},lon,lat);
}

// A single soft night wash over land, water and painted features. Precompute
// the visible hemisphere normals and reuse the result on both renderers.
export function createTwilight(){
  const n=144;
  const wash=document.createElement('canvas');
  wash.width=wash.height=n;
  const ink=wash.getContext('2d')!;
  const pixels=ink.createImageData(n,n);
  const depth=new Float32Array(n*n);
  let zoom=0,prevX=2,prevY=2,prevZ=2;

  function shade(view:Camera,sun:ReturnType<typeof sunlight>){
    if(view.zoom===zoom && Math.abs(sun.x-prevX)+Math.abs(sun.y-prevY)+Math.abs(sun.z-prevZ)<.002)return;
    prevX=sun.x;prevY=sun.y;prevZ=sun.z;
    const scale=2/n/view.zoom;
    for(let j=0;j<n;j++){
      const y=(j+.5-n/2)*scale;
      for(let i=0;i<n;i++){
        const x=(i+.5-n/2)*scale,k=i+n*j;
        if(zoom!==view.zoom)depth[k]=Math.sqrt(Math.max(0,1-x*x-y*y));
        const dot=x*sun.x+y*sun.y+depth[k]*sun.z;
        const sunset=Math.max(0,1-Math.abs(dot-.04)*4);
        const t=Math.max(0,Math.min(1,(.16-dot)/.4));
        const night=t*t*(3-2*t);
        pixels.data[4*k]=9+180*sunset;
        pixels.data[4*k+1]=23+59*sunset;
        pixels.data[4*k+2]=62+10*sunset;
        pixels.data[4*k+3]=215*night+50*sunset;
      }
    }
    zoom=view.zoom;
    ink.putImageData(pixels,0,0);
  }

  return (ctx:CanvasRenderingContext2D,view:Camera,strength:number,now:number)=>{
    const sun=sunlight(view,now);
    shade(view,sun);
    ctx.save();
    ctx.globalAlpha=strength;
    ctx.drawImage(wash,-1,-1,2,2);
    // Each pinprick represents the largest place in a coarse GeoNames cell.
    const radius=Math.max(.0026,1.6/ctx.canvas.width)*Math.sqrt(view.zoom);
    ctx.fillStyle='#ffdb87';
    const sphere={...view,zoom:1};
    for(const [i,[lon,lat]] of lights.entries()){
      const {x,y,z}=project(sphere,lon,lat);
      if(z<=.06)continue;
      const dark=-(x*sun.x+y*sun.y+z*sun.z);
      if(dark<.04)continue;
      ctx.globalAlpha=strength*Math.min(1,(dark-.04)*6,z*3);
      const size=radius*(i<120?1.55:1);
      ctx.beginPath();
      ctx.arc(x*view.zoom,y*view.zoom,size,0,Math.PI*2);
      ctx.fill();
    }
    ctx.restore();
    return sun;
  };
}
