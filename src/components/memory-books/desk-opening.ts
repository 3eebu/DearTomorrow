// Preserve the actual bound volume until its front board is edge-on.
// All measurements are read once. Only transforms and opacity move during the turn.
export type ClosedBook = { node:HTMLElement; box:DOMRect; angle:number };

export function liftBook(node:HTMLElement|null|undefined,paused:boolean,open:(book?:ClosedBook)=>void) {
  if(!node||paused || matchMedia('(prefers-reduced-motion: reduce)').matches){open();return;}
  const box=node.getBoundingClientRect();
  if(!box.width||!box.height||box.bottom<=0||box.top>=innerHeight){open();return;}
  const transform=getComputedStyle(node).transform;
  const matrix=transform==='none'?new DOMMatrixReadOnly():new DOMMatrixReadOnly(transform);
  // The spread is already prepared behind the closed book. Hand it over in
  // this click so the first frame moves directly towards the resting spine.
  open({node,box,angle:Math.atan2(matrix.b,matrix.a)});
}

export function openAtSpine(source:ClosedBook,spread:HTMLElement,single:boolean,done:()=>void) {
  const {node,box,angle}=source;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  if(!node.isConnected||motion.matches){done();return;}
  const end=spread.getBoundingClientRect();
  const pageWidth=end.width/(single?1:2);
  const spine=end.right-pageWidth;
  const board=node.querySelector<HTMLElement>('[data-board]')!;
  const width=board.offsetWidth,height=board.offsetHeight;
  // The source is still in its layout slot, but the toolbar or scroll offset
  // may have changed. Pin the origin to the midpoint of its left edge.
  const slot=node.getBoundingClientRect();
  const style=getComputedStyle(node);
  const current=style.transform==='none'?new DOMMatrixReadOnly():new DOMMatrixReadOnly(style.transform);
  const x=slot.left+slot.width/2-current.e-node.offsetWidth/2;
  const y=slot.top+slot.height/2-current.f-(parseFloat(style.translate.split(' ')[1])||0);
  const cos=Math.abs(Math.cos(angle)),sin=Math.abs(Math.sin(angle));
  const scale=box.width/(cos*node.offsetWidth+sin*node.offsetHeight);
  const startX=box.left+box.width/2-x-Math.cos(angle)*node.offsetWidth*scale/2;
  const startY=box.top+box.height/2-y-Math.sin(angle)*node.offsetWidth*scale/2;
  const move='translate('+ (spine-x)+'px,'+(end.top+end.height/2-y+(node.offsetHeight-height)*end.height/height/2)+'px)';
  const fit='scale('+pageWidth/width+','+end.height/height+')';
  const align=215, half=260;
  const duration=align+half+(single?70:half);
  const left=single?null:spread.querySelector<HTMLElement>('[data-inside-board]');
  const finishTransform=left?getComputedStyle(left).transform:'none';
  const animations:Animation[]=[];
  function animate(el:HTMLElement,frames:Keyframe[],duration:number,delay=0) {
    const a=el.animate(frames,{duration,delay,fill:'both'});
    animations.push(a);
    return a;
  }
  // Keep visibility separate from transform so the cover can ride the
  // compositor even when the closed page block hands over to the real pages.
  const rest=move+' rotate(0rad) '+fit;
  const start='translate('+startX+'px,'+startY+'px) rotate('+angle+'rad) scale('+scale+','+scale+')';
  const pin={transformOrigin:'left center'};
  animate(node,[
    {...pin,transform:start,easing:'cubic-bezier(.24,.53,.32,1)'},
    {...pin,transform:rest}
  ],align);
  animate(node,[{visibility:'visible'},{visibility:'hidden'}],align);
  animate(board,[{visibility:'visible'},{visibility:'hidden'}],align+half);
  animate(board,[
    {...pin,transform:'perspective(3800px) rotateY(0deg)',easing:'cubic-bezier(.39,.015,.7,.54)'},
    {...pin,transform:'perspective(3800px) rotateY(-90deg)'}
  ],half,align);
  // The angle of the foil changes with the board. Fade a pre-painted reflection
  // rather than repainting gradients and masks for each frame of the turn.
  for(const glint of board.querySelectorAll<HTMLElement>('[data-foil-light]')){
    animate(glint,[{opacity:0},{opacity:1,offset:.53},{opacity:0}],half,align);
  }
  // Reveal the right sheet underneath the cover, then roll the inside face
  // down from the same vertical spine at the instant the board is edge-on.
  const endTurn=animate(spread,[
    {opacity:0},{opacity:0,offset:(align-40)/duration},
    {opacity:1,offset:align/duration},{opacity:1}
  ],duration);
  const shadow=spread.querySelector<HTMLElement>('[data-cover-shadow]');
  if(shadow){
    animate(shadow,[
      {transform:'scaleX(1.15)',opacity:.58},
      {transform:'scaleX(1.12)',opacity:.5,offset:.46},
      {transform:'scaleX(.89)',opacity:.39,offset:.65},
      {transform:'scaleX(.32)',opacity:.22,offset:.84},
      {transform:'scaleX(.04)',opacity:0}
    ],half+60,align);
  }
  if(left) {
    const flat=finishTransform==='none'?'':' '+finishTransform;
    animate(left,[
      {transformOrigin:'right center',transform:'perspective(3800px) rotateY(90deg)'+flat,easing:'cubic-bezier(.3,.46,.61,.985)'},
      {transformOrigin:'right center',transform:'perspective(3800px) rotateY(0deg)'+flat}
    ],half,align+half);
  }
  for(const el of spread.querySelectorAll<HTMLElement>('[data-binding-detail]')){
    animate(el,[{opacity:0},{opacity:1}],120,duration-120);
  }
  for(const el of spread.closest('[data-book-desk]')?.querySelectorAll<HTMLElement>('[data-book-tools]')??[]){
    animate(el,[{opacity:0},{opacity:1}],200,align);
  }
  function cancel(){
    endTurn.onfinish=null;
    for(const animation of animations)animation.cancel();
    window.removeEventListener('resize',finish);
    motion.removeEventListener('change',finish);
  }
  function finish(){cancel();done();}
  endTurn.onfinish=finish;
  window.addEventListener('resize',finish,{once:true});
  motion.addEventListener('change',finish,{once:true});
  return cancel;
}
