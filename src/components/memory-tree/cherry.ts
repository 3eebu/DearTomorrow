import { dayNumber, type Tree } from '@/lib/memory-tree';
import type { PaintedLeaf } from '@/lib/memory-tree-illustration';

// "cherry" is the original species key in version 1 backups. The four drawings
// use native artwork coordinates. Each tuple marks a petiole, not a leaf centre.
type Shoot = [x: number, y: number, angle: number];
const bud: Shoot[] = [[115,520,199],[257,506,-22],[162,550,135],[209,550,41]];
const junior: Shoot[] = [
  [444,324,188],[688,283,-15],[569,254,-56],[430,462,155],[703,453,13],
  [546,277,-129],[651,455,-79],[454,332,-102],[657,302,34],[439,463,223],
  [670,482,65],[583,358,-79],[493,369,155],[568,527,41],
];
const grove: Shoot[] = [
  [925,316,196],[1294,264,-55],[1158,106,-61],[1367,421,14],[1009,182,-120],
  [914,450,152],[1388,366,-27],[1068,245,201],[1328,197,-15],[1127,136,-112],
  [891,405,197],[1255,416,-91],[1294,294,19],[1029,328,-65],[930,218,174],
  [1417,473,21],[1126,407,-110],[1232,142,-70],[956,430,95],[1401,266,-9],
  [1077,250,-65],[1360,411,90],[963,343,138],[1175,346,-42],[1190,174,11],
  [871,464,197],[1034,412,147],[1132,276,39],[1304,248,239],
];
const crown: Shoot[] = [
  [319,295,205],[1055,189,-41],[724,55,-81],[1263,378,15],[446,207,-117],
  [1393,503,19],[568,288,134],[871,246,-15],[168,510,175],[954,78,-69],
  [541,162,188],[1242,252,-24],[370,432,145],[814,194,-95],[1053,343,41],
  [332,170,201],[648,87,-131],[1324,326,-34],[149,294,205],[501,273,228],
  [206,535,41],[75,371,151],[606,238,-116],[1439,397,23],[1158,167,15],
  [832,54,-32],[1150,445,-25],[530,76,207],[295,480,85],[1008,311,-40],
  [739,213,161],[1320,529,123],
];

// Interior sprays live within the canopy, leaving the trunk and gaps exposed.
// Select the most spacious of twelve candidates for each successive memory.
// The prefix stays fixed as entries are added, including after a reload.
const sprays = [
  [759,81,336,105],[396,215,214,89],[1132,205,223,96],
  [201,355,221,89],[710,241,279,94],[1323,359,211,90],
  [238,509,224,81],[1214,513,246,90],[434,331,122,85],[1036,345,126,89],
];
const centers = crown.map(([x,y,a]) => [x+34*Math.cos(a*Math.PI/180),y+34*Math.sin(a*Math.PI/180)]);
function nextCenter() {
  let winner = [0,0], clearance = -1;
  for (let n=0;n<12;n++) {
    const t=12*centers.length+n;
    const [cx,cy,w,h]=sprays[t%sprays.length];
    const a=t*2.3999632297, r=Math.sqrt(((t+1)*.754877666)%1);
    const x=cx+w*r*Math.cos(a), y=cy+h*r*Math.sin(a);
    let gap=Infinity;
    for (let i=0;i<centers.length && gap>clearance;i++) {
      gap=Math.min(gap,(centers[i][0]-x)**2+(centers[i][1]-y)**2);
    }
    if (gap>clearance) { winner=[x,y]; clearance=gap; }
  }
  return winner;
}

export function cherryArt(count: number) {
  const [name,w,h,left,top,height,points,length] = count<=4
    ? ['bud',690,740,-163,239,300+20*count,bud,179-(count-1)*10] as const
    : count<=14 ? ['junior',818,1010,160,-30,410+(count-5)*5,junior,128-(count-5)*1.8] as const
    : count<=29 ? ['grove',1140,1180,580,-180,469+(count-15)*3,grove,109-(count-15)*1.2] as const
    : ['crown',1980,1290,-222,-250,516+26*(1-Math.exp(-(count-30)/84)),crown,Math.min(65,619/Math.sqrt(count))] as const;
  const scale=height/h;
  const width=w*scale;
  return {name,width,height,x:420-width/2,y:530-height,left,top,scale,points,length};
}

export function cherryModel(memories: Tree['memories'], today: string) {
  const art=cherryArt(memories.length);
  const now=dayNumber(today);
  const leaves: PaintedLeaf[]=[...memories].sort((a,b)=>a.slot-b.slot).map((memory,index)=>{
    const wash=((memory.slot+1)*.61803399)%1;
    const length=art.length*(.86+.23*wash);
    let shoot: Shoot=art.points[index];
    if (!shoot) {
      if (index>=centers.length) centers.push(nextCenter());
      const [x,y]=centers[index];
      const angle=(x<768?180:0)+(wash-.5)*210;
      shoot=[x-.57*length*Math.cos(angle*Math.PI/180),y-.57*length*Math.sin(angle*Math.PI/180),angle];
    }
    const [x,y,angle]=shoot;
    const days=now-dayNumber(memory.date);
    const shade=days>120 && (wash<.45 || (y>330 && art.name==='crown') || (memories.length>250 && wash<.86));
    return {
      id:memory.id,slot:memory.slot,flower:memory.milestone,stem:'',wash,angle,
      palette:(shade?4:0)+memory.slot%4,size:length*art.scale/48,
      x:art.x+(x-art.left)*art.scale,y:art.y+(y-art.top)*art.scale,
    };
  });
  return {size:1,leaves,trunk:[],bark:[],boughs:[],twigs:[],sprays:[]};
}
