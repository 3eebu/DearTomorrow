import {project,type Camera} from './globe-surface';

export function loadPicture(name:string){
  const image=new Image();
  image.src='/journeys/'+name+'.webp';
  return image;
}

const land=['alps','himalaya','dunes','acacia','pines','oasis','terraces','forest','cottage'] as const;
type Land=typeof land[number];
type Point=ReturnType<typeof project>;

// Longitude, latitude, width in globe radii, tilt and optional zoom threshold.
// The foothills and trees share a ground line with their painted shadows.
export const features:[Land,number,number,number,number?,number?][]=[
  ['pines',16,62,.145],['alps',10,46,.179],['cottage',23,50,.145,0,1.13],
  ['pines',42,60,.12,0,1.4],['pines',70,59,.18],['alps',95,49,.22,-.1],
  ['pines',119,62,.17],['pines',145,58,.11,.1,1.35],
  ['himalaya',88,30.5,.327,-.04],['alps',48,33,.15,.24],
  ['terraces',77,17,.112],['forest',106,15,.12],['terraces',112,30,.17],
  ['forest',115,0,.13],['alps',139,36,.115,-.3,1.25],
  ['dunes',7,24,.27,.06],['oasis',-3,17,.115],['oasis',44,23,.13],
  ['dunes',50,19,.15,0,1.25],['oasis',30,26,.09,0,1.4],
  ['acacia',34,4,.165],['forest',20,-2,.19],['acacia',25,-19,.14],
  ['dunes',17,-23,.077,.1,1.4],['alps',38,11,.128,.1,1.2],
  ['alps',170,-43,.12,-.4],['forest',144,-19,.13],['dunes',130,-25,.2],
  ['cottage',148,-34,.11],['forest',146,-6,.1,.2,1.4],
  ['himalaya',-149,63,.2],['pines',-114,57,.19],['pines',-74,50,.165],
  ['himalaya',-112,43,.23,.32],['cottage',-88,39,.144],['dunes',-111,34,.11,0,1.3],
  ['oasis',-101,22,.102],['forest',-85,14,.097,0,1.25],
  ['alps',-74,5,.14],['forest',-57,-5,.25],['forest',-68,-9,.13,.2,1.4],
  ['himalaya',-72,-16,.185,.44],['terraces',-48,-19,.14],
  ['alps',-70,-35,.13,.5],['cottage',-61,-33,.105,0,1.4],
  ['himalaya',-70,-49,.115,.33,1.1]
];

const boats=[
  // Clear open-water tracks in the Indian, Atlantic and Pacific oceans.
  [65,-9,6,0],[-28,8,6,1.7],[-143,-15,10,3],[164,21,8,1],[-33,-35,9,4.6]
];
const glints=[
  [54,-13],[67,-3],[74,-20],[1,-9],[-31,26],[-22,1],[-41,-19],[-46,41],
  [-131,19],[-146,-8],[-168,5],[-115,-26],[-99,-4],[-148,43],[153,25],
  [168,-23],[91,-12],[95,-34],[39,-38],[133,-46],[-20,-47],[-64,24]
];

export function makeLandscape(ctx:CanvasRenderingContext2D){
  const sprites=new Map([...land,'sail' as const,'plane' as const].map(name=>[name,loadPicture(name)]));
  const ready=Promise.all([...sprites.values()].map(image=>image.decode().catch(()=>null)));

  function terrain(view:Camera){
    const scale=Math.sqrt(view.zoom);
    for(const [name,lon,lat,size,angle=0,threshold=.75] of features){
      if(view.zoom<=threshold)continue;
      const p=project(view,lon,lat);
      const img=sprites.get(name)!;
      if(!img.naturalWidth||p.z<=.12||Math.hypot(p.x,p.y)>1.1)continue;
      const light=(-.43*p.x-.54*p.y)/view.zoom+.69*p.z;
      const w=size*scale*(.88+.31*p.z);
      const h=w*img.naturalHeight/img.naturalWidth*(name==='alps'?1.52:1.28);
      ctx.save();
      ctx.translate(p.x,p.y);
      ctx.globalAlpha=Math.min(1,(p.z-.12)*4,(view.zoom-threshold)*4)*(.89+.11*light);
      // Shorter, more oblique silhouettes at the rim, upright at the centre.
      ctx.rotate(angle+.22*p.x/view.zoom);
      ctx.scale(1-.3*(p.x/view.zoom)**2,1-.14*(p.y/view.zoom)**2);
      ctx.drawImage(img,-w/2,-h*.84,w,h);
      ctx.restore();
    }
  }

  function water(view:Camera,time:number){
    ctx.save();
    ctx.lineCap='round';
    ctx.lineWidth=.0038;
    ctx.strokeStyle='#fff4c6';
    for(const [i,[lon,lat]] of glints.entries()){
      const p=project(view,lon,lat);
      if(p.z<.22||Math.hypot(p.x,p.y)>1)continue;
      const phase=i*1.718+time*.86;
      const flash=(1+Math.sin(phase))*.5;
      ctx.globalAlpha=flash*flash*p.z*.78;
      ctx.beginPath();
      for(let j=-1;j<=1;j++){
        const x=p.x+Math.sin(phase+j*3)*.018,y=p.y+j*.012;
        const half=(j===0?.027:.014)*p.z;
        ctx.moveTo(x-half,y);
        ctx.quadraticCurveTo(x,y+.004,x+half,y);
      }
      ctx.stroke();
    }
    const boat=sprites.get('sail')!;
    for(const [lon,lat,span,offset] of boats){
      const phase=time*.054+offset;
      const p=project(view,lon+span*Math.sin(phase),lat);
      if(p.z<=.1||!boat.naturalWidth||Math.hypot(p.x,p.y)>1.1)continue;
      const speed=Math.cos(phase);
      const w=.107*Math.sqrt(view.zoom)*(.6+.4*p.z);
      ctx.save();
      ctx.translate(p.x,p.y+.003*Math.sin(time*1.3+offset));
      ctx.scale(speed<0?-1:1,1);
      ctx.globalAlpha=Math.min(1,(p.z-.1)*4,Math.abs(speed)*7);
      // White ink trailing the stern, opposite the direction of travel.
      ctx.beginPath();
      for(let j=0;j<3;j++){
        const x=-w*(j*.24+.25+.07*Math.sin(time*2-j)),y=.007*(j-1);
        ctx.moveTo(x,y);ctx.lineTo(x-w*(.4-j*.08),y+.002);
      }
      ctx.stroke();
      ctx.rotate(.05*Math.sin(time*1.3+offset));
      const h=w*boat.naturalHeight/boat.naturalWidth;
      ctx.drawImage(boat,-w/2,-h*.94,w,h);
      ctx.restore();
    }
    ctx.restore();
  }

  function aircraft(p:Point,next:Point,phase:number,unit:number){
    const plane=sprites.get('plane')!;
    if(p.z<=0||!plane.naturalWidth)return;
    const air=Math.min(1,phase*6,(1-phase)*6);
    const rise=.075*air;
    const w=Math.max(48*unit,.216)*(.77+.23*air);
    const h=w*plane.naturalHeight/plane.naturalWidth;
    const heading=Math.atan2(next.y-p.y,next.x-p.x);
    const facingRight=next.x>p.x;
    ctx.save();
    ctx.globalAlpha=Math.min(1,p.z*5,phase*11,(1-phase)*11);
    ctx.translate(p.x,p.y-rise);
    ctx.rotate((facingRight?heading:Math.atan2(p.y-next.y,p.x-next.x))*.7);
    if(facingRight)ctx.scale(-1,1);
    ctx.shadowColor='rgba(42,26,9,.27)';
    ctx.shadowOffsetY=ctx.canvas.height*(rise+h*.43)/2;
    ctx.shadowOffsetX=ctx.canvas.height*rise*.18;
    ctx.drawImage(plane,-w/2,-h*.7,w,h);
    ctx.restore();
  }
  return {ready,terrain,water,aircraft};
}
