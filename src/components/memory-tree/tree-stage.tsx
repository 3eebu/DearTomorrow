'use client';

import { useEffect, useEffectEvent, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { buildPaintedTree, gardenBaseline, gardenMiddle, leafCenter, leafPalette } from '@/lib/memory-tree-illustration';
import { activeSeason, displayDay, stage, type Tree } from '@/lib/memory-tree';
import { cherryModel } from './cherry';
import { Canopy, Crown, FallingLeaves, LeafLift } from './canopy';
import { MeadowEdge } from './meadow';
import { useCanopyZoom } from './use-canopy-zoom';
import { TreeIcon } from './tree-icons';

export type LeafOrigin = { x:number; y:number; size:number; angle:number; palette:number; opener:SVGElement };
export type Focus = { id: string; grow?: boolean; reveal?: boolean };
const speciesNames = { cherry: 'Banyan', oak: 'English oak', willow: 'Weeping willow' };
const arrivalMs = 2800;

const blades = {
  cherry: 'M0 0Q5-6 8-8Q13-16 23-15Q30-16 36-10L46-2Q41 2 38 6Q34 12 28 13Q19 17 10 10Q5 6 0 0Z',
  oak: 'M0 0Q5-4 7-8Q9-13 14-10Q14-18 22-14Q28-18 33-12Q40-15 46-5Q48 2 44 5Q38 6 36 10Q30 16 25 12Q18 17 14 11Q8 11 5 6Z',
  willow: 'M0 0C10-13 25-13 47-2L51 3C31 4 25 12 10 6Q3 3 0 0Z',
};

const washes = {
  cherry: 'M4-1Q16-15 31-11Q36-9 42-3Q28-4 18 2Q10 4 4-1Z',
  oak: 'M4-1Q8-13 22-11Q30-15 39-6Q40-5 44-4Q27-3 17 2Z',
  willow: 'M4 0Q19-11 42-2Q25-3 16 2Z',
};
const veins = 'M2 0Q20-2 43-2M12-1 17-8m2 7 7-9m0 9 7-6M12 0l6 7m2-7 8 8m0-9 7 4';

const root = 'M402 462C402 485 395 493 381 503C367 513 347 510 331 527C357 521 370 526 393 519C404 515 407 517 398 524L386 533C410 532 421 519 428 510C430 519 444 524 457 526L483 532C474 521 460 518 452 508C442 496 436 483 434 464Z';
const rootGrain = [
  'M407 478C406 493 397 510 363 521', 'M418 485C414 503 414 512 399 528',
  'M429 479C431 493 436 509 467 526', 'M439 486C439 503 449 510 462 518',
];

type Props = {
  scenery: boolean;
  toggleScenery: () => void;
  preview?: boolean;
  tree: Tree;
  today: string;
  selected: string;
  focus: Focus | null;
  matches: ReadonlySet<string> | null;
  planted: boolean;
  onChoose: (id: string, origin:LeafOrigin) => void;
  onRead: (button:HTMLButtonElement) => void;
  onPause: () => void;
};

function banyanStage(count:number) {
  if(count<=14)return stage(count);
  if(count<=50)return 'Growing tree';
  if(count<=150)return 'Established tree';
  if(count<=400)return 'Mature tree';
  if(count<=800)return 'Flourishing tree';
  return count<=1500 ? 'Grand tree' : 'Ancient tree';
}

const pigment = (rgb: number[]) => 'rgb(' + rgb.join(' ') + ')';
const tint = (rgb: number[], tone: number, amount: number) =>
  pigment(rgb.map(channel => Math.round(channel * (1 - amount) + tone * amount)));

export function TreeStage({ tree, today, selected, focus, matches, planted, onChoose, onRead, onPause, scenery, toggleScenery, preview }: Props) {
  const id = useId();
  const frame = useRef<HTMLDivElement>(null);
  const sceneLayer = useRef<HTMLDivElement>(null);
  const specimen = useRef<HTMLDivElement>(null);
  const zoomButton = useRef<HTMLButtonElement>(null);
  const fullButton = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const [immersive,setImmersive] = useState(false);
  const [openedInPlace,setOpenedInPlace] = useState('');
  const leafNodes = useRef(new Map<string, SVGElement>());
  const [visible, setVisible] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [growth, setGrowth] = useState<{ id: string; key: number } | null>(null);
  const [zoomedTree, setZoomedTree] = useState<string>();
  const serial = useRef(0);
  const { seed, settings, memories } = tree;
  const count = memories.length;
  const zoomed = count > 0 && zoomedTree === tree.id;
  const { species, season, south } = settings;
  const paused = reduced || settings.paused;
  const banyan = useMemo(() => species === 'cherry' && (preview || memories.length)
    ? cherryModel(memories,today,preview) : null,[species,memories,today,preview]);
  const model = useMemo(() => banyan ?? buildPaintedTree({ seed, settings: { species, season, south }, memories }, today),
    [banyan, seed, species, season, south, memories, today]);
  const tones = useMemo(() => leafPalette({ species, season, south }, today), [species, season, south, today]);
  const memoryById = useMemo(() => new Map(memories.map(memory => [memory.id, memory])), [memories]);
  const paintOrder = useMemo(() => {
    if (banyan) return [];
    const order = model.leaves.map((leaf, index) => ({ leaf, index }));
    const chosen = model.leaves.findIndex(leaf => leaf.id === selected);
    if (chosen >= 0) order.push(order.splice(chosen, 1)[0]);
    return order;
  }, [model, selected, banyan]);
  const selectedMemory = memoryById.get(selected);
  function exitZoom(){
    setZoomedTree(undefined);
    zoomButton.current?.focus({preventScroll:true});
  }
  const camera=useCanopyZoom(specimen,zoomed,paused,selected,
    focus?.reveal || focus?.grow ? focus : openedInPlace===selected ? null : selectedMemory??null,exitZoom);
  const cherry = species === 'cherry';
  const art = banyan?.art;
  const mature=art?.name==='old-wood';
  const height = cherry ? 560 : 155 + 428 * model.size;
  const width = cherry ? 840 : Math.min(840,548 + 292 * model.size);
  const top = cherry ? 0 : 565 - height;
  const artStage = count ? count === 1 ? 'sprout' : 'tree' : planted ? 'seed' : 'empty';
  const woodTransform = 'translate(' + gardenMiddle + ' ' + gardenBaseline + ') scale(' + model.size +
    ') translate(' + -gardenMiddle + ' ' + -gardenBaseline + ')';
  const wash = (suffix: string) => 'url(#' + id + suffix + ')';

  // Keep the original tree mounted, including its zoom, pan and leaf focus.
  // Native memory dialogs can still open above the expanded scene.
  useLayoutEffect(()=>{
    const scene=frame.current;
    if(!immersive){
      if(restoreFocus.current)fullButton.current?.focus({preventScroll:true});
      restoreFocus.current=false;
      return;
    }
    if(!scene)return;
    restoreFocus.current=true;
    const restore:HTMLElement[]=[];
    let child:HTMLElement=scene;
    while(child.parentElement){
      for(const sibling of child.parentElement.children){
        if(sibling!==child && sibling instanceof HTMLElement && !sibling.inert && !sibling.matches('dialog,script,style,link')){
          sibling.inert=true;
          restore.push(sibling);
        }
      }
      child=child.parentElement;
      if(child===document.body)break;
    }
    fullButton.current?.focus({preventScroll:true});
    return ()=>{
      for(const sibling of restore)sibling.inert=false;
    };
  },[immersive]);

  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener('change', sync);

    return () => query.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const node = frame.current;
    if (!node) return;
    let intersects = true;
    const sync = () => setVisible(intersects && !document.hidden);
    // Keep the scene warm just outside the viewport. Changing the play state
    // at the edge interrupts scrolling as the full canopy is composited.
    const observer = typeof IntersectionObserver === 'undefined' ? null :
      new IntersectionObserver(([entry]) => { intersects = entry.isIntersecting; sync(); },
        {rootMargin:'100% 0px'});
    if (observer) observer.observe(node);
    else sync();
    document.addEventListener('visibilitychange', sync);
    return () => { observer?.disconnect(); document.removeEventListener('visibilitychange', sync); };
  }, []);

  const canGrow = useEffectEvent(() => !paused && !matchMedia('(prefers-reduced-motion: reduce)').matches);
  useLayoutEffect(() => {
    setGrowth(null);
    if (!focus?.grow) return;
    const pane = specimen.current;
    if (pane) {
      const box = pane.getBoundingClientRect();
      if (box.top < 64 || box.bottom > window.innerHeight) pane.scrollIntoView({block:'center',behavior:'instant'});
    }
    if (!canGrow()) return;
    setGrowth({ id: focus.id, key: ++serial.current });
    const timer = window.setTimeout(() => setGrowth(null), focus.id === 'seed' ? 1840 : arrivalMs+80);
    return () => window.clearTimeout(timer);
  }, [focus]);

  // Move the meadow and the tree together. In close-up the existing zoom
  // controller already centres the saved leaf and preserves the user's scale.
  useLayoutEffect(() => {
    const layer = sceneLayer.current;
    if (!layer || !growth || paused || zoomed || growth.id === 'seed') return;
    const node = leafNodes.current.get(growth.id);
    const leaf = node?.querySelector('.mt-leaf-pigment');
    if (!leaf || !node) return;
    const bounds = layer.getBoundingClientRect();
    const target = leaf.getBoundingClientRect();
    if (!bounds.width || !target.width) return;
    // Use the final branch position, even during the trunk's sprout animation
    // at a growth milestone. A dense leaf's hit area can be much smaller than its art.
    const blade = banyan?.leaves[Number(node.dataset.index)];
    const matrix = node.ownerSVGElement?.getScreenCTM();
    let cx=target.left+target.width/2,cy=target.top+target.height/2;
    let length=Math.max(target.width,target.height);
    if(blade && matrix){
      const angle=blade.angle*Math.PI/180;
      const point=new DOMPoint(blade.x+18*blade.size*Math.cos(angle),blade.y+18*blade.size*Math.sin(angle)).matrixTransform(matrix);
      cx=point.x;
      cy=point.y;
      length=48*blade.size*Math.hypot(matrix.a,matrix.b);
    }
    const scale = Math.max(1.46, Math.min(3.25, 78 / length));
    // Limit the pan at the outermost branches so the painting fills the frame.
    const offset = (point:number, size:number) =>
      Math.max(size * (1 - scale), Math.min(0, size / 2 - point * scale));
    const x = offset(cx-bounds.left, bounds.width);
    const y = offset(cy-bounds.top, bounds.height);
    const nearby = 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')';
    const ease = 'cubic-bezier(.38,0,.24,1)';
    const flight = layer.animate([
      {transform:'none', offset:0, easing:ease},
      {transform:nearby, offset:.29},
      {transform:nearby, offset:.69, easing:ease},
      {transform:'none', offset:1},
    ], {id:'mt-leaf-arrival', duration:arrivalMs});
    return () => flight.cancel();
  }, [growth, paused, zoomed, banyan]);

  useEffect(() => {
    if (paused) setGrowth(null);
  }, [paused]);

  useEffect(() => {
    if (focus?.reveal) leafNodes.current.get(focus.id)?.focus({ preventScroll: true });
  }, [focus]);

  function openLeaf(index:number) {
    const leaf=model.leaves[index];
    const opener=leafNodes.current.get(leaf.id);
    if (!opener) return;
    const rect=opener.getBoundingClientRect();
    opener.focus({preventScroll:true});
    if (zoomed) setOpenedInPlace(leaf.id);
    onChoose(leaf.id,{opener,x:rect.left+rect.width/2,y:rect.top+rect.height/2,
      size:Math.max(rect.width,rect.height),angle:leaf.angle,palette:cherry?leaf.palette:leaf.palette%8});
  }

  function clickedIndex(target:EventTarget) {
    if (!(target instanceof Element)) return;
    const index=target.closest('[data-index]')?.getAttribute('data-index');
    if (index!=null) return Number(index);
  }

  function keyOnLeaf(event: KeyboardEvent<SVGElement>, index: number) {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      openLeaf(index);
      return;
    }
    const byKey: Record<string, number> = {
      ArrowLeft: index - 1, ArrowUp: index - 1, ArrowRight: index + 1, ArrowDown: index + 1,
      Home: 0, End: count - 1,
    };
    const next = byKey[event.key];
    if (next === undefined) return;
    event.preventDefault();
    leafNodes.current.get(model.leaves[(next + count) % count].id)?.focus();
  }

  return (
    <div className="mt-stage" ref={frame} data-stage={artStage} data-motion={!paused && visible} data-scenery={scenery} data-cherry={cherry} data-mature={mature} data-dense={cherry && (preview || count>=800)} data-season={activeSeason(settings,today)} data-zoomed={zoomed}
      data-immersive={immersive} data-reveal={focus?.reveal} role={immersive?'dialog':undefined} aria-modal={immersive||undefined}
      aria-label={immersive?'Full screen Memory Tree':undefined}
      onKeyDown={event=>{
        camera.onKeyDown(event);
        if(!event.defaultPrevented && immersive && event.key==='Escape')setImmersive(false);
      }}>
      <div className="mt-meadow">
      <div ref={sceneLayer} className="mt-scene-layer" style={{'--mt-arrival':arrivalMs+'ms'} as CSSProperties}>
      <div className="mt-valley" aria-hidden="true">
        <i/><i/><i/>
        <MeadowEdge/><MeadowEdge right/>
      </div>
      <div className="mt-specimen" ref={specimen} data-zoomed={zoomed} tabIndex={zoomed ? 0 : undefined}
        role={zoomed ? 'region' : undefined} aria-label={zoomed ? 'Zoomed tree. Scroll to explore the canopy.' : undefined}
        aria-description={zoomed?'Drag to pan. Use the wheel, pinch, or plus and minus to zoom. Escape shows the whole tree.':undefined}>
        <svg className="mt-painting" preserveAspectRatio="xMidYMax meet" viewBox={(840 - width) / 2 + ' ' + top + ' ' + width + ' ' + height}
          data-sprouting={cherry && !!growth && [1,5,15,121].includes(count)}
          width={width} height={height} role="group" aria-label={preview ? 'A spreading banyan with a full green canopy' : count ? 'Illustrated Memory Tree' : 'A seed resting in the earth'}>
          <defs>
            <radialGradient id={id+'soil'}>
              <stop stopColor="#432812" stopOpacity=".61"/>
              <stop offset=".61" stopColor="#563716" stopOpacity=".3"/>
              <stop offset="1" stopColor="#846441" stopOpacity="0"/>
            </radialGradient>
            <linearGradient id={id+'wood'} x1="0%" y1="44%" x2="100%" y2="35%">
              <stop stopColor="#775137"/><stop offset=".24" stopColor="#ad8052"/>
              <stop offset=".43" stopColor="#93704c"/><stop offset=".61" stopColor="#654a35"/>
              <stop offset=".83" stopColor="#4e3a2c"/><stop offset="1" stopColor="#75614a"/>
            </linearGradient>
            {art && preview && Array.from({length:10},(_,i)=>
              <image key={i} id={id+'blade'+i} href={'/memory-tree/blade-'+i+'.webp'}
                x="0" y="-18.87" width="48" height="32.93" preserveAspectRatio="none"/>
            )}
            {art && art.limbs.length>0 && [4,5,6,7,8,9].map(i=>
              <image key={'shade'+i} className="mt-shade-blade" id={id+'shade'+i} href={'/memory-tree/blade-'+i+'.webp'}
                x="0" y="-18.87" width="48" height="32.93" preserveAspectRatio="none"/>
            )}
            {!art && tones.flatMap((tone, index) => [-1,0,1].map(light => {
              const color = tone.map((channel,i) => channel + light*[17,14,7][i]);
              const key = 'leaf'+index+'-'+light;
              return <linearGradient key={key} id={id+key} x1="0%" y1="5%" x2="82%" y2="100%">
                <stop stopColor={tint(color, 243, .41)} stopOpacity=".86"/>
                <stop offset=".34" stopColor={pigment(color)}/>
                <stop offset=".72" stopColor={tint(color, 49, .23)} stopOpacity=".96"/>
                <stop offset="1" stopColor={tint(color, 240, .24)} stopOpacity=".91"/>
              </linearGradient>;
            }))}
            {zoomed && !cherry && [blades[species]].map((blade,index) => (
              <g key={index} id={id+'close-leaf'+index}>
                <path className="mt-leaf-pigment" d={blade}/>
                <path d={washes[species]} fill="#fff6ce" opacity=".31"/>
                <path d={veins} className="mt-leaf-veins" fill="none"/>
              </g>
            ))}
            <g id={id+'flower'}>
              <path d="M0-2C-7-9-1-13 3-8C6-13 11-8 6-3C14-3 13 3 6 3C9 11 1 11 1 5C-5 11-10 5-4 1C-11-2-7-7 0-2Z" fill="#fff3df" stroke="#b98d73" strokeWidth=".65"/>
              <circle r="2.3" fill="#b3825d"/><circle cx="1.8" cy="-1.9" r=".65" fill="#f3d29a"/>
            </g>
            <clipPath id={id+'bark-edge'}>
              {count > 3 && <path d={root}/>}
              {model.trunk.map(d => <path key={d} d={d}/>)}
              {model.boughs.map(d => <path key={d} d={d}/>)}
            </clipPath>
            <filter id={id+'paper-grain'} x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency=".54" numOctaves="3" seed="4" stitchTiles="stitch"/>
              <feColorMatrix type="saturate" values="0"/>
            </filter>
          </defs>

          {art && banyan ? <g aria-hidden="true" className="mt-cherry-art">
            <ellipse cx="421" cy="515" rx={art.width*.48} ry="22" fill={wash('soil')}/>
            <Canopy model={banyan} id={id} preview={!!preview} autumn={activeSeason(settings,today)==='autumn'}/>
          </g> : <g aria-hidden="true">
            <ellipse cx="418" cy="512" rx={count > 4 ? 208 : 130} ry={count ? 27 : 22} fill={wash('soil')}/>
            <path d="M303 515C337 509 358 517 377 512C398 506 412 507 437 510C466 505 503 518 538 513M330 522C366 525 383 519 414 520M462 520C479 521 501 525 524 520"
              fill="none" stroke="#b3a274" opacity=".42" strokeLinecap="round" strokeWidth="1.4"/>
            <path d="M353 515q8-5 16-4m26 10 9-2m33-6 12-2m36 8q13-3 20-1m-99 7 8-1"
              fill="none" stroke="#887457" opacity=".39" strokeLinecap="round" strokeWidth="1.2"/>
            <path d="M385 512l-5-8m5 8 5-6m79 11 5-7m-5 7-2-6m-94 3-4-3"
              fill="none" stroke="#9a9b6a" opacity=".68" strokeLinecap="round" strokeWidth="1.2"/>
          </g>}

          {!count && planted && (
            <g className="mt-ink-seed" aria-hidden="true" transform="translate(420 514)">
              <g key={growth?.id === 'seed' ? growth.key : 'seed'} data-growing={growth?.id === 'seed'}>
                <image href="/memory-tree/seedling.webp" x="-92" y="-81" width="184" height="92"/>
              </g>
            </g>
          )}

          {!!count && <g key={art?.name} className="mt-growth-shape" transform={art ? undefined : woodTransform}
            onClick={banyan?event=>{const index=clickedIndex(event.target);if(index!==undefined)openLeaf(index);}:undefined}
            onKeyDown={banyan?event=>{const index=clickedIndex(event.target);if(index!==undefined)keyOnLeaf(event,index);}:undefined}>
            {!art && <g className="mt-ink-wood" aria-hidden="true" data-sprouting={count === 1 && growth?.id === selected}>
              {count > 3 && <path d={root} fill={wash('wood')} opacity=".91"/>}
              {model.boughs.map((d, index) => <path key={index} d={d} fill={wash('wood')} opacity=".92"/>)}
              {model.trunk.map((d, index) => <path key={index} d={d} fill={wash('wood')}/>)}
              <g clipPath={wash('bark-edge')}>
                {model.bark.map(({path,width,light}, index) => (
                  <path key={index} d={path} fill="none" stroke={light ? '#e4bc85' : '#3b271e'} strokeWidth={width} opacity=".62"/>
                ))}
                {count > 3 && rootGrain.map(d => (
                  <path key={d} d={d} fill="none" stroke="#d7ad7f" strokeWidth="1.25" opacity=".52"/>
                ))}
                <rect x="85" y="37" width="675" height="499" filter={wash('paper-grain')} opacity=".17" className="mt-paper-grain"/>
              </g>
              <g fill="#866b4e" opacity=".79">
                {model.sprays.map((path,index) => <path key={index} d={path}/>)}
              </g>
              <g fill="none" stroke="#967953" strokeLinecap="round" opacity=".78">
                {model.twigs.map(({path,width},index) => <path key={index} d={path} strokeWidth={width} opacity=".66"/>)}
                <path d={model.leaves.map(leaf=>leaf.stem).join('')} strokeWidth={count > 150 ? '.42' : '1.05'} opacity={count > 150 ? '.58' : '1'}/>
              </g>
            </g>}
            {banyan ? <Crown model={banyan} nodes={leafNodes} memories={memoryById}
              selected={selected} matches={matches} growth={growth}/> : paintOrder.map(({ leaf,index }) => {
              const memory = memoryById.get(leaf.id)!;
              const isSelected = selected === leaf.id;
              const activeGrowth = growth?.id === leaf.id;
              const sways = count >= 5 && leaf.slot % Math.max(6,Math.ceil(count / 8)) === 0;
              const detailed = count <= 360 || isSelected || (zoomed && leaf.flower);
              const blade = blades[species];
              const exposure = Math.sin(leaf.x*.036+leaf.y*.018)*.51 + Math.cos(leaf.y*.053)*.31 + (220-leaf.y)/370;
              const light = exposure > .32 ? 1 : exposure < -.26 ? -1 : 0;
              const leafFill = wash('leaf'+leaf.palette+'-'+light);
              const bindLeaf = (node: SVGElement | null) => {
                if (node) leafNodes.current.set(leaf.id, node);
                else leafNodes.current.delete(leaf.id);
              };
              const interaction = {
                ref: bindLeaf,
                role: 'button',
                'data-memory-id': leaf.id,
                'data-slot': leaf.slot,
                'data-muted': Boolean(matches && !matches.has(leaf.id)),
                'aria-label': memory.title + ', ' + displayDay(memory.date) + (memory.milestone ? ', milestone' : ''),
                'aria-pressed': isSelected,
                tabIndex: isSelected || (!selectedMemory && index === 0) ? 0 : -1,
                transform: 'translate(' + leaf.x + ' ' + leaf.y + ') rotate(' + leaf.angle + ') scale(' + leaf.size + ')' +
                  (art ? '' : ' translate(' + -leafCenter + ' 0)'),
                'aria-haspopup': 'dialog' as const,
                onClick: () => openLeaf(index),
                onKeyDown: (event: KeyboardEvent<SVGElement>) => keyOnLeaf(event,index),
              };
              if (!detailed && !activeGrowth) {
                if (zoomed) return <use key={leaf.id} {...interaction} className="mt-ink-leaf mt-compact-leaf"
                  href={'#'+id+'close-leaf0'} fill={leafFill}/>;
                return <path key={leaf.id} {...interaction} className="mt-ink-leaf mt-leaf-pigment mt-compact-leaf"
                  d={blade} fill={leafFill}/>;
              }
              return (
                <g key={leaf.id} {...interaction} className="mt-ink-leaf">
                  <title>{memory.title}</title>
                  <g className="mt-ink-leaf-pose" key={activeGrowth ? growth.key : 'leaf'} data-growing={activeGrowth}>
                    <g className={sways ? 'mt-ink-sway' : undefined} style={{ '--mt-drift': (leaf.wash * -8) + 's' } as CSSProperties}>
                      <path className="mt-leaf-halo" d={blade}/>
                      <path className="mt-leaf-pigment" d={blade} fill={leafFill}/>
                      {detailed && <>
                        <path className="mt-leaf-wash" d={washes[species]} fill="#fff6ce" opacity={.18 + leaf.wash * .24}/>
                        <path d={veins}
                          className="mt-leaf-veins" fill="none" aria-hidden="true"/>
                      </>}
                    </g>
                  </g>
                  {leaf.flower && (count < 190 || zoomed || isSelected) && <use href={'#'+id+'flower'} transform="translate(15 -8) scale(.72)" className="mt-leaf-flower" aria-hidden="true"/>}
                </g>
              );
            })}
          </g>}
        </svg>
        {banyan&&!zoomed&&banyan.leaves.length>=24&&<FallingLeaves model={banyan}/>}
      </div>
      {mature&&!preview&&!growth&&<LeafLift key={String(zoomed)}/>}
      </div>
      {zoomed && <div className="mt-zoom-controls" role="group" aria-label="Canopy zoom">
        <button type="button" aria-label="Zoom out" onClick={e=>camera.adjust(1/1.35,e.currentTarget)}>−</button>
        <button type="button" onClick={()=>{camera.rememberView();exitZoom();}}>Fit tree</button>
        <button type="button" aria-label="Zoom in" onClick={e=>camera.adjust(1.35,e.currentTarget)}>+</button>
      </div>}
      {planted && !count && <div className="mt-first-leaf">
        <h2>A seed is waiting.</h2>
        <p>Add your first memory to grow a leaf.</p>
      </div>}
      </div>
      <div className="mt-scene-bar">
      {count > 0 && !immersive && (
        <div className="mt-stage-caption">
          <p>{cherry ? banyanStage(count) : stage(count)} <span aria-hidden="true">·</span> {speciesNames[species]}</p>
          {selectedMemory && focus ? <button className="mt-selected-leaf" onClick={event=>onRead(event.currentTarget)}>
            <span>{selectedMemory.title}</span><TreeIcon name="expand" size={15}/>
          </button> : <span>{zoomed?'Drag to explore. Choose a leaf to read.':'Choose a leaf to read a memory.'}</span>}
        </div>
      )}
      <div className="mt-growth-actions">
          {growth && <button className="mt-link" onClick={() => setGrowth(null)}>Skip growth</button>}
          {count > 0 && <button ref={zoomButton} type="button" aria-pressed={zoomed} aria-label="Zoom canopy" title={zoomed?'Fit tree':'Zoom canopy'}
            onClick={() => {camera.rememberView();setGrowth(null);setOpenedInPlace('');setZoomedTree(zoomed ? undefined : tree.id);}}>
            <TreeIcon name="zoom"/><span>Zoom canopy</span>
          </button>}
          {!immersive && <button type="button" onClick={toggleScenery} aria-label={scenery?'Hide background':'Show background'}>
            <TreeIcon name="landscape"/><span>{scenery ? 'Hide background' : 'Show background'}</span>
          </button>}
          {!immersive && !reduced && <button onClick={onPause} aria-label={settings.paused?'Resume motion':'Pause motion'}>
            <TreeIcon name={settings.paused?'play':'pause'}/><span>{settings.paused ? 'Resume motion' : 'Pause motion'}</span>
          </button>}
          {(count>0||immersive) && <button type="button" ref={fullButton} aria-label={immersive?'Exit full screen':'Full screen'}
            title={immersive?'Exit full screen':'Full screen'}
            onClick={()=>{setGrowth(null);setImmersive(!immersive);}}>
            <TreeIcon name={immersive?'shrink':'expand'}/><span>{immersive?'Exit full screen':'Full screen'}</span>
          </button>}
        </div>
      </div>
    </div>
  );
}
