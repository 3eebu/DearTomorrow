// The playfield, portraits and contact circles all use the same reference pixels.
export const boardWidth=645, boardHeight=1041, spawnY=72;
export const fruits = [
  {name:'Cherry',r:23.5}, {name:'Strawberry',r:34}, {name:'Grape',r:48.5},
  {name:'Pear',r:53.5}, {name:'Orange',r:68.5}, {name:'Apple',r:82},
  {name:'Lemon',r:82.5}, {name:'Peach',r:115.5}, {name:'Pineapple',r:138},
  {name:'Melon',r:194}, {name:'Watermelon',r:225},
] as const;
export const last = fruits.length-1;
export const left=0, right=boardWidth, floor=1030, brim=160, step=1/120;
// Preserve drop timing as the field gets taller.
const scale=(floor-spawnY)/488;
export const swapGoal=5;
export const bestKey='dear-tomorrow.watermelon.best.v1';
export type Fruit = {
  x:number; y:number; restX:number; restY:number; vx:number; vy:number; angle:number;
  level:number; age:number; landed:boolean;
};
export type Bloom = {x:number;y:number;level:number;points:number;age:number};
export function fruit(level:number,x:number,y:number,landed=true):Fruit {
  return {x,y,restX:x,restY:y,vx:0,vy:0,angle:0,level,age:1,landed};
}

export function orchard(random=Math.random){
  // Start with a clean field and a guaranteed pair.
  return {items:[] as Fruit[],blooms:[] as Bloom[],score:0,merges:0,watermelons:0,current:0,
    next:0,aim:boardWidth/2,cooldown:0,warning:0,over:false,
    drops:0,charge:swapGoal,quiet:1,sleep:true,random};
}
export type Orchard=ReturnType<typeof orchard>;

export function aimAt(s:Orchard,x:number){
  const radius=fruits[s.current].r;
  s.aim=Math.max(left+radius,Math.min(right-radius,x));
}
export function swap(s:Orchard){
  if(s.over||s.cooldown>0||s.charge<swapGoal||s.current===s.next)return false;
  [s.current,s.next]=[s.next,s.current];
  s.charge=0;
  aimAt(s,s.aim);
  return true;
}
export function drop(s:Orchard){
  if(s.over||s.cooldown>0)return false;
  const item=fruit(s.current,s.aim,spawnY,false);
  item.vy=45*scale;
  item.age=0;
  s.items.push(item);
  s.current=s.next;
  s.next=s.drops===0?1+Math.floor(s.random()*4):Math.floor(s.random()*5);
  aimAt(s,s.aim);
  s.cooldown=.42;
  s.drops++;
  s.sleep=false;
  s.quiet=0;
  return true;
}

function confine(f:Fruit){
  const r=fruits[f.level].r;
  if(f.x<left+r||f.x>right-r){
    f.x=Math.max(left+r,Math.min(right-r,f.x));
    if((f.x===left+r&&f.vx<0)||(f.x===right-r&&f.vx>0))f.vx*=-.26;
  }
  if(f.y>=floor-r){
    f.y=floor-r;
    if(f.vy>0)f.vy=f.vy>95*scale?-.21*f.vy:0;
    f.vx*=.965;
    f.landed=true;
  }
}

function combine(s:Orchard,i:number,j:number){
  const a=s.items[i],b=s.items[j];
  const x=(a.x+b.x)/2,y=(a.y+b.y)/2,level=a.level+1;
  const points=level>last?1000:5*level*(level+1)/2;
  s.score+=points;
  s.merges++;
  s.charge=Math.min(swapGoal,s.charge+1);
  s.blooms.push({x,y,points,level:a.level,age:0});
  s.items.splice(j,1);
  if(level>last){
    s.items.splice(i,1);
    return;
  }
  if(level===last)s.watermelons++;
  const bigger=fruit(level,x,y);
  bigger.vx=(a.vx+b.vx)*.35;
  bigger.vy=-78*scale;
  bigger.age=0;
  confine(bigger);
  s.items[i]=bigger;
}

function contacts(s:Orchard){
  const items=s.items;
  // Weight by inverse mass (area) so a tiny berry can roll off a heavy melon.
  for(let i=0;i<items.length;i++){
    const a=items[i],ra=fruits[a.level].r;
    for(let j=i+1;j<items.length;j++){
      const b=items[j],rb=fruits[b.level].r;
      const dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy;
      if(d2>(ra+rb)**2)continue;
      if(a.level===b.level){
        combine(s,i,j);
        // New radii and indices must be read again before resolving chains.
        return;
      }
      a.landed=b.landed=true;
      const dist=Math.sqrt(d2),nx=dist?dx/dist:1,ny=dist?dy/dist:0;
      const share=rb*rb/(ra*ra+rb*rb),depth=ra+rb-dist;
      a.x-=nx*depth*share;a.y-=ny*depth*share;
      b.x+=nx*depth*(1-share);b.y+=ny*depth*(1-share);
      const vn=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
      if(vn>=0)continue;
      const push=-(vn<-100*scale?1.18:1)*vn;
      const slide=((b.vx-a.vx)*ny-(b.vy-a.vy)*nx)*.045;
      const ix=push*nx-slide*ny,iy=push*ny+slide*nx;
      a.vx-=ix*share;a.vy-=iy*share;
      b.vx+=ix*(1-share);b.vy+=iy*(1-share);
    }
  }
}

export function advance(s:Orchard){
  if(s.over)return;
  s.cooldown=Math.max(0,s.cooldown-step);
  if(s.blooms.length)s.blooms=s.blooms.filter(b=>(b.age+=step)<.65);
  if(!s.sleep){
    for(const f of s.items){
      f.age+=step;
      if(!s.quiet){
        f.restX=f.x;
        f.restY=f.y;
      }
      f.vy+=1480*scale*step;
      f.vx*=.998;
      f.x+=f.vx*step;f.y+=f.vy*step;
      confine(f);
    }
    for(let pass=0;pass<7;pass++){
      contacts(s);
      for(const f of s.items)confine(f);
    }
    // Gravity and contact impulses can leave nonzero velocity in a stationary
    // stack. Only the movement after constraint resolution is visible.
    let settled=true;
    for(const f of s.items){
      const dx=f.x-f.restX,dy=f.y-f.restY;
      if(!f.landed||dx*dx+dy*dy>.4**2)settled=false;
    }
    if(!settled)for(const f of s.items)f.angle+=(f.x-f.restX)/fruits[f.level].r;
    s.quiet=settled?s.quiet+step:0;
    if(s.quiet>.35){
      s.sleep=true;
      for(const f of s.items)f.vx=f.vy=0;
    }
  }
  // A newly falling piece must touch the pile before it can cause overflow.
  const full=s.items.some(f=>f.landed&&f.y-fruits[f.level].r<brim);
  s.warning=full?s.warning+step:0;
  if(s.warning>=2)s.over=true;
}
