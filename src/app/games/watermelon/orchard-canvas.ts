import {advance, aimAt, bestKey, boardHeight, boardWidth, brim, drop, floor, fruits, orchard, spawnY, step, swap, type Orchard} from '@/lib/watermelon';
import {portraits} from './fruit-art';

type Panel = 'playing' | 'paused' | 'over';
function snapshot(s:Orchard,best:number,panel:Panel){
  return {panel,best,score:s.score,charge:s.charge,drops:s.drops,current:s.current,next:s.next,
    warning:s.warning>0,merges:s.merges,watermelons:s.watermelons,ready:!s.cooldown};
}
export type Status = ReturnType<typeof snapshot>;
export const initialStatus=snapshot(orchard(()=>0),0,'playing');

function draw(ctx:CanvasRenderingContext2D,images:HTMLCanvasElement[],s:Orchard,reduced:boolean,aiming:boolean){
  ctx.clearRect(0,0,boardWidth,boardHeight);
  function sprite(level:number,x:number,y:number,angle=0,scale=1){
    const img=images[level];
    if(!img.width)return;
    const r=fruits[level].r*scale;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.drawImage(img,-r,-r,2*r,2*r);
    ctx.restore();
  }
  if(aiming&&!s.cooldown&&!s.over){
    // The dotted line stops at the first surface in the drop path.
    const r=fruits[s.current].r;
    let end=floor-r;
    for(const f of s.items){
      const gap=(r+fruits[f.level].r)**2-(s.aim-f.x)**2;
      if(gap>0)end=Math.min(end,f.y-Math.sqrt(gap));
    }
    ctx.fillStyle='#52652977';
    for(let y=spawnY+12+r;y<end+4;y+=16){
      ctx.beginPath();
      ctx.arc(s.aim,y,2.5,0,Math.PI*2);
      ctx.fill();
    }
  }
  if(!s.cooldown&&!s.over)sprite(s.current,s.aim,spawnY);
  for(const f of s.items){
    const pop=reduced||!f.landed||f.age>=.22?1:1+Math.sin(f.age/.22*Math.PI)*.055;
    sprite(f.level,f.x,f.y,reduced?0:f.angle,pop);
  }
  if(s.warning||s.items.some(f=>f.landed&&f.y-fruits[f.level].r<brim+85)){
    ctx.fillStyle='#7a944e88';
    ctx.fillRect(0,brim-3,boardWidth,7);
    ctx.fillStyle='#e63552';
    ctx.fillRect(0,brim-3,boardWidth*(s.warning/2),7);
  }
  if(reduced)return;
  for(const b of s.blooms){
    const t=b.age/.65;
    ctx.save();
    ctx.globalAlpha=Math.min(1,3*(1-t));
    ctx.translate(b.x,b.y);
    ctx.fillStyle='#ffb326';
    for(let k=0;k<8;k++){
      ctx.rotate(Math.PI/4);
      const r=fruits[b.level].r*1.2+38*Math.sqrt(t);
      ctx.beginPath();
      ctx.ellipse(r,0,6*(1-t),3*(1-t),0,0,Math.PI*2);
      ctx.fill();
    }
    ctx.textAlign='center';
    ctx.font='bold 32px "DM Sans", sans-serif';
    ctx.strokeStyle='#fffbd0';
    ctx.fillStyle='#42416f';
    ctx.lineWidth=7;
    const y=-fruits[b.level].r-12-t*65;
    ctx.strokeText('+'+b.points,0,y);
    ctx.fillText('+'+b.points,0,y);
    ctx.restore();
  }
}

export function createGame(canvas:HTMLCanvasElement,onChange:(status:Status)=>void){
  const ctx=canvas.getContext('2d')!;
  const board=canvas.parentElement!;
  ctx.setTransform(canvas.width/boardWidth,0,0,canvas.height/boardHeight,0,0);
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  let state=orchard(),best=0,panel:Panel='playing',previous=initialStatus;
  try {
    const saved=Number(localStorage.getItem(bestKey));
    if(Number.isSafeInteger(saved)&&saved>0)best=saved;
  } catch { /* Private browsing can disable storage. */ }
  let frame=0,lastTime=0,elapsed=0;
  let aiming=false;
  // Rasterise at twice the collision diameter once, instead of re-drawing the
  // vector paths for every spinning fruit on every frame.
  const sprites=fruits.map(()=>{
    const sprite=document.createElement('canvas');
    sprite.width=0;
    return sprite;
  });
  const images=portraits.map((src,i)=>{
    const img=new Image();
    img.onload=()=>{
      const sprite=sprites[i];
      sprite.width=sprite.height=fruits[i].r*4;
      sprite.getContext('2d')!.drawImage(img,0,0,sprite.width,sprite.height);
      schedule();
    };
    img.src=src;
    return img;
  });

  function schedule(){
    if(!frame)frame=requestAnimationFrame(tick);
  }
  function tick(now:number){
    frame=0;
    if(panel==='playing'){
      if(lastTime)elapsed+=Math.min((now-lastTime)/1000,.06);
      while(elapsed>=step){
        advance(state);
        elapsed-=step;
      }
      if(state.over)panel='over';
      if(state.score>best){
        best=state.score;
        try {
          if(!(Number(localStorage.getItem(bestKey))>=best))localStorage.setItem(bestKey,String(best));
        } catch { /* Keep the current session playable. */ }
      }
    }
    // Keep the HUD clear of the fruit even while aiming against the left wall.
    const fruitLeft=state.aim-fruits[state.current].r;
    const scoreEdge=45+Math.min(200,String(state.score).length*48);
    const onRight=fruitLeft<Math.max(115,scoreEdge);
    if(board.hasAttribute('data-hud-right')!==onRight){
      board.toggleAttribute('data-hud-right',onRight);
    }
    draw(ctx,sprites,state,reduced.matches,aiming);
    if(previous.drops!==state.drops||previous.score!==state.score||previous.panel!==panel||
      previous.current!==state.current||previous.next!==state.next||previous.best!==best||
      previous.warning!==(state.warning>0)||previous.ready!==!state.cooldown||previous.charge!==state.charge){
      previous=snapshot(state,best,panel);
      onChange(previous);
    }
    const active=panel==='playing'&&(!state.sleep||state.cooldown||state.warning||state.blooms.length);
    lastTime=active?now:0;
    if(active)schedule();
  }
  function pause(){
    if(panel!=='playing')return;
    panel='paused';
    lastTime=0;
    schedule();
  }
  function resume(){
    if(panel!=='paused')return;
    panel='playing';
    schedule();
  }
  function visibility(){
    if(document.hidden&&state.drops)pause();
  }
  function play(){
    if(panel==='playing'&&drop(state))schedule();
  }
  function aim(clientX:number){
    const rect=canvas.getBoundingClientRect();
    aimAt(state,(clientX-rect.left)*boardWidth/rect.width);
    schedule();
  }
  let pointer:number|null=null;
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||panel!=='playing')return;
    canvas.dataset.pointer='';
    canvas.focus({preventScroll:true});
    pointer=e.pointerId;
    aiming=true;
    canvas.setPointerCapture(pointer);
    aim(e.clientX);
  };
  canvas.onpointermove=e=>{
    if(panel==='playing'&&(pointer===e.pointerId||e.pointerType==='mouse'))aim(e.clientX);
  };
  canvas.onlostpointercapture=()=>{pointer=null;aiming=false;schedule();};
  canvas.onpointerup=e=>{
    if(pointer!==e.pointerId)return;
    pointer=null;
    aiming=false;
    if(panel!=='playing')return;
    const bounds=canvas.getBoundingClientRect();
    if(e.clientY<bounds.top||e.clientY>bounds.bottom)return;
    aim(e.clientX);
    play();
    aimAt(state,boardWidth/2);
  };
  // Assistive software can activate the canvas without a pointer sequence.
  canvas.onclick=e=>{if(e.detail===0)play();};
  canvas.onblur=()=>{delete canvas.dataset.pointer;aiming=false;schedule();};
  canvas.onkeydown=e=>{
    delete canvas.dataset.pointer;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      aiming=true;
      aimAt(state,state.aim+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?4:16));
      schedule();
    }else if(e.key===' '||e.key==='Enter'){
      if(!e.repeat)play();
    }else return;
    e.preventDefault();
  };
  function escape(e:KeyboardEvent){
    if(e.key==='Escape'&&!e.defaultPrevented&&canvas.closest('main')?.contains(document.activeElement)){
      if(panel==='paused')resume();
      else pause();
    }
  }
  document.addEventListener('keydown',escape);
  document.addEventListener('visibilitychange',visibility);
  schedule();
  return {
    pause,resume,
    swap(){if(panel==='playing'&&swap(state))schedule();},
    restart(){
      state=orchard();
      aiming=false;
      elapsed=lastTime=0;
      panel='playing';
      schedule();
    },
    destroy(){
      cancelAnimationFrame(frame);
      images.forEach(img=>{img.onload=null;});
      canvas.onpointerdown=canvas.onpointerup=canvas.onpointermove=canvas.onlostpointercapture=null;
      canvas.onclick=canvas.onkeydown=canvas.onblur=null;
      document.removeEventListener('keydown',escape);
      document.removeEventListener('visibilitychange',visibility);
    },
  };
}
