import { memo, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { displayDay, type Memory } from '@/lib/memory-tree';
import type { cherryModel } from './cherry';

type Props = {
  model:ReturnType<typeof cherryModel>;
  id:string;
  preview:boolean;
  autumn:boolean;
};

type Bough = Props['model']['branches'][number];
const bladeBounds = {x:0,y:-18.87,width:48,height:32.93,preserveAspectRatio:'none'} as const;

type Leaves=Props['model']['leaves'];
function shadowPose({x,y,angle,size,wash,palette}:Leaves[number],i:number,count:number){
  const offset=count>120 ? size*15 : 0;
  return {
    x:x+offset*Math.cos(angle*Math.PI/180),y:y+offset*Math.sin(angle*Math.PI/180),
    turn:angle+35+wash*93,scale:size*(.96+wash*.33),index:palette<4 ? 4+i%4 : 8+i%2,
  };
}

// Only the decorative backs of the leaves are static. Bake them into one
// transparent layer so panning never has to recompose thousands of filters.
// The painted front, individual hit paths, focus and growth stay in the SVG.
async function paintShade(leaves:Leaves,filter:string,signal:AbortSignal){
  const blades=await Promise.all([4,5,6,7,8,9].map(async index=>{
    const image=new Image();
    image.src='/memory-tree/blade-'+index+'.webp';
    await image.decode();
    signal.throwIfAborted();
    const surface=document.createElement('canvas');
    surface.width=image.naturalWidth;
    surface.height=image.naturalHeight;
    const ctx=surface.getContext('2d')!;
    ctx.filter=filter;
    ctx.drawImage(image,0,0);
    return surface;
  }));
  signal.throwIfAborted();
  const canvas=document.createElement('canvas');
  const resolution=window.innerWidth<=760?2:4;
  canvas.width=840*resolution;
  canvas.height=560*resolution;
  const ctx=canvas.getContext('2d')!;
  ctx.scale(resolution,resolution);
  leaves.forEach((leaf,i)=>{
    const {x,y,turn,scale,index}=shadowPose(leaf,i,leaves.length);
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(turn*Math.PI/180);
    ctx.scale(scale,scale);
    ctx.drawImage(blades[index-4],0,-18.87,48,32.93);
    ctx.restore();
  });
  return new Promise<Blob|null>(resolve=>canvas.toBlob(resolve));
}

function CanopyShade({leaves,id}:{leaves:Leaves;id:string}){
  const group=useRef<SVGGElement>(null);
  const [cache,setCache]=useState<string>();
  const [failed,setFailed]=useState(false);
  const bake=leaves.length>=500 && !failed && typeof CanvasRenderingContext2D!=='undefined'
    && 'filter' in CanvasRenderingContext2D.prototype;
  // Keep the existing shade visible while another leaf grows.
  useEffect(()=>()=>{if(cache)URL.revokeObjectURL(cache);},[cache]);
  useEffect(()=>{
    if(!bake)return;
    const controller=new AbortController();
    const filter=getComputedStyle(group.current!).getPropertyValue('--mt-shade');
    paintShade(leaves,filter,controller.signal).then(async blob=>{
      if(controller.signal.aborted)return;
      if(!blob){setFailed(true);return;}
      const url=URL.createObjectURL(blob);
      const image=new Image();
      image.src=url;
      try{await image.decode();}
      catch(error){URL.revokeObjectURL(url);throw error;}
      if(controller.signal.aborted)URL.revokeObjectURL(url);
      else setCache(url);
    }).catch(()=>{if(!controller.signal.aborted)setFailed(true);});
    return ()=>controller.abort();
  },[leaves,bake]);
  // Avoid creating and then tearing down thousands of temporary SVG copies
  // while the static back layer loads. Keep the SVG fallback for failed loads.
  return <g ref={group} className="mt-canopy-shadow">
    {bake ? cache && <image href={cache} width="840" height="560"/> : leaves.map((leaf,i)=>{
      const {x,y,turn,scale,index}=shadowPose(leaf,i,leaves.length);
      return <use key={i} href={'#'+id+'shade'+index}
        transform={'translate('+x+' '+y+') rotate('+turn+') scale('+scale+')'}/>;
    })}
  </g>;
}

// Project each spray onto the grass, away from the upper-left light.
// Keep the small contact shadow under the roots even in tree-only mode.
function GroundShade({model,id}:Pick<Props,'model'|'id'>){
  const {art,branches}=model;
  return <g className="mt-ground-shade" fill={'url(#'+id+'soil)'}>
    <ellipse cx={420+art.width*.14} cy="520" rx={art.width*.56} ry="29" opacity=".42"/>
    {branches.map((_,i)=>{
      const [,,x,y,w,h]=art.limbs[i];
      const height=512-art.y-y*art.scale;
      return <ellipse key={i} cx={art.x+x*art.scale+height*.31} cy={514+height*.045}
        rx={w*art.scale*1.32} ry={7+h*art.scale*.26} opacity=".32"/>;
    })}
  </g>;
}

// A decorative blade drifts from a low fork. No memory is detached or moved.
function DriftingLeaf({model,right}:{model:Props['model'];right:boolean}){
  const score=(leaf:Props['model']['leaves'][number])=>leaf.y+(right?leaf.x:-leaf.x)*.58;
  const tip=model.leaves.reduce((best,leaf)=>score(leaf)>score(best)?leaf:best);
  const size=Math.min(.37,tip.size*.8);
  return <span className="mt-drift" style={{
    left:(tip.x-24*size)+'em',top:(tip.y-18.87*size)+'em',width:48*size+'em',height:32.93*size+'em',
    '--mt-fall':(519-tip.y)+'em',animationDelay:right?'-24s':'-7s',
    backgroundImage:'url(/memory-tree/blade-'+(right?4:1)+'.webp)',
  } as CSSProperties}/>;
}

// Independent sprites avoid invalidating the canopy during a fall.
// One em matches a viewBox unit, including the letterboxing on phones.
export const FallingLeaves=memo(function FallingLeaves({model}:Pick<Props,'model'>){
  return <div className="mt-air" aria-hidden="true"><div>
    <DriftingLeaf model={model} right={false}/>
    <DriftingLeaf model={model} right/>
  </div></div>;
});

// Only a real pointer movement should lift a leaf. Scrolling the painting
// under a stationary cursor must not animate every leaf that passes it.
export function LeafLift(){
  const lift=useRef<SVGSVGElement>(null);
  useEffect(()=>{
    const overlay=lift.current;
    const scene=overlay?.parentElement;
    if(!overlay||!scene)return;
    const copy=overlay.querySelector('image')!;
    let current:Element|null=null;
    const clear=()=>{
      if(!current)return;
      current=null;
      overlay.style.visibility='hidden';
    };
    const move=(event:PointerEvent)=>{
      if(event.pointerType==='touch'||event.buttons||!(event.target instanceof Element))return;
      const leaf=event.target.closest('.mt-ink-leaf');
      if(leaf===current)return;
      clear();
      const blade=leaf?.querySelector<SVGImageElement>('.mt-botanical');
      const matrix=blade?.getScreenCTM();
      if(!matrix||!blade)return;
      const bounds=scene.getBoundingClientRect();
      matrix.e-=bounds.left;
      matrix.f-=bounds.top;
      copy.setAttribute('href',blade.href.baseVal);
      overlay.style.transform=`matrix(${matrix.a},${matrix.b},${matrix.c},${matrix.d},${matrix.e},${matrix.f})`;
      overlay.style.visibility='visible';
      current=leaf;
    };
    scene.addEventListener('pointermove',move);
    scene.addEventListener('pointerleave',clear);
    scene.addEventListener('pointerdown',clear);
    window.addEventListener('scroll',clear,true);
    return ()=>{
      scene.removeEventListener('pointermove',move);
      scene.removeEventListener('pointerleave',clear);
      scene.removeEventListener('pointerdown',clear);
      window.removeEventListener('scroll',clear,true);
    };
  },[]);
  return <svg ref={lift} className="mt-lift" width="48" height="33" aria-hidden="true">
    <image {...bladeBounds} transform="rotate(-7) scale(1.15)"/>
  </svg>;
}

// The same pivot and timing on either side of the wood layer let a whole
// spray flex together without running an animator for every memory.
function Spray({branch,children}:{branch:Bough;children:ReactNode}) {
  const {x,y,delay,turn}=branch;
  return <g className="mt-spray" style={{
    transformOrigin:x+'px '+y+'px','--mt-gust':delay+'s','--mt-turn':turn+'deg',
  } as CSSProperties}>{children}</g>;
}

// Shade is painted behind the wood. Only the memory leaves in front of
// the branches have hit targets. A bare patch of sky never opens a memory.
export const Canopy = memo(function Canopy({model,id,preview,autumn}:Props){
  const {art,leaves,branches}=model;
  const wood='translate('+art.x+' '+art.y+') scale('+art.scale+')';
  return <g pointerEvents="none">
    <GroundShade model={model} id={id}/>
    {art.limbs.length>0 && <CanopyShade key={String(autumn)} leaves={leaves} id={id}/>}
    {leaves.length>400 && <g transform={wood} fill="none" strokeLinecap="round">
      {[[141,510,173],[181,510,112],[235,520,192],[295,513,84],[354,483,108],
        [1121,484,169],[1169,516,212],[1180,526,161],[1285,499,102],[1375,498,207],
        [1387,503,133],[1463,500,167]].map(([x,y,len],index)=>{
        const fall=len*Math.min(1,(leaves.length-400)/500);
        const arc=12*Math.sin(index*17);
        return <path key={x} d={'M'+x+' '+y+'q'+arc+' '+fall*.35+' '+arc*.56+' '+fall}
          stroke="#684729" strokeWidth={1.6+index%3} />;
      })}
    </g>}
    <image className="mt-wood" href={'/memory-tree/'+art.name+'.webp'} preserveAspectRatio="none"
      x={art.x} y={art.y} width={art.width} height={art.height}/>
    {branches.map((branch,index)=><Spray key={index} branch={branch}>
      <g transform={wood} strokeLinejoin="round">
        {branch.paths.map((d,i)=>d&&<g key={i}>
          <path d={d} fill="#724124" stroke="#57301c" strokeWidth={[.8,1.25,1.7][i]}/>
          <path d={d} fill="#c08755" opacity=".8" transform={'translate(0 '+(-.35-i*.3)+')'}/>
        </g>)}
      </g>
    </Spray>)}
    {preview && <g className="mt-canopy-preview">{branches.map((branch,index)=><Spray key={index} branch={branch}>
      {branch.indices.map(i=>{
        const {x,y,angle,size,palette,wash}=leaves[i];
        return <use key={i} href={'#'+id+'blade'+palette}
          transform={'translate('+x+' '+y+') rotate('+angle+') scale('+size+' '+size*(.74+.34*wash)+')'}/>;
      })}
    </Spray>)}</g>}
  </g>;
});

type LeafProps = {
  leaf:Props['model']['leaves'][number];
  index:number;
  memory:Memory;
  nodes:RefObject<Map<string,SVGElement>>;
  selected:boolean;
  tabbable:boolean;
  muted:boolean;
  growing?:number;
  smallTree:boolean;
};

// Two folded scales share the new leaf's stem. Only the arriving memory
// needs this artwork, and its hit area stays on the finished blade.
function LeafBud(){
  return <g className="mt-leaf-bud" aria-hidden="true" pointerEvents="none">
    <g className="mt-bud-upper">
      <path d="M0 0C5-10 15-11 25-5Q14 4 0 0" fill="#d2b750" stroke="#665824" strokeWidth=".8"/>
      <path d="M2-1Q10-11 24-5Q12-8 2-1" fill="#ffe699"/>
      <path d="M2 0Q12-6 22-5M9-3L12-7M14-4L18-7" fill="none" stroke="#d8d875" strokeWidth=".8"/>
    </g>
    <g className="mt-bud-lower">
      <path d="M0 0C7-3 19-1 25-5C21 4 8 10 0 0" fill="#67813a" stroke="#475c28" strokeWidth=".8"/>
      <path d="M1 0C12 2 19-2 24-4Q14 5 1 0" fill="#bbcb64"/>
      <path d="M2 0Q14-1 23-4" fill="none" stroke="#ffedaa" strokeWidth="1.5"/>
    </g>
  </g>;
}

// Keep unchanged leaves mounted when the reader opens or another leaf is
// selected. Hit areas stay still while the painted blade turns in the wind.
const BanyanLeaf = memo(function BanyanLeaf({leaf,index,memory,nodes,selected,tabbable,muted,growing,smallTree}:LeafProps){
  const depth = (.74+.34*leaf.wash)*(Math.cos(leaf.angle*Math.PI/180)<0 ? -1 : 1);
  // Direct images share the decoded WebP without a separate SVG use tree
  // per memory. Only a growing leaf needs the extra animation groups.
  const pose='scale(1 '+depth+')';
  const blade=<image {...bladeBounds} className="mt-botanical" href={'/memory-tree/blade-'+leaf.palette+'.webp'}
    transform={growing||smallTree?undefined:pose} pointerEvents="none"/>;
  return <g className="mt-ink-leaf" role="button" data-memory-id={leaf.id} data-slot={leaf.slot}
    data-index={index} data-muted={muted} tabIndex={tabbable?0:-1}
    aria-label={memory.title+', '+displayDay(memory.date)+(memory.milestone?', milestone':'')}
    aria-pressed={selected} aria-haspopup="dialog"
    ref={node=>{if(node)nodes.current.set(leaf.id,node);else nodes.current.delete(leaf.id);}}
    transform={'translate('+leaf.x+' '+leaf.y+') rotate('+leaf.angle+') scale('+leaf.size+')'}>
    <title>{memory.title}</title>
    {growing||smallTree ? <g transform={pose}>
      <g className="mt-ink-leaf-pose" key={growing??'leaf'} data-growing={!!growing}>
        <g className={smallTree?'mt-sapling-tip':undefined}
          style={smallTree?{'--mt-gust':(-10+leaf.x/160+leaf.wash*.28)+'s','--mt-turn':(2+leaf.wash*4)+'deg'} as CSSProperties:undefined}>{blade}</g>
      </g>
      {growing&&<LeafBud/>}
    </g> : blade}
    <path className="mt-leaf-pigment" d="M1 0 C10 -21 32 -23 49 -3 C34 16 12 17 1 0Z"
      transform={'translate(25.44 0) scale('+leaf.radius/24+') translate(-25.44 0)'}
      strokeWidth={smallTree?9:1} fill="transparent" stroke="transparent"/>
  </g>;
});

type CrownProps = Pick<LeafProps,'nodes'> & {
  model:Props['model'];
  memories:ReadonlyMap<string,Memory>;
  selected:string;
  matches:ReadonlySet<string>|null;
  growth:{id:string;key:number}|null;
};

// Opening a memory changes at most two branches. Keep the other branches
// mounted without reconciling their leaves on each selection.
const BranchLeaves=memo(function BranchLeaves({branch,model,memories,active,matches,growth,nodes}:
  Omit<CrownProps,'selected'> & {branch?:Bough;active:number|null}){
  const {branches,leaves}=model;
  function draw(index:number) {
    const leaf=leaves[index];
    return <BanyanLeaf key={leaf.id} leaf={leaf} index={index} nodes={nodes}
      memory={memories.get(leaf.id)!} selected={index===active} tabbable={index===(active===-1?0:active)}
      muted={Boolean(matches&&!matches.has(leaf.id))} growing={growth?.id===leaf.id?growth.key:undefined}
      smallTree={!branches.length}/>;
  }
  // Raise the selected blade within its own spray, keeping the fork mounted.
  const indices=branch?.indices??leaves.map((_,i)=>i);
  const order=active==null||active<0?indices:[...indices.filter(i=>i!==active),active];
  return branch?<Spray branch={branch}>{order.map(draw)}</Spray>:order.map(draw);
});

export const Crown = memo(function Crown({selected,...props}:CrownProps){
  const {branches,leaves}=props.model;
  const active=leaves.findIndex(leaf=>leaf.id===selected);
  if(!branches.length)return <BranchLeaves {...props} active={active}/>;
  return branches.map((branch,index)=><BranchLeaves key={index} branch={branch} {...props}
    active={branch.indices.includes(Math.max(0,active))?active:null}/>);
});
