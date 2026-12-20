import { useImperativeHandle, useLayoutEffect, useRef, type Ref } from 'react';
import { duet, outing, pick, poses, spots, type Drawing, type Route, type Spot } from './cat-motion';
import s from './cats.module.css';

export type CatControls={find:(index:number)=>void;play:()=>void};
type Options={paused:boolean;busy:boolean;shelfFree:boolean};

function resting(spot:Spot,sleep=false):Drawing {
  return {...spots[spot],lift:0,dir:1,angle:0,pose:sleep?'sleep':'sit',activity:sleep?'sleep':'rest'};
}

class Cat {
  route?:Route;
  started=0;
  next=0;
  affection=0;
  heartUntil=0;
  still:Drawing;
  readyForPet=false;
  constructor(public node:HTMLButtonElement,public spot:Spot,sleep:boolean){
    this.still=resting(spot,sleep);
    this.draw(this.still);
    this.next=performance.now()+2500+Math.random()*4600;
  }
  draw(f:Drawing){
    const button=this.node;
    // Only the two small sprites move. No layout reads or React updates on frames.
    const image=button.firstElementChild as HTMLElement;
    const paired=f.pair!==undefined;
    const flip=paired?button.dataset.cat==='Chippu':f.dir<0 && !['sit','happy','loaf','sleep','belly'].includes(f.pose);
    const activity=f.pose==='sleep'?'sleep':f.activity;
    if(button.dataset.activity!==activity)button.dataset.activity=activity;
    if(f.pair!==undefined){
      if(!button.dataset.pair)button.dataset.pair=this.spot;
      if(button.dataset.pose!==String(f.pair)){
        button.dataset.pose=String(f.pair);
        image.style.backgroundPosition=(f.pair%3*50)+'% '+(Math.floor(f.pair/3)*50)+'%';
      }
    }else if(button.dataset.pose!==f.pose){
      delete button.dataset.pair;
      const index=poses.indexOf(f.pose);
      button.dataset.pose=f.pose;
      image.style.backgroundPosition=(index%5*25)+'% '+(Math.floor(index/5)*100/3)+'%';
    }
    button.style.transform='translate3d('+f.x/16.72+'cqw,'+(f.y-f.lift)/9.41+'cqh,0) translate(-50%,-100%)';
    image.style.transform='rotate('+f.angle+'deg) scaleX('+(flip?-1:1)+')';
    button.style.setProperty('--lift',f.lift/9.41+'cqh');
    button.style.setProperty('--contact',String(Math.max(0,1-f.lift/90)));
  }
  follow(route:Route,destination:Spot,now:number){
    this.route=route;
    this.spot=destination;
    this.started=now;
    this.node.dataset.moving=String(route.moving);
    this.draw(route.frame(0));
  }
  settle(now:number){
    if(!this.route)return;
    this.still=this.route.frame(this.route.end);
    this.route=undefined;
    this.node.dataset.moving='false';
    this.node.dataset.spot=this.spot;
    this.next=now+(this.still.pose==='sleep'?9000:3600)+Math.random()*6500;
    this.draw(this.still);
    if(this.readyForPet)this.pet(now,false);
  }
  pet(now:number,stroke=true){
    if(stroke){
      // Even during a leap, acknowledge the touch without interrupting the landing.
      this.heartUntil=now+1900;
      this.node.dataset.stroked='true';
      const hearts=this.node.lastElementChild!;
      for(const animation of hearts.getAnimations({subtree:true}))animation.currentTime=0;
    }
    if(this.route && this.node.dataset.moving==='true'){
      this.readyForPet=true;
      return;
    }
    this.readyForPet=false;
    this.route=undefined;
    this.node.dataset.moving='false';
    const again=now<this.affection;
    this.affection=now+2100;
    this.next=this.affection+2500+Math.random()*4200;
    this.still={...resting(this.spot),pose:pick(['sit','loaf','belly'] as const)};
    const reaction=again?pick(['happy','belly','paw'] as const):'happy';
    this.draw({...this.still,pose:reaction,activity:'pet'});
  }
  advance(now:number){
    if(this.heartUntil && now>=this.heartUntil){
      this.heartUntil=0;
      delete this.node.dataset.stroked;
    }
    if(this.affection && now>=this.affection){
      this.affection=0;
      this.draw(this.still);
    }
    if(!this.route)return;
    const elapsed=now-this.started;
    if(elapsed>=this.route.end)this.settle(now);
    else this.draw(this.route.frame(elapsed));
  }
}

function bringToLife(nodes:HTMLButtonElement[],initial:Options){
  const cats=[new Cat(nodes[0],'desk',false),new Cat(nodes[1],'seat',true)];
  let options=initial;
  let nextMeet=performance.now()+17000+Math.random()*15000;
  let requested=false;
  let frame=0,timer=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const still=()=>options.paused || reduced.matches;
  const blocked=()=>still() || options.busy || document.hidden;
  const perches=Object.keys(spots) as Spot[];

  function stop(){
    cancelAnimationFrame(frame);
    clearTimeout(timer);
  }
  function schedule(){
    stop();
    const now=performance.now();
    const [a,b]=cats;
    for(const cat of cats)cat.advance(now);
    if(!blocked()){
      const together=cats.every(cat=>!cat.route && !cat.affection);
      if(together && (requested || now>=nextMeet)){
        const game=duet(a.spot,b.spot,requested);
        a.follow(game.a,game.swap?'right':'left',now);
        b.follow(game.b,game.swap?'left':'right',now);
        nextMeet=now+game.a.end+30000+Math.random()*44000;
        requested=false;
      }else if(!requested){
        for(const cat of cats){
          if(cat.route || cat.affection || now<cat.next)continue;
          const other=cat===a?b:a;
          const open=perches.filter(key=>key!==cat.spot && key!==other.spot && (key!=='shelf'||options.shelfFree)
            && !(other.spot==='right' && key==='left' && cat.spot!=='desk')
            && !(other.spot==='right' && cat.spot==='left' && key!=='desk'));
          // Reserve destinations before setting off. Take turns crossing the floor.
          const to=open.length && !other.route && Math.random()<.68?pick(open):cat.spot;
          cat.follow(outing(cat.spot,to),to,now);
        }
      }
    }
    if(document.hidden)return;
    let delay=Infinity;
    for(const cat of cats){
      if(cat.heartUntil)delay=Math.min(delay,cat.heartUntil-now);
      if(cat.route)delay=Math.min(delay,cat.route.wait(now-cat.started));
      else if(cat.affection)delay=Math.min(delay,cat.affection-now);
      else if(!blocked()&&!requested)delay=Math.min(delay,cat.next-now);
    }
    if(delay<16)frame=requestAnimationFrame(schedule);
    else if(Number.isFinite(delay))timer=window.setTimeout(schedule,delay);
  }
  function sync(){
    const now=performance.now();
    for(const cat of cats){
      if(still())cat.settle(now);
      if(!options.shelfFree && cat.spot==='shelf'){
        cat.settle(now);
        cat.spot=cats.some(other=>other.spot==='left')?'right':'left';
        cat.still=resting(cat.spot,true);
        cat.node.dataset.spot=cat.spot;
        cat.draw(cat.still);
      }
    }
    schedule();
  }
  function pet(i:number){
    const now=performance.now();
    if(cats[i].node.dataset.pair){
      for(const cat of cats)cat.settle(now);
    }
    cats[i].pet(now);
    schedule();
  }
  function reveal(cat:Cat){
    const viewport=cat.node.closest<HTMLElement>('[data-panorama]');
    if(!viewport)return;
    viewport.scrollTo({left:spots[cat.spot].x/1672*viewport.scrollWidth-viewport.clientWidth/2,
      behavior:still()?'instant':'smooth'});
  }
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',sync);
  sync();
  return {
    update(next:Options){options=next;sync();},
    pet,
    find(i:number){reveal(cats[i]);pet(i);},
    play(){
      if(still()){
        for(const cat of cats){
          cat.affection=0;
          cat.draw({...resting(cat.spot),pose:pick(['paw','belly','pounce'] as const),activity:'play'});
        }
      }else{
        requested=true;
        for(const cat of cats){
          if(cat.node.dataset.pair)cat.settle(performance.now());
          cat.affection=0;
          cat.readyForPet=false;
        }
      }
      schedule();
    },
    dispose(){
      stop();
      document.removeEventListener('visibilitychange',sync);
      reduced.removeEventListener('change',sync);
    },
  };
}

export function StudyCats({controls,paused,busy,shelfFree}:Options & {controls:Ref<CatControls>}){
  const stage=useRef<HTMLDivElement>(null);
  const life=useRef<ReturnType<typeof bringToLife>|null>(null);
  const stroke=useRef({at:0,x:0,y:0});
  useLayoutEffect(()=>{
    const controller=bringToLife(Array.from(stage.current!.querySelectorAll('button')),{paused:true,busy:true,shelfFree:true});
    life.current=controller;
    return ()=>{controller.dispose();life.current=null;};
  },[]);
  useLayoutEffect(()=>{
    life.current?.update({paused,busy,shelfFree});
  },[paused,busy,shelfFree]);
  useImperativeHandle(controls,()=>({
    find:i=>life.current?.find(i),
    play:()=>life.current?.play(),
  }),[]);
  return <div className={s.cats} ref={stage} role="group" aria-label="Cats in the study">
    {['Kulfu','Chippu'].map((name,i)=>
      <button type="button" className={s.cat} key={name} data-cat={name} data-spot={i?'seat':'desk'}
        aria-label={'Pet '+name} title={'Pet '+name} onClick={()=>life.current?.pet(i)}
        onPointerEnter={e=>{stroke.current={at:performance.now(),x:e.clientX,y:e.clientY};}}
        onPointerMove={e=>{
          const last=stroke.current,now=performance.now();
          if(e.pointerType==='touch' && !e.buttons)return;
          if(now-last.at>330 && Math.hypot(last.x-e.clientX,last.y-e.clientY)>9){
            stroke.current={at:now,x:e.clientX,y:e.clientY};
            life.current?.pet(i);
          }
        }}>
        <span aria-hidden="true" className={s.paint}/>
        <span aria-hidden="true" className={s.hearts}>
          <svg width="24" height="24" viewBox="0 0 24 24">
            <path d="M12 21C8 17 1 13 2 7c.7-5 7-6 10-.6C16 1 22 3 22 8c0 5-6 10-10 13Z" fill="#ae4150" stroke="#fff1cb" strokeWidth="1.6"/>
            <path d="M5.5 8Q6 5.5 8 6" fill="none" stroke="#ffe7cd" strokeLinecap="round" strokeWidth="1.5"/>
          </svg>
        </span>
      </button>)}
  </div>;
}
