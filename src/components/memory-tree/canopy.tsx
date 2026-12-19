import { memo, type CSSProperties, type RefObject } from 'react';
import { displayDay, type Memory } from '@/lib/memory-tree';
import type { cherryModel } from './cherry';

type Props = {
  model:ReturnType<typeof cherryModel>;
  id:string;
  preview:boolean;
};

// Shade is painted behind the wood. Only the memory leaves in front of
// the branches have hit targets. A bare patch of sky never opens a memory.
export const Canopy = memo(function Canopy({model,id,preview}:Props){
  const {art,leaves,branches}=model;
  const wood='translate('+art.x+' '+art.y+') scale('+art.scale+')';
  return <g pointerEvents="none">
    {art.limbs.length>0 && <g>
      {leaves.map(({x,y,angle,size,wash},i)=>{
        const length=size*(.96+wash*.33);
        const offset=leaves.length>120 ? size*15 : 0;
        return <use key={i} href={'#'+id+'blade'+(8+i%2)}
          transform={'translate('+(x+offset*Math.cos(angle*Math.PI/180))+' '+(y+offset*Math.sin(angle*Math.PI/180))+') rotate('+(angle+35+wash*93)+') scale('+length+')'}/>;
      })}
    </g>}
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
    <image href={'/memory-tree/'+art.name+'.webp'} preserveAspectRatio="none"
      x={art.x} y={art.y} width={art.width} height={art.height}/>
    {art.limbs.length>0 && <g transform={wood} strokeLinejoin="round">
      {branches.map((d,i)=>d&&<g key={i}>
        <path d={d} fill="#724124" stroke="#57301c" strokeWidth={[.8,1.25,1.7][i]}/>
        <path d={d} fill="#c08755" opacity=".8" transform={'translate(0 '+(-.35-i*.3)+')'}/>
      </g>)}
    </g>}
    {preview && leaves.map(({x,y,angle,size,palette,wash},i)=>
      <use key={i} href={'#'+id+'blade'+palette}
        transform={'translate('+x+' '+y+') rotate('+angle+') scale('+size+' '+size*(.74+.34*wash)+')'}/>)}
  </g>;
});

type LeafProps = {
  id:string;
  leaf:Props['model']['leaves'][number];
  index:number;
  memory:Memory;
  nodes:RefObject<Map<string,SVGElement>>;
  selected:boolean;
  tabbable:boolean;
  muted:boolean;
  growing?:number;
  sways:boolean;
  smallTree:boolean;
};

// Keep unchanged leaves mounted when the reader opens or another leaf is
// selected. Hit areas stay still while the painted blade turns in the wind.
export const BanyanLeaf = memo(function BanyanLeaf({id,leaf,index,memory,nodes,selected,tabbable,muted,growing,sways,smallTree}:LeafProps){
  const depth = (.74+.34*leaf.wash)*(Math.cos(leaf.angle*Math.PI/180)<0 ? -1 : 1);
  const blade=<use className="mt-botanical" href={'#'+id+'blade'+leaf.palette} pointerEvents="none"/>;
  return <g className="mt-ink-leaf" role="button" data-memory-id={leaf.id} data-slot={leaf.slot}
    data-index={index} data-muted={muted} tabIndex={tabbable?0:-1}
    aria-label={memory.title+', '+displayDay(memory.date)+(memory.milestone?', milestone':'')}
    aria-pressed={selected} aria-haspopup="dialog"
    ref={node=>{if(node)nodes.current.set(leaf.id,node);else nodes.current.delete(leaf.id);}}
    transform={'translate('+leaf.x+' '+leaf.y+') rotate('+leaf.angle+') scale('+leaf.size+')'}>
    <title>{memory.title}</title>
    <g transform={'scale(1 '+depth+')'}>
      {growing||sways ? <g className="mt-ink-leaf-pose" key={growing??'leaf'} data-growing={!!growing}>
        <g className={sways?'mt-ink-sway':undefined}
          style={sways?{'--mt-drift':(leaf.wash*-8)+'s'} as CSSProperties:undefined}>{blade}</g>
      </g> : blade}
    </g>
    <path className="mt-leaf-pigment" d="M1 0 C10 -21 32 -23 49 -3 C34 16 12 17 1 0Z"
      transform={'translate(25.44 0) scale('+leaf.radius/24+') translate(-25.44 0)'}
      strokeWidth={smallTree?9:1} fill="transparent" stroke="transparent"/>
  </g>;
});
