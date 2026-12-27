import {project, type Camera} from './globe-surface';

export type Destination={name:string;lon:number;lat:number;zone:string};
const pictures=['pine','palm','grove','ridge','sail','plane'] as const;
type Illustration = typeof pictures[number];
type Point=ReturnType<typeof project>;
export function loadPicture(name:string){
  const image=new Image();
  image.src='/journeys/'+name+'.webp';
  return image;
}

const details: [Illustration,number,number,number][]=[
  ['pine',16,61,.095],['pine',65,60,.095],['pine',105,58,.11],['pine',144,61,.08],
  ['ridge',10,46,.14],['ridge',89,30,.235],['ridge',100,45,.115],['ridge',48,33,.105],
  ['palm',6,26,.074],['palm',46,21,.072],['grove',21,0,.112],['grove',30,-15,.073],
  ['grove',78,16,.066],['grove',115,0,.076],['grove',106,15,.072],['pine',140,39,.065],
  ['ridge',170,-43,.09],['grove',149,-25,.08],['palm',126,-21,.068],
  ['pine',-134,61,.075],['pine',-101,56,.12],['pine',-72,49,.094],
  ['ridge',-115,46,.154],['grove',-85,33,.08],['palm',-100,20,.073],
  ['ridge',-74,-13,.114],['grove',-58,-5,.13],['ridge',-70,-35,.105],['grove',-48,-20,.071]
];
// A sample great-circle flight on the opening screen. Saved itineraries
// continue to use their own dates and locations in JourneyMap.
const from={lon:74.35071,lat:31.558},to={lon:-.12574,lat:51.50853};
function along(a:Point,b:Point,t:number){
  const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,z=a.z+(b.z-a.z)*t;
  const length=Math.hypot(x,y,z);
  return {x:x/length,y:y/length,z:z/length};
}

export function makeIllustrator(canvas:HTMLCanvasElement) {
  const icons=new Map(pictures.map(name=>[name,loadPicture(name)]));
  const ctx=canvas.getContext('2d')!;
  return {
    ready:Promise.all([...icons.values()].map(img=>img.decode().catch(()=>null))),
    paint(view:Camera,city:Destination|null,time:number,width:number,px:number) {
      if(canvas.width!==px)canvas.width=canvas.height=px;
      ctx.setTransform(px/2,0,0,px/2,px/2,px/2);
      ctx.clearRect(-1,-1,2,2);
      ctx.imageSmoothingQuality='high';
      const unit=2/width;
      function icon(name:Illustration,p:Point,w:number,angle=0,alpha=1) {
        const img=icons.get(name)!;
        if(!img.naturalWidth||p.z<=0)return;
        const h=w*img.naturalHeight/img.naturalWidth;
        ctx.save();
        ctx.translate(p.x,p.y);
        ctx.rotate(angle);
        ctx.globalAlpha=Math.min(1,p.z*5)*alpha;
        if(name==='plane'){
          ctx.shadowColor='rgba(52,31,10,.34)';
          ctx.shadowOffsetY=px*.04;
          ctx.shadowOffsetX=px*.009;
        }
        ctx.drawImage(img,-w/2,-h*.8,w,h);
        ctx.restore();
      }
      function label(p:Point,text:string,dir:number) {
        if(p.z<.15)return;
        ctx.save();
        ctx.globalAlpha=Math.min(1,(p.z-.15)*5);
        const font=Math.max(11.5*unit,.052);
        ctx.font='italic bold '+font+'px Georgia, serif';
        ctx.textAlign='center';
        ctx.textBaseline='middle';
        const w=Math.min(1.14,ctx.measureText(text).width+font*.76);
        const x=Math.min(.97-w/2,Math.max(w/2-.97,p.x+dir*(w/2+.024)));
        const y=p.y+(dir===0?-font*1.17:dir===1?font*.69:-.018);
        ctx.fillStyle='#702b27';
        ctx.beginPath();ctx.arc(p.x,p.y,font*.21,0,Math.PI*2);ctx.fill();
        ctx.fillStyle='#ffe9bc';
        ctx.beginPath();ctx.roundRect(x-w/2,y-font*.63,w,font*1.26,.012);ctx.fill();
        ctx.fillStyle='#35241b';
        ctx.fillText(text,x,y+font*.045,w-font*.5);
        ctx.restore();
      }
      for(const [name,lon,lat,w] of details) {
        const p=project(view,lon,lat);
        icon(name,p,w*(name==='ridge'?1.28:1.55)*(.66+.34*p.z)*Math.sqrt(view.zoom));
      }
      for(const [lon,lat] of [[65,-9],[-28,8],[-143,-15],[167,17],[-36,-35]]){
        const p=project(view,lon+6*Math.sin(time*.045),lat);
        icon('sail',p,.105,.055*Math.sin(time*1.3));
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
        ctx.strokeStyle='#742e20';ctx.setLineDash([.022,.015]);ctx.stroke();ctx.setLineDash([]);
        const t=(.43+time/52)%1,p=along(a,b,t),next=along(a,b,t+.002);
        const angle=Math.atan2(p.y-next.y,p.x-next.x);
        const fade=Math.min(1,t*7,(1-t)*7);
        icon('plane',{...p,y:p.y-.048},.212,angle,fade);
        label(a,'Lahore',1);label(b,'London',-1);
      }
    }
  };
}
