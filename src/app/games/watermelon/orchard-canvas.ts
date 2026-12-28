import {advance, aimAt, bestKey, brim, drop, floor, fruits, orchard, step, swap, type Orchard} from '@/lib/watermelon';
import {portraits} from './fruit-art';

type Panel = 'playing' | 'paused' | 'over';
function snapshot(s:Orchard,best:number,panel:Panel){
  return {panel,best,score:s.score,charge:s.charge,drops:s.drops,current:s.current,next:s.next,
    warning:s.warning>0,merges:s.merges,watermelons:s.watermelons,ready:!s.cooldown};
}
export type Status = ReturnType<typeof snapshot>;
export const initialStatus=snapshot(orchard(()=>0),0,'playing');

function draw(ctx:CanvasRenderingContext2D,images:HTMLImageElement[],s:Orchard,reduced:boolean){
  ctx.clearRect(0,0,432,560);
  function sprite(level:number,x:number,y:number,angle=0,scale=1){
    const img=images[level];
    if(!img.naturalWidth)return;
    const r=fruits[level].r*scale;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.fillStyle='rgba(102,54,29,.12)';
    ctx.beginPath();
    ctx.arc(0,2,r,0,Math.PI*2);
    ctx.fill();
    ctx.drawImage(img,-1.25*r,-1.25*r,2.5*r,2.5*r);
    ctx.restore();
  }
  ctx.lineCap='round';
  ctx.setLineDash([6,7]);
  ctx.strokeStyle=s.warning?'#b62734':'#c87f57';
  ctx.lineWidth=s.warning?3:1.8;
  ctx.beginPath();
  ctx.moveTo(17,brim);
  ctx.lineTo(415,brim);
  ctx.stroke();
  ctx.setLineDash([]);
  if(s.warning){
    ctx.fillStyle='#b62734';
    ctx.fillRect(16,brim-5,400*(s.warning/2),4);
  }
  if(!s.cooldown&&!s.over){
    // The dotted line stops at the first surface in the drop path.
    const r=fruits[s.current].r;
    let end=floor-r;
    for(const f of s.items){
      const gap=(r+fruits[f.level].r)**2-(s.aim-f.x)**2;
      if(gap>0)end=Math.min(end,f.y-Math.sqrt(gap));
    }
    ctx.fillStyle='#72503578';
    for(let y=61+r;y<end+4;y+=11){
      ctx.beginPath();
      ctx.arc(s.aim,y,1.8,0,Math.PI*2);
      ctx.fill();
    }
    sprite(s.current,s.aim,50);
  }
  for(const f of s.items){
    const pop=reduced||f.age>=.22?1:1+Math.sin(f.age/.22*Math.PI)*.07;
    sprite(f.level,f.x,f.y,.65*Math.sin(f.angle),pop);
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
    ctx.font='bold 21px "DM Sans", sans-serif';
    ctx.strokeStyle='#fff9d6';
    ctx.fillStyle='#8c392c';
    ctx.lineWidth=5;
    const y=-fruits[b.level].r-6-t*45;
    ctx.strokeText('+'+b.points,0,y);
    ctx.fillText('+'+b.points,0,y);
    ctx.restore();
  }
}

export function createGame(canvas:HTMLCanvasElement,onChange:(status:Status)=>void){
  const ctx=canvas.getContext('2d')!;
  ctx.setTransform(canvas.width/432,0,0,canvas.height/560,0,0);
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  let state=orchard(),best=0,panel:Panel='playing',previous=initialStatus;
  try {
    const saved=Number(localStorage.getItem(bestKey));
    if(Number.isSafeInteger(saved)&&saved>0)best=saved;
  } catch { /* Private browsing can disable storage. */ }
  let frame=0,lastTime=0,elapsed=0;
  const images=portraits.map(src=>{
    const img=new Image();
    img.onload=schedule;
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
    draw(ctx,images,state,reduced.matches);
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
    aimAt(state,(clientX-rect.left)*432/rect.width);
    schedule();
  }
  let pointer:number|null=null;
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||panel!=='playing')return;
    canvas.dataset.pointer='';
    canvas.focus({preventScroll:true});
    pointer=e.pointerId;
    canvas.setPointerCapture(pointer);
    aim(e.clientX);
  };
  canvas.onpointermove=e=>{
    if(panel==='playing'&&(pointer===e.pointerId||e.pointerType==='mouse'))aim(e.clientX);
  };
  canvas.onlostpointercapture=()=>{pointer=null;};
  canvas.onpointerup=e=>{
    if(pointer!==e.pointerId)return;
    pointer=null;
    if(panel!=='playing')return;
    const bounds=canvas.getBoundingClientRect();
    if(e.clientY<bounds.top||e.clientY>bounds.bottom)return;
    aim(e.clientX);
    play();
  };
  // Assistive software can activate the canvas without a pointer sequence.
  canvas.onclick=e=>{if(e.detail===0)play();};
  canvas.onblur=()=>{delete canvas.dataset.pointer;};
  canvas.onkeydown=e=>{
    delete canvas.dataset.pointer;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      aimAt(state,state.aim+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?3:12));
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
