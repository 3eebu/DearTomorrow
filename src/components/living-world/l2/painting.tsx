import type {CSSProperties} from 'react';
import {textureUrl,type Node,type Rect} from './model';
import textures from './textures.json';

// World-space light falling through the arched window onto the desk and floor.
const sunPanes = [
  'M123 622 258 601 455 639 322 664Z M273 599 418 577 609 613 471 637Z',
  'M357 669 495 643 649 675 520 711Z M510 640 645 615 802 638 669 670Z',
  'M794 832 919 787 1074 808 967 872Z M926 881 1057 821 1190 849 1067 914Z',
  'M1078 817 1191 773 1349 801 1205 856Z M1207 862 1364 810 1510 844 1352 903Z',
  'M1372 902 1527 841 1670 873 1541 941 1463 941Z'
].join(' ');

export function PaintDefinitions(){
  return <defs>
    <clipPath id="lw-aperture"><path d={textures.aperture}/></clipPath>
    <clipPath id="lw-floor"><path d="M0 834 L891 727 L1670 805 V941 H0Z"/></clipPath>
    <filter id="lw-cast" colorInterpolationFilters="sRGB"><feColorMatrix values="0 0 0 0 .19  0 0 0 0 .11  0 0 0 0 .09  0 0 0 .58 0"/></filter>
    <radialGradient id="lw-contact"><stop stopColor="#331e19" stopOpacity=".92"/><stop offset=".64" stopColor="#452a23" stopOpacity=".45"/><stop offset="1" stopColor="#44261c" stopOpacity="0"/></radialGradient>
    <radialGradient id="lw-amber"><stop stopColor="#fff3ba" stopOpacity=".87"/><stop offset=".43" stopColor="#ffd87f" stopOpacity=".52"/><stop offset="1" stopColor="#ffc46c" stopOpacity="0"/></radialGradient>
    <linearGradient id="lw-haze" x2=".15" y2="1"><stop stopColor="#eccaae" stopOpacity="0"/><stop offset=".38" stopColor="#d8c3c8" stopOpacity=".38"/><stop offset=".60" stopColor="#f8d4aa" stopOpacity=".28"/><stop offset="1" stopColor="#dab792" stopOpacity="0"/></linearGradient>
    <linearGradient id="lw-sun-wash" gradientUnits="userSpaceOnUse" x1="125" y1="542" x2="1510" y2="893"><stop stopColor="#ffda93" stopOpacity=".43"/><stop offset=".52" stopColor="#ffd18b" stopOpacity=".38"/><stop offset="1" stopColor="#ffb348" stopOpacity=".26"/></linearGradient>
    <linearGradient id="lw-wall-sun" gradientUnits="userSpaceOnUse" x1="930" y1="369" x2="1290" y2="665"><stop stopColor="#fdb566" stopOpacity="0"/><stop offset=".51" stopColor="#ffdb98" stopOpacity=".52"/><stop offset="1" stopColor="#ffb363" stopOpacity="0"/></linearGradient>
    <radialGradient id="lw-dusk-bounce" cx=".20" cy=".37" r=".8"><stop stopColor="#fcd7bf" stopOpacity="0"/><stop offset=".53" stopColor="#ad92ba" stopOpacity=".045"/><stop offset="1" stopColor="#d0a6a9" stopOpacity="0"/></radialGradient>
    <radialGradient id="lw-hearth-rim" cx=".22" cy=".26" r=".76"><stop stopColor="#fff1c8" stopOpacity=".42"/><stop offset=".48" stopColor="#ffc678" stopOpacity=".18"/><stop offset="1" stopColor="#ffb75b" stopOpacity="0"/></radialGradient>
    <filter id="lw-wall-cast" colorInterpolationFilters="sRGB" x="-.1" y="-.1" width="1.3" height="1.3">
      <feColorMatrix values="0 0 0 0 .17  0 0 0 0 .08  0 0 0 0 .08  0 0 0 .60 0"/>
      <feGaussianBlur stdDeviation="3"/>
    </filter>
    <filter id="lw-soft-light" colorInterpolationFilters="sRGB" x="-.05" y="-.1" width="1.1" height="1.2"><feGaussianBlur stdDeviation="3"/></filter>
    <linearGradient id="lw-under-board" x2="0" y2="1"><stop stopColor="#261b1b" stopOpacity=".48"/><stop offset="1" stopColor="#34201a" stopOpacity="0"/></linearGradient>
    <linearGradient id="lw-glass" x2="1" y2=".4"><stop stopColor="#fff2d3" stopOpacity=".13"/><stop offset=".5" stopColor="#fff2d3" stopOpacity="0"/><stop offset="1" stopColor="#b4cbde" stopOpacity=".09"/></linearGradient>
    <pattern id="lw-mullion-wood" patternUnits="userSpaceOnUse" width="16" height="145"><image href={textureUrl('window-wood')} width="16" height="145" preserveAspectRatio="none"/></pattern>
    <pattern id="lw-rail-wood" patternUnits="userSpaceOnUse" width="145" height="16"><image href={textureUrl('window-wood')} transform="translate(145 0) rotate(90)" width="16" height="145" preserveAspectRatio="none"/></pattern>
    <radialGradient id="lw-room-light" cx=".34" cy=".54" r=".76"><stop offset=".21" stopColor="#3a231f" stopOpacity=".015"/><stop offset=".64" stopColor="#312025" stopOpacity=".21"/><stop offset="1" stopColor="#1c1421" stopOpacity=".52"/></radialGradient>
    <linearGradient id="lw-top-shade" x2="0" y2="1"><stop stopColor="#25131b" stopOpacity=".38"/><stop offset=".31" stopColor="#482527" stopOpacity="0"/><stop offset=".79" stopColor="#38272a" stopOpacity="0"/><stop offset="1" stopColor="#302021" stopOpacity=".25"/></linearGradient>
    <pattern id="lw-plaster" patternUnits="userSpaceOnUse" width="725" height="540"><image href={textureUrl('plaster')} width="725" height="540" preserveAspectRatio="none"/></pattern>
    <filter id="lw-response" colorInterpolationFilters="sRGB"><feColorMatrix values="0 0 0 0 1  0 0 0 0 .85  0 0 0 0 .57  .12 .32 .06 .48 -.42"/></filter>
  </defs>;
}
function Effect({n}:{n:Node}){
  const [x,y,w,h]=n.box;
  switch(n.effect){
    case 'shelf-shadow':return <rect x={x} y={y} width={w} height={h} fill="url(#lw-under-board)"/>;
    case 'ambient':return <g>
      <rect width="1670" height="941" fill="url(#lw-dusk-bounce)"/>
      <rect width="1670" height="941" fill="url(#lw-room-light)"/>
      <rect width="1670" height="941" fill="url(#lw-top-shade)"/>
    </g>;
    case 'moon':return <g fill="#fff4d5"><path d="M328 101a18 18 0 1 0 19 22 15 15 0 0 1-19-22Z"/>{[[273,134],[383,124],[426,89],[508,141],[556,98],[310,173],[469,160]].map(([cx,cy])=><circle key={cx} cx={cx} cy={cy} r="1.4"/>)}</g>;
    case 'jamb':return <path d={textures.aperture} fill="none" stroke="#513622" strokeWidth="4" opacity=".63"/>;
    case 'plaster':return <path d={'M0 0H1670V805L879 728 0 832Z '+textures.aperture} fillRule="evenodd" fill="url(#lw-plaster)"/>;
    case 'sun':case 'glow':return <ellipse cx={x+w/2} cy={y+h/2} rx={w/2} ry={h/2} fill="url(#lw-amber)"/>;
    case 'mist':case 'glass':return <rect x={x} y={y} width={w} height={h} fill={n.effect==='mist'?'url(#lw-haze)':'url(#lw-glass)'}/>;
    case 'mullions':return <g fill="none" strokeLinecap="square">{['M239 38L237 575','M407 23L407 571','M564 27L564 562','M710 58L710 557','M94 180L839 259','M94 383L840 401'].map((d,i)=><g key={d}><path d={d} stroke="#684528" strokeWidth="13"/><path d={d} stroke={i<4?"url(#lw-mullion-wood)":"url(#lw-rail-wood)"} strokeWidth="10"/><path d={d} transform="translate(-4 -2)" stroke="#d09b58" strokeWidth="1.8"/></g>)}</g>;
    case 'window':return null; // Projected separately onto each receiving surface.
    case 'steam':return <g stroke="#fff5df" fill="none" strokeWidth="2.8" strokeLinecap="round"><path d="M368 579C385 560 350 560 370 536"/><path d="M379 577Q371 566 383 550" opacity=".52"/></g>;
    default:return null;
  }
}
export function Shadow({n}:{n:Node}){
  const [x,y,w,h]=n.box;
  const mounted=n.surface==='walls';
  return <g pointerEvents="none" data-shadow={n.id} opacity={n.shade}>
    {mounted&&n.art&&<image href={textureUrl(n.art)} x={x+6} y={y+8} width={w} height={h} preserveAspectRatio="none" filter="url(#lw-wall-cast)"/>}
    {n.cast&&n.art&&<image href={textureUrl(n.art)} transform={`translate(${x},${y+h}) matrix(1 0 .43 -.16 0 0) translate(0,${-h})`} width={w} height={h} preserveAspectRatio="none" filter="url(#lw-cast)"/>}
    {!mounted&&<><ellipse cx={x+w*.55} cy={y+h*.974} rx={w*.55} ry={Math.max(2,Math.min(15,h*.088))} fill="url(#lw-contact)"/>
    <ellipse cx={x+w*.64} cy={y+h*.978} rx={w*.53} ry={Math.max(2,Math.min(10,h*.05))} fill="url(#lw-contact)" opacity=".52"/></>}
  </g>;
}
const lightingSurfaces = new Set(['floor','floor-rug','cat-rug','desk-top','desk-carcass','walls','bench-base','cabinet-left-door','cabinet-center-door','cabinet-right-door','ginger','tabby','chair-shawl','shawl-fringe','curtain','desk-vase','desk-bouquet','sill-flowers','shelf-lantern','glass-dome']);
function ReflectedSun({n}:{n:Node}){
  const [x,y,width,height]=n.box;
  const wall=n.id==='walls';
  const rim=['ginger','tabby','chair-shawl','shawl-fringe','curtain','desk-vase','desk-bouquet','sill-flowers','shelf-lantern','glass-dome'].includes(n.id);
  const path=wall
    ?'M950 392 1059 438 1081 501 986 470Z M1070 443 1168 491 1175 544 1090 506Z M994 482 1086 515 1108 582 1020 558Z M1095 519 1176 556 1179 616 1114 589Z'
    :sunPanes;
  const mask='lw-lit-'+n.id;
  return <g pointerEvents="none">
    <mask id={mask} maskUnits="userSpaceOnUse" style={{maskType:'alpha'}} x={x} y={y} width={width} height={height}>
      <image href={textureUrl(n.art!)} {...{x,y,width,height}} preserveAspectRatio="none"/>
    </mask>
    <g mask={`url(#${mask})`}>{rim
      ?<rect {...{x,y,width,height}} fill="url(#lw-hearth-rim)"/>
      :<path d={path} filter="url(#lw-soft-light)" fill={wall?'url(#lw-wall-sun)':'url(#lw-sun-wash)'}/>}</g>
  </g>;
}

export function PaintedNode({n,response=false,sunlight=false}:{n:Node;response?:boolean;sunlight?:boolean}){
  const [x,y,w,h]=n.box;
  const art=n.art;
  const mask=art&&Object.hasOwn(textures.sizes,art+'-response')?art+'-response':undefined;
  const moving=n.id.startsWith('drawer-top-')||n.tag==='volume';
  const style:CSSProperties|undefined=moving?{transition:'x .45s ease, y .45s ease, width .45s ease, height .45s ease'}:undefined;
  return <g data-paint={n.id} clipPath={n.clip?'url(#lw-'+n.clip+')':undefined} opacity={n.opacity??1}>
    {art?<image href={textureUrl(art)} x={x} y={y} width={w} height={h} preserveAspectRatio="none" style={style}/>:<Effect n={n}/>}
    {sunlight&&art&&lightingSurfaces.has(n.id)&&<ReflectedSun n={n}/>}
    {response&&art&&<image href={textureUrl(mask??art)} x={x} y={y} width={w} height={h} preserveAspectRatio="none" filter={mask?undefined:"url(#lw-response)"} pointerEvents="none"/>}
    {n.title&&<text transform={`translate(${x+w*.47},${y+h*.54}) rotate(${w>h?0:-90})`} textAnchor="middle" fontFamily="Georgia,serif" fontSize="5.4" fill="#ffe2a8" stroke="#4e331f" strokeWidth=".55" paintOrder="stroke">{n.title}</text>}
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
