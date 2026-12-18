import { dayNumber, type Tree } from '@/lib/memory-tree';
import type { PaintedLeaf } from '@/lib/memory-tree-illustration';

// Coordinates are relative to each painted silhouette, measured from its upper left.
// The first memories sit on individual branches. A low-discrepancy sequence fills
// the remaining crown without needing a stored position for every leaf.
const sprout = [[.29,.31]];
const sapling = [[.23,.41],[.78,.35],[.50,.14],[.62,.23]];
const young = [[.15,.40],[.77,.29],[.45,.14],[.67,.47],[.27,.24],[.85,.54],[.36,.54],
  [.52,.32],[.20,.57],[.63,.17],[.41,.39],[.80,.42],[.31,.42],[.52,.52]];
const bloom = [[.17,.39],[.73,.25],[.47,.12],[.66,.48],[.27,.22],[.86,.49],[.38,.49],
  [.50,.30],[.15,.55],[.59,.15],[.34,.36],[.82,.36],[.24,.48],[.54,.50],
  [.42,.26],[.72,.39],[.91,.58],[.25,.36],[.52,.21],[.08,.47],[.61,.36],
  [.35,.18],[.64,.24],[.46,.41],[.76,.56],[.32,.57],[.69,.15],[.56,.42],[.18,.31]];
const mature = [[.19,.42],[.68,.22],[.45,.12],[.69,.54],[.27,.21],[.88,.57],[.35,.49],
  [.49,.32],[.13,.62],[.56,.18],[.39,.26],[.79,.37],[.28,.54],[.54,.53],
  [.62,.39],[.32,.12],[.57,.29],[.82,.67],[.19,.28],[.28,.34],[.21,.69],
  [.12,.50],[.43,.39],[.92,.69],[.68,.15],[.50,.21],[.75,.44],[.59,.10],
  [.33,.61],[.74,.27],[.48,.47],[.64,.63]];

export function cherryArt(count: number) {
  // All plates share a ground line at y=516 in an 840 by 560 scene.
  const [name, ratio, height, points] = count === 1 ? ['sprout',400/450,220,sprout] as const
    : count <= 4 ? ['sapling',480/560,262+(count-2)*25,sapling] as const
    : count <= 14 ? ['young',584/568,342+(count-5)*7,young] as const
    : count <= 29 ? ['bloom',636/580,414+(count-15)*3,bloom] as const
    : ['cherry',1.5,469+44*(1-Math.exp(-(count-30)/56)),mature] as const;
  const width = height * ratio;
  const x = (840-width)/2, y = 516-height;
  return {name,width,height,x,y,points};
}

// Add points in a stable order. For each new leaf choose the widest gap among
// twelve candidates, so a crowded crown doesn't bury a memory under its neighbor.
function placeInCrown(centers:number[][]) {
  let best=[0,0], clearance=-1;
  for(let n=0;n<12;n++){
    const t=12*centers.length+n;
    const a=t*2.3999632297, r=Math.sqrt(((t+1)*.754877666)%1);
    const across=Math.cos(a)*r;
    const x=.5+.44*across, y=.347+.275*Math.sin(a)*r+.19*across*across;
    let gap=Infinity;
    for(let i=0;i<centers.length&&gap>clearance;i++){
      gap=Math.min(gap,((centers[i][0]-x)*1.5)**2+(centers[i][1]-y)**2);
    }
    if(gap>clearance){best=[x,y];clearance=gap;}
  }
  return best;
}

export function cherryModel(memories:Tree['memories'],today:string) {
  const count=memories.length, art=cherryArt(count);
  const centers=art.points.slice(0,count);
  const size=count<5 ? 1.19 : count<15 ? .96 : Math.min(.83,4.7/Math.sqrt(count));
  const now=dayNumber(today);
  const leaves:PaintedLeaf[]=[...memories].sort((a,b)=>a.slot-b.slot).map((memory,index)=>{
    if(index>=centers.length) centers.push(placeInCrown(centers));
    const [u,v]=centers[index];
    const days=now-dayNumber(memory.date);
    const wash=((memory.slot+1)*.61803399)%1;
    return {
      id:memory.id,slot:memory.slot,flower:memory.milestone,stem:'',wash,size,
      angle:(u<.5 ? 180 : 0)+(wash-.5)*115,
      palette:days<80 ? 0 : days<365 ? 1 : days<950 ? 2 : days<1600 ? 3 : 4,
      x:art.x+art.width*u,y:art.y+art.height*v,
    };
  });
  return {size:1,leaves,trunk:[],bark:[],boughs:[],twigs:[],sprays:[]};
}
