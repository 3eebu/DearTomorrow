import { MAX_MEMORIES, dayNumber, type Tree } from '@/lib/memory-tree';

// "cherry" is the original species key in version 1 backups. The four drawings
// use native artwork coordinates. Each tuple marks a petiole, not a leaf centre.
type Shoot = [x: number, y: number, angle: number];
const bud: Shoot[] = [[115,520,199],[257,506,-22],[162,550,135],[209,550,41]];
const junior: Shoot[] = [
  [444,324,188],[688,283,-15],[569,254,-56],[430,462,155],[703,453,13],
  [546,277,-129],[651,455,-79],[454,332,-102],[657,302,34],[439,463,223],
  [670,482,65],[583,358,-79],[493,369,155],[568,527,41],
];

// A fork on the painted branch, the centre and extent of its new growth,
// and the memory at which this limb starts to grow. Units are wood pixels.
type Limb = [forkX:number, forkY:number, centreX:number, centreY:number, radiusX:number, radiusY:number, start:number];
const young: Limb[] = [
  [361,57,353,-6,116,76,15], [116,257,74,223,102,74,15],
  [570,220,618,160,101,69,15], [113,394,47,391,125,64,15],
  [569,364,628,346,105,76,15], [204,140,154,92,116,68,15],
  [433,85,480,45,81,60,15], [221,291,222,238,73,66,15],
  [489,233,506,179,69,51,15], [596,406,684,450,87,60,15],
  [133,176,48,132,80,47,32], [277,206,286,169,75,53,43],
  [502,135,562,60,80,61,55], [65,412,-5,491,96,60,70],
  [491,363,466,319,68,55,84], [325,89,252,-74,107,61,98],
];

// Leave open sky through the forks. The tall leader leans left and the long
// right arm grows sideways in several steps, with a much lower second shelf.
const old: Limb[] = [
  [688,55,640,-58,217,103,121], [384,191,326,128,176,90,121],
  [1014,98,1071,17,163,96,121], [203,315,112,266,182,93,121],
  [1300,258,1382,200,188,80,121], [111,511,54,484,179,90,121],
  [1322,490,1407,457,190,87,121], [903,129,844,87,124,84,121],
  [592,193,538,160,147,80,121], [1260,165,1242,97,130,63,121],
  [375,295,311,312,146,69,121], [1150,314,1133,275,165,82,121],
  [822,199,756,217,128,61,121], [362,455,345,471,111,73,121],
  [1190,520,1195,546,157,69,121], [564,71,425,-12,124,79,121],
  [178,271,146,169,99,74,148], [1392,402,1532,334,152,84,171],
  [218,568,145,591,117,90,206], [915,97,880,-61,128,65,258],
  [337,212,237,21,136,69,317], [1362,252,1509,109,131,60,361],
  [698,68,568,-179,183,85,402], [57,416,-80,385,135,71,468],
  [1095,205,984,181,91,61,536], [1343,527,1485,575,160,70,602],
  [106,265,-48,189,126,61,703], [1419,237,1627,203,128,74,801],
  [442,186,361,-103,140,76,915], [1186,164,1278,-35,125,62,1010],
  [153,602,-6,658,100,59,1138], [775,102,780,-186,116,73,1294],
  [1440,508,1662,473,142,79,1501], [311,155,111,50,119,56,1700],
  [1459,371,1698,323,104,57,1910], [656,40,511,-245,113,46,2120],
];

const radians = Math.PI / 180;
const fract = (n:number) => n - Math.floor(n);
const mix = (a:number,b:number,t:number) => a + t*(b-a);

export function cherryArt(count:number) {
  const early = count <= 14;
  const mature = count > 120;
  const progress = mature ? Math.sqrt((count-121)/(MAX_MEMORIES-121)) : (count-15)/105;
  const [name,w,h,left,top,scale,length] = count<=4
    ? ['bud',690,740,-163,239,(275+18*count)/740,179-(count-1)*10] as const
    : early ? ['junior',818,1010,160,-30,(360+(count-5)*3)/1010,128-(count-5)*1.8] as const
    : mature ? ['old-wood',1536,1024,0,0,mix(.328,.379,progress),Math.min(97,1740/Math.sqrt(count+110))] as const
    : ['young-wood',712,935,0,0,mix(.347,.359,progress),Math.min(105,810/Math.sqrt(count+26))] as const;
  const width=w*scale, height=h*scale;
  return {name,width,height,x:420-width/2,y:530-height,left,top,scale,length,
    points:count<=4 ? bud : junior,limbs:early ? [] : mature ? old : young};
}

type Point = {x:number;y:number;attachment?:Point};
type Site = Point & { angle:number; shade:number; parent:Point; clearance:number; limb:number };
const distance = (a:Point,b:Point) => (a.x-b.x)**2+(a.y-b.y)**2;

// Grow one shoot at a time. Only consider limbs that have already grown.
// A deterministic sequence lets each saved memory keep its place as the
// canopy fills. The little uneven scallops interrupt the edges of each spray.
function branchSites(count:number, limbs:Limb[], length:number) {
  const sites:Site[]=[];
  // A 3 x 3 neighbourhood covers every possible overlap, even for the
  // longest blade (1.14 times the nominal length) on a neighbouring spray.
  const cellSize=Math.max(48,Math.ceil(length*1.14*24/38/Math.sqrt(.78)));
  const cells=new Map<number,Map<number,Site[]>>();
  const cell=(v:number)=>Math.floor(v/cellSize);
  function nearest(candidate:Point,best:number){
    const x=cell(candidate.x),y=cell(candidate.y);
    let gap=Infinity;
    for(let j=y-1;j<=y+1;j++){
      const row=cells.get(j);
      if(!row)continue;
      for(let k=x-1;k<=x+1;k++){
        const bucket=row.get(k);
        if(!bucket)continue;
        for(const other of bucket){
          gap=Math.min(gap,distance(other,candidate));
          if(gap<=best)return gap;
        }
      }
    }
    // A sparse branch may have its nearest neighbour outside these cells.
    if(gap>cellSize*cellSize){
      for(let k=0;k<sites.length && gap>best;k++)gap=Math.min(gap,distance(sites[k],candidate));
    }
    return gap;
  }
  const groups=limbs.filter(limb=>limb[6]<=count).map(([x,y,cx,cy,w,h,start],limb)=>
    ({x,y,cx,cy,w,h,start,limb,tips:[] as Site[]}));
  for(let i=0;i<count;i++){
    let group=groups[0], best=Infinity;
    for(const g of groups){
      if(g.start>i+1 && g.start>limbs[0][6]) break;
      const load=(g.tips.length+.25)/(g.w*g.h);
      if(load<best){best=load;group=g;}
    }
    const {cx,cy,w,h,tips}=group;
    let target={x:cx,y:cy}, clearance=0;
    for(let n=0;n<14;n++){
      const t=i*14+n+1, a=t*2.39996323;
      const r=tips.length ? Math.sqrt(fract(t*.754877666)) *
        (1+.116*Math.cos(3*a+cx)+.08*Math.sin(5*a+cy)) : .08;
      const candidate={x:cx+w*r*Math.cos(a),y:cy+h*r*Math.sin(a)};
      const gap=nearest(candidate,clearance);
      if(gap>clearance){clearance=gap;target=candidate;}
    }
    let parent:Point=group;
    for(const tip of tips){
      if(distance(tip,target)<distance(parent,target)) parent=tip;
    }
    const angle=Math.atan2(target.y-parent.y,target.x-parent.x)/radians+(fract((i+1)*.618034)-.5)*97;
    // Light comes from above left. Model each spray as a rounded surface
    // so even low branches have a lit edge and a sheltered underside.
    const u=(target.x-cx)/w, v=(target.y-cy)/h;
    const shade=.86*v+.46*u+.14*Math.sin(target.x*.04+target.y*.016);
    const site={...target,angle,shade,parent,clearance,limb:group.limb};
    // Reserve hit space in both directions as each new leaf is placed.
    const x=cell(site.x),y=cell(site.y);
    for(let j=y-1;j<=y+1;j++){
      const row=cells.get(j);
      if(!row)continue;
      for(let k=x-1;k<=x+1;k++){
        const bucket=row.get(k);
        if(!bucket)continue;
        for(const other of bucket){
          const gap=distance(site,other)*(site.limb===other.limb?1:.78);
          site.clearance=Math.min(site.clearance,gap);
          other.clearance=Math.min(other.clearance,gap);
        }
      }
    }
    const row=cells.get(y)??new Map<number,Site[]>();
    const bucket=row.get(x)??[];
    bucket.push(site);
    row.set(x,bucket);
    cells.set(y,row);
    tips.push(site);
    sites.push(site);
  }
  return sites;
}

function stem(a:Point,b:Point,bend:number,width:number){
  const x=mix(a.x,b.x,.5)+(a.y-b.y)*bend;
  const y=mix(a.y,b.y,.5)+(b.x-a.x)*bend;
  const length=Math.hypot(b.x-a.x,b.y-a.y)||1;
  const dx=width*(a.y-b.y)/length, dy=width*(b.x-a.x)/length;
  const at=(x:number,y:number)=>x.toFixed(1)+' '+y.toFixed(1);
  return 'M'+at(a.x-dx,a.y-dy)+'Q'+at(x-dx*.55,y-dy*.55)+' '+at(b.x,b.y)+
    'Q'+at(x+dx*.55,y+dy*.55)+' '+at(a.x+dx,a.y+dy)+'Z';
}

export function cherryModel(memories: Tree['memories'], today: string, preview=false) {
  const count=preview?1300:memories.length;
  const art=cherryArt(count);
  const sites=art.limbs.length ? branchSites(count,art.limbs,art.length) : [];
  const now=dayNumber(today);
  const origin={x:art.x-art.left*art.scale,y:art.y-art.top*art.scale};
  // Match each spray to its painted fork. A gust reaches the left side first,
  // with a little shelter lower in the crown. Keep the wood and blades in sync.
  const branches=art.limbs.filter(limb=>limb[6]<=count).map(([x,y,cx,cy,w,h])=>{
    const reach=Math.hypot(cx-x,cy-y)+Math.max(w,h);
    const turn=Math.min(2.4,180/Math.PI*1.75/(art.scale*reach));
    return {
      x:origin.x+x*art.scale,y:origin.y+y*art.scale,
      delay:-10+(origin.x+cx*art.scale)/160+(origin.y+cy*art.scale)/490,
      turn:turn*(Math.abs(cy-y)>Math.abs(cx-x)?Math.sign(y-cy):Math.sign(cx-x)),
      paths:['','',''],indices:[] as number[],
    };
  });
  const ordered=[...memories].sort((a,b)=>a.slot-b.slot);
  const leaves=Array.from({length:count},(_,index)=>{
    const memory=ordered[index], slot=memory?.slot??index;
    const wash=fract((slot+1)*.61803399);
    const site=sites[index];
    const length=art.length*(.82+.32*wash);
    let shoot:Shoot=art.points[index];
    if(site){
      const reach=length*.53;
      const base={x:site.x-reach*Math.cos(site.angle*radians),y:site.y-reach*Math.sin(site.angle*radians)};
      shoot=[base.x,base.y,site.angle];
      site.attachment=base;
      const parent=site.parent.attachment ?? site.parent;
      const span=distance(parent,base);
      const rank=span>7000?2:span>1200?1:0;
      const branch=branches[site.limb];
      branch.paths[rank]+=stem(parent,base,(wash-.5)*.49,[.85,1.7,2.9][rank]);
      branch.indices.push(index);
    }
    const [x,y,angle]=shoot;
    const older=!memory || now-dayNumber(memory.date)>120;
    // Keep the grain and veins of the painted blades. Choose the wash at
    // the attachment point, independent of camera zoom and wind animation.
    const depth=site ? site.shade+(site.y-190)*.00065
      : count<=4 ? (y-540)/45 : (y-370)/235;
    const shade=depth+(wash-.5)*.42-(older?0:.18);
    const palette=shade<-.66 ? 0 : shade<-.22 ? 1+slot%3 : shade<.48 ? 4+slot%4 : 8+slot%2;
    return {
      id:memory?.id??String(index),slot,flower:memory?.milestone??false,stem:'',wash,angle,
      palette,size:length*art.scale/48,
      x:origin.x+x*art.scale,y:origin.y+y*art.scale,
      radius:site?Math.min(24,Math.sqrt(site.clearance)*38/length):24,
    };
  });
  return {art,size:1,leaves,trunk:[],bark:[],boughs:[],twigs:[],sprays:[],branches};
}
