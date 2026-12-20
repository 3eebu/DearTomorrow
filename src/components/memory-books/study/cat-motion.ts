// Room coordinates are the same 1672 × 941 units as the painting. All
// positions are paw contacts, including when switching between drawings.
export type Point={x:number;y:number};
export const spots={
  desk:{x:704,y:559},seat:{x:986,y:742},shelf:{x:1310,y:499},
  left:{x:341,y:854},right:{x:490,y:854},
};
export type Spot=keyof typeof spots;
export type Activity='rest'|'sleep'|'play'|'jump'|'fall'|'run'|'walk'|'tussle'|'pet';
export const poses=['sit','happy','sleep','loaf','belly','paw','pounce','leap','land',
  'stretch','reach','gather','push','step1','step2','step3','step4'] as const;
type Pose=typeof poses[number];
type Direction=1|-1;
export type Drawing=Point & {pose:Pose;dir:Direction;lift:number;angle:number;activity:Activity;pair?:number};
const range=(min:number,max:number)=>min+Math.random()*(max-min);
export const pick=<T,>(items:T[])=>items[Math.floor(Math.random()*items.length)];
const floor=(x:number)=>({x,y:854});
const direction=(a:Point,b:Point):Direction=>a.x<b.x?1:-1;
const rests:Pose[]=['loaf','sit','sleep'];
const walk:Pose[]=['step1','step2','step3','step4'];
const run:Pose[]=['stretch','reach','gather','push'];

type Clip={end:number;start:number;held:boolean;sample:(progress:number)=>Drawing};
export class Route {
  private clips:Clip[]=[];
  moving=false;
  end=0;
  at:Point;
  dir:Direction=1;
  constructor(start:Spot){this.at=spots[start];}

  private add(ms:number,sample:Clip['sample'],held=false){
    this.clips.push({start:this.end,end:this.end+ms,sample,held});
    this.end+=ms;
  }
  // Static drawings only need a timer for the next pose.
  wait(time:number){
    const clip=this.clips.find(part=>part.end>time);
    return clip?.held ? clip.end-time : 0;
  }
  frame(time:number) {
    const clip=this.clips.find(part=>part.end>time)??this.clips[this.clips.length-1];
    return clip.sample(Math.min(1,Math.max(0,(time-clip.start)/(clip.end-clip.start))));
  }
  hold(pose:Pose,ms:number,activity:Activity='rest',dir=this.dir,lean=0){
    if(ms<=0)return;
    const point=this.at;
    this.add(ms,t=>({...point,pose,dir,activity,lift:0,angle:lean*Math.sin(Math.PI*t)}),lean===0);
  }
  together(pair:number,ms:number,activity:Activity){
    const point=this.at;
    this.add(ms,()=>({...point,pose:'sit',dir:1,activity,lift:0,angle:0,pair}),true);
  }
  stride(to:Point,fast:boolean,ms?:number){
    const from=this.at;
    const dx=to.x-from.x;
    if(Math.abs(dx)<50)return;
    this.moving=true;
    const dir=this.dir=direction(from,to);
    const cycle=fast?run:walk;
    const strides=Math.max(1,Math.round(Math.abs(dx)/(fast?230:148)));
    this.add(ms??strides*(fast?range(285,325):range(570,665)),t=>{
      const phase=t*strides*4;
      const pose=cycle[Math.floor(phase)%4];
      const lift=fast?Math.max(0,Math.cos(phase*Math.PI))*13:2-2*Math.cos(phase*Math.PI);
      return {x:from.x+dx*t,y:from.y,lift,dir,pose,angle:0,activity:fast?'run':'walk'};
    });
    this.at=to;
  }
  jump(to:Point,slip=false){
    this.moving=true;
    const from=this.at;
    const dir=this.dir=direction(from,to);
    const gravity=3350;
    const apex=Math.min(from.y,to.y)-(slip?4:range(55,100));
    const rise=Math.sqrt(2*(from.y-apex)/gravity);
    const duration=rise+Math.sqrt(2*(to.y-apex)/gravity);
    this.hold(slip?'paw':'pounce',range(170,290),'play',dir,slip?dir*9:0);
    this.add(duration*1000,t=>{
      const baseline=from.y+(to.y-from.y)*t;
      const vertical=t*duration-rise;
      const lift=baseline-(apex+.5*gravity*vertical*vertical);
      const pose=vertical<-.07?'leap':vertical<.09?'stretch':t<.8?'gather':'reach';
      return {x:from.x+(to.x-from.x)*t,y:baseline,lift,pose,dir,
        angle:dir*Math.min(39,Math.max(-20,vertical*114))*Math.min(1,5*(1-t)),activity:slip?'fall':'jump'};
    });
    this.at=to;
    this.hold('land',180,slip?'fall':'jump',dir,dir*4);
    if(slip)this.tumble();
  }
  tumble(){
    this.hold('belly',range(680,1140),'fall',this.dir,12*this.dir);
    this.hold('loaf',330);
  }
  down(allowSlip:boolean,sign=this.at.x>900?-1:1){
    if(this.at.y<800)this.jump(floor(Math.min(1420,this.at.x+sign*range(132,202))),allowSlip&&Math.random()<.22);
  }
  travel(dest:Spot){
    const to=spots[dest];
    if((this.at.y<800 && to.y<800 && Math.abs(this.at.x-to.x)<360) ||
      (this.at===spots.left && to===spots.desk) || (this.at===spots.desk && to===spots.left)){
      this.jump(to);
      return;
    }
    this.down(true);
    if(to.y<800){
      const approach=to.x+(this.at.x<to.x?-225:225);
      this.stride(floor(approach),Math.abs(this.at.x-approach)>360 || Math.random()<.35);
      this.jump(to);
    }else this.stride(to,Math.random()<.65);
  }
  settle(){
    this.hold(pick(rests),320);
  }
}

export function outing(from:Spot,to:Spot) {
  const route=new Route(from);
  if(from!==to){
    route.travel(to);
    route.settle();
  }else{
    const canRoll=spots[from].y>700;
    const action=pick(canRoll?['roll','bat','nap','peek']:['bat','nap','peek']);
    if(action==='roll')route.tumble();
    if(action==='bat'){
      route.hold('paw',440,'play',1,-7);
      route.hold('sit',300);
      route.hold('paw',420,'play',1,6);
    }
    if(action==='peek')route.hold('happy',range(690,1200));
    if(action==='nap')route.hold('loaf',520);
    route.hold(action==='nap'?'sleep':pick(rests),360);
  }
  return route;
}

// Keep the two performances on one clock. The first to arrive waits for
// her playmate and the cat who bats first changes from one bout to the next.
export function duet(one:Spot,two:Spot,requested:boolean){
  const a=new Route(one),b=new Route(two);
  const [left,right]=a.at.x<b.at.x?[a,b]:[b,a];
  function meet(dir:Direction){
    const end=Math.max(left.end,right.end);
    left.hold('pounce',end-left.end+240,'play',1);
    right.hold('pounce',end-right.end+240,'play',dir);
  }
  left.down(false,-1);
  if(right.at.y<800)right.hold('sit',range(110,260));
  right.down(false,1);
  meet(1);
  const turn=range(1220,1290);
  right.stride(floor(turn+241),true);
  left.hold('pounce',range(190,320),'play',1);
  left.stride(floor(turn),true);
  meet(-1);
  const chase=range(1160,1370);
  left.stride(spots.left,true,chase);
  right.hold('pounce',140,'play',-1);
  right.stride(spots.right,true,chase);
  meet(-1);
  const game=requested?'wrestle':pick(['chase','cuddle','wrestle','wrestle']);
  if(game==='chase'){
    left.hold('paw',420,'play',1,-6);
    right.hold('paw',420,'play',-1,6);
    left.settle();right.settle();
    return {a,b,swap:left===b};
  }
  // A shared cel keeps their paws in contact, with a separate pet target for each cat.
  function together(frame:number,ms:number,activity:Activity='tussle'){
    left.together(frame,ms,activity);
    right.together(frame,ms,activity);
  }
  together(0,350,'play');
  const bouts=pick([2,3,4]),first=pick([0,1]);
  for(let i=0;i<bouts;i++){
    together(1+(first+i)%2,range(155,265));
    together(0,range(120,240));
  }
  if(game==='wrestle'){
    for(let i=0,bats=pick([1,2,3]);i<bats;i++){
      together(4,range(130,185));
      together(3,range(160,225));
    }
    together(4,150);
    together(5,220,'fall');
    together(6,660,'fall');
  }
  together(7,720,'play');
  together(8,range(2700,5800),'sleep');
  left.hold('sleep',320);right.hold('sleep',320);
  return {a,b,swap:left===b};
}
