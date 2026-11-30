import type {CSSProperties} from 'react';
import {textureUrl,type Node,type Rect} from './model';
import textures from './textures.json';

export function PaintDefinitions(){
  return <defs>
    <clipPath id="lw-aperture"><path d={textures.aperture}/></clipPath>
    <clipPath id="lw-floor"><path d="M0 834 L891 727 L1670 805 V941 H0Z"/></clipPath>
    <filter id="lw-cast" colorInterpolationFilters="sRGB"><feColorMatrix values="0 0 0 0 .19  0 0 0 0 .11  0 0 0 0 .09  0 0 0 .58 0"/></filter>
    <radialGradient id="lw-contact"><stop stopColor="#331e19" stopOpacity=".92"/><stop offset=".64" stopColor="#452a23" stopOpacity=".45"/><stop offset="1" stopColor="#44261c" stopOpacity="0"/></radialGradient>
    <radialGradient id="lw-amber"><stop stopColor="#fff3ba" stopOpacity=".87"/><stop offset=".43" stopColor="#ffd87f" stopOpacity=".52"/><stop offset="1" stopColor="#ffc46c" stopOpacity="0"/></radialGradient>
    <linearGradient id="lw-haze" x2="0" y2="1"><stop stopColor="#f3caa5" stopOpacity="0"/><stop offset=".55" stopColor="#f2d5ba" stopOpacity=".27"/><stop offset="1" stopColor="#dab792" stopOpacity="0"/></linearGradient>
    <linearGradient id="lw-under-board" x2="0" y2="1"><stop stopColor="#261b1b" stopOpacity=".48"/><stop offset="1" stopColor="#34201a" stopOpacity="0"/></linearGradient>
    <linearGradient id="lw-glass" x2="1" y2=".4"><stop stopColor="#fff2d3" stopOpacity=".13"/><stop offset=".5" stopColor="#fff2d3" stopOpacity="0"/><stop offset="1" stopColor="#b4cbde" stopOpacity=".09"/></linearGradient>
    <pattern id="lw-mullion-wood" patternUnits="userSpaceOnUse" width="16" height="145"><image href={textureUrl('window-wood')} width="16" height="145" preserveAspectRatio="none"/></pattern>
    <pattern id="lw-rail-wood" patternUnits="userSpaceOnUse" width="145" height="16"><image href={textureUrl('window-wood')} transform="translate(145 0) rotate(90)" width="16" height="145" preserveAspectRatio="none"/></pattern>
    <radialGradient id="lw-room-light" cx=".30" cy=".48" r=".84"><stop offset=".25" stopColor="#391e2c" stopOpacity="0"/><stop offset=".73" stopColor="#2d1f2d" stopOpacity=".19"/><stop offset="1" stopColor="#251821" stopOpacity=".41"/></radialGradient>
    <linearGradient id="lw-top-shade" x2="0" y2="1"><stop stopColor="#381c18" stopOpacity=".24"/><stop offset=".29" stopColor="#381c18" stopOpacity="0"/></linearGradient>
    <pattern id="lw-plaster" patternUnits="userSpaceOnUse" width="725" height="540"><image href={textureUrl('plaster')} width="725" height="540" preserveAspectRatio="none"/></pattern>
    <filter id="lw-response" colorInterpolationFilters="sRGB"><feColorMatrix values="0 0 0 0 1  0 0 0 0 .85  0 0 0 0 .57  .12 .32 .06 .48 -.42"/></filter>
  </defs>;
}
function Effect({n}:{n:Node}){
  const [x,y,w,h]=n.box;
  switch(n.effect){
    case 'shelf-shadow':return <rect x={x} y={y} width={w} height={h} fill="url(#lw-under-board)"/>;
    case 'ambient':return <g><rect width="1670" height="941" fill="url(#lw-room-light)"/><rect width="1670" height="941" fill="url(#lw-top-shade)"/></g>;
    case 'moon':return <g fill="#fff4d5"><path d="M328 101a18 18 0 1 0 19 22 15 15 0 0 1-19-22Z"/>{[[273,134],[383,124],[426,89],[508,141],[556,98],[310,173],[469,160]].map(([cx,cy])=><circle key={cx} cx={cx} cy={cy} r="1.4"/>)}</g>;
    case 'jamb':return <path d={textures.aperture} fill="none" stroke="#513622" strokeWidth="4" opacity=".63"/>;
    case 'plaster':return <path d={'M0 0H1670V805L879 728 0 832Z '+textures.aperture} fillRule="evenodd" fill="url(#lw-plaster)"/>;
    case 'sun':case 'glow':return <ellipse cx={x+w/2} cy={y+h/2} rx={w/2} ry={h/2} fill="url(#lw-amber)"/>;
    case 'mist':case 'glass':return <rect x={x} y={y} width={w} height={h} fill={n.effect==='mist'?'url(#lw-haze)':'url(#lw-glass)'}/>;
    case 'mullions':return <g fill="none" strokeLinecap="square">{['M239 38L237 575','M407 23L407 571','M564 27L564 562','M710 58L710 557','M94 180L839 259','M94 383L840 401'].map((d,i)=><g key={d}><path d={d} stroke="#684528" strokeWidth="13"/><path d={d} stroke={i<4?"url(#lw-mullion-wood)":"url(#lw-rail-wood)"} strokeWidth="10"/><path d={d} transform="translate(-4 -2)" stroke="#d09b58" strokeWidth="1.8"/></g>)}</g>;
    case 'window':return <g opacity=".16" transform="matrix(1 -.12 .84 .33 290 777)" fill="#ffe2a4">{[0,1,2].map(r=>[0,1,2,3].map(c=><rect key={r+'-'+c} x={159*c} y={110*r} width="148" height="99"/>))}</g>;
    case 'steam':return <g stroke="#fff5df" fill="none" strokeWidth="2.8" strokeLinecap="round"><path d="M368 579C385 560 350 560 370 536"/><path d="M379 577Q371 566 383 550" opacity=".52"/></g>;
    default:return null;
  }
}
export function Shadow({n}:{n:Node}){
  const [x,y,w,h]=n.box;
  return <g pointerEvents="none" data-shadow={n.id} opacity={n.shade}>
    {n.cast&&n.art&&<image href={textureUrl(n.art)} transform={`translate(${x},${y+h}) matrix(1 0 .43 -.16 0 0) translate(0,${-h})`} width={w} height={h} preserveAspectRatio="none" filter="url(#lw-cast)"/>}
    <ellipse cx={x+w*.55} cy={y+h*.974} rx={w*.55} ry={Math.max(2,Math.min(15,h*.088))} fill="url(#lw-contact)"/>
    <ellipse cx={x+w*.64} cy={y+h*.978} rx={w*.53} ry={Math.max(2,Math.min(10,h*.05))} fill="url(#lw-contact)" opacity=".52"/>
  </g>;
}
export function PaintedNode({n,response=false}:{n:Node;response?:boolean}){
  const [x,y,w,h]=n.box;
  const art=n.art;
  const mask=art&&Object.hasOwn(textures.sizes,art+'-response')?art+'-response':undefined;
  const moving=n.id.startsWith('drawer-top-')||n.tag==='volume';
  const style:CSSProperties|undefined=moving?{transition:'x .45s ease, y .45s ease, width .45s ease, height .45s ease'}:undefined;
  return <g data-paint={n.id} clipPath={n.clip?'url(#lw-'+n.clip+')':undefined} opacity={n.opacity??1}>
    {art?<image href={textureUrl(art)} x={x} y={y} width={w} height={h} preserveAspectRatio="none" style={style}/>:<Effect n={n}/>}
    {response&&art&&<image href={textureUrl(mask??art)} x={x} y={y} width={w} height={h} preserveAspectRatio="none" filter={mask?undefined:"url(#lw-response)"} pointerEvents="none"/>}
    {n.title&&<text transform={`translate(${x+w*.47},${y+h*.54}) rotate(${w>h?0:-90})`} textAnchor="middle" fontFamily="Georgia,serif" fontSize="5.4" fill="#ffe2a8" stroke="#4e331f" strokeWidth=".4" paintOrder="stroke">{n.title}</text>}
  </g>;
}

export function cameraTransform(view:Rect|undefined,width:number,height:number,fit:boolean,pan:number,zoom:number,isolated=false,nativeScale?:number){
  const base=Math.min(width/1670,height/941);
  const scale=view?Math.min(width/(view[2]*1.28),height/(view[3]*1.25),base*zoom,Math.max(base,nativeScale??Infinity)):
    fit?base:Math.max(width/1670,height/941);
  const centerX=view?view[0]+view[2]/2:pan*1670,centerY=view?view[1]+view[3]/2:470.5;
  function offset(extent:number,screen:number,center:number){
    if(isolated)return screen/2-scale*center;
    const range=extent*scale-screen;
    if(range<=0)return -range/2;
    return Math.max(-range,Math.min(0,screen/2-scale*center));
  }
  return `translate(${offset(1670,width,centerX)}px,${offset(941,height,centerY)}px) scale(${scale})`;
}
