// Preserve the actual bound volume until its front board is edge-on.
// All measurements are read once. Only transforms and opacity move during the turn.
export type ClosedBook = { node:HTMLElement; box:DOMRect; angle:number };

export function liftBook(node:HTMLElement|null|undefined,paused:boolean,open:(book?:ClosedBook)=>void) {
  if(!node||paused || matchMedia('(prefers-reduced-motion: reduce)').matches){open();return;}
  if(node.dataset.lifting)return;
  const box=node.getBoundingClientRect();
  if(!box.width||!box.height||box.bottom<=0||box.top>=innerHeight){open();return;}
  const transform=getComputedStyle(node).transform;
  const matrix=transform==='none'?new DOMMatrixReadOnly():new DOMMatrixReadOnly(transform);
  const book={node,box,angle:Math.atan2(matrix.b,matrix.a)};
  // Start a compositor-only lift before React lays out the spread. The new
  // layout can take several frames with a large photograph or cold fonts.
  node.dataset.lifting='true';
  node.animate([{translate:'0 0'},{translate:'0 -9px',offset:.43},{translate:'0 0'}],
    {duration:250,easing:'ease-in-out'});
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    // Guard just the handoff. A quick close and reopen can happen before
    // the decorative lift finishes, and must accept the next click.
    delete node.dataset.lifting;
    if(node.isConnected)open(book);
  }));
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
  const align=250, half=230;
  const left=spread.querySelector<HTMLElement>('[data-inside-board]');
  const finishTransform=left?getComputedStyle(left).transform:'none';
  const animations:Animation[]=[];
  function animate(el:HTMLElement,frames:Keyframe[],duration:number,delay=0) {
    const a=el.animate(frames,{duration,delay,fill:'both'});
    animations.push(a);
    return a;
  }
  const origin={transformOrigin:'left center',visibility:'visible'};
  // Keep the binding and page block flat on the table. Only the board lifts.
  const rest=move+' rotate(0rad) '+fit;
  animate(node,[
    {...origin,transform:'translate('+startX+'px,'+startY+'px) rotate('+angle+'rad) scale('+scale+','+scale+')',easing:'cubic-bezier(.22,.62,.26,1)'},
    {...origin,transform:rest,offset:.999},
    {...origin,transform:rest,visibility:'hidden'}
  ],align);
  const cover=animate(board,[
    {...origin,transform:'perspective(3800px) rotateY(0deg)',easing:'cubic-bezier(.44,0,.75,.55)'},
    {...origin,transform:'perspective(3800px) rotateY(-90deg)'}
  ],half,align);
  // The angle of the foil changes with the board. Fade a pre-painted reflection
  // rather than repainting gradients and masks for each frame of the turn.
  for(const glint of board.querySelectorAll<HTMLElement>('[data-foil-light]')){
    animate(glint,[{opacity:0},{opacity:1,offset:.53},{opacity:0}],half,align);
  }
  // Reveal the right sheet underneath the cover, then roll the inside face
  // down from the same vertical spine at the instant the board is edge-on.
  const endTurn=animate(spread,[
    {opacity:0},{opacity:0,offset:(align-42)/(align+2*half)},
    {opacity:1,offset:align/(align+2*half)},{opacity:1}
  ],align+2*half);
  if(!single&&left) {
    animate(left,[
      {transformOrigin:'right center',transform:'perspective(3800px) rotateY(90deg)',easing:'cubic-bezier(.25,.45,.48,1)'},
      {transformOrigin:'right center',transform:finishTransform==='none'?'perspective(3800px) rotateY(0deg)':finishTransform}
    ],half,align+half);
  }
  for(const el of spread.querySelectorAll<HTMLElement>('[data-binding-detail]')){
    animate(el,[{opacity:0},{opacity:1}],105,align+2*half-105);
  }
  function cancel(){
    endTurn.onfinish=null;
    for(const animation of animations)animation.cancel();
    window.removeEventListener('resize',finish);
    motion.removeEventListener('change',finish);
  }
  function finish(){cancel();done();}
  cover.onfinish=()=>cover.cancel();
  endTurn.onfinish=finish;
  window.addEventListener('resize',finish,{once:true});
  motion.addEventListener('change',finish,{once:true});
  return cancel;
}
