'use client';
/* Personal images stay local. */
/* eslint-disable @next/next/no-img-element */
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type CSSProperties } from 'react';
import { StationeryDialog } from '@/components/stationery-dialog';
import { movieTypes, readClip } from '@/lib/book-clips';
import { VoicePlayer } from './voice-memory';
import { PlayerPicker } from './player-picker';
import { SoundTools } from './sound-tools';
import { nextDeskPage } from '@/lib/bookmaking';
import { songStyle, type SongPlayer, fonts, blankPage, LIMITS, newElement, uid, classicStickers, shapeNames, validateBook, type BookElement, type BookPage, type DrawingStroke, type ElementKind, type MemoryBookDocument } from '@/lib/memory-books';
import { exportBook, readPhoto } from '@/lib/memory-book-storage';
import { constrain, outside, resizeObject, dragGuides, rotationAngle, alignObjects, transformSelection, strokeHit, pullTape } from '@/lib/studio-geometry';
import { copyObjects, insertPhoto, moveObjects, placeNewObject, placeSound, playerPatch, soundSize, pruneVoiceAssets, setVoiceAsset, surpriseElement, voiceElement } from '@/lib/studio-document';
import { surpriseKinds, surpriseNames, type SurpriseKind } from '@/lib/book-surprises';
import { StudioHistory } from '@/lib/studio-history';
import { clonePage, editText, templateNames, templatePage, textStyles } from '@/lib/studio-content';
import { ElementContent, elementStyle, PageContent } from './page-content';
import { CreativeGraphic, PaperBackground, strokePath } from './creative-objects';
import { PagePaperSettings, StudioInspector } from './studio-inspector';
import { profileBook } from '@/lib/book-perf';
import { StudioBookSettings } from './studio-settings';
import { BookSurface } from './cover-renderer';
import { Flyleaf } from './flyleaf';
import { SelectionTools } from './selection-tools';
import { cancelStamp, stampDate } from '@/lib/stationery';
import { material, settle, TapeGrip } from './stationery-motion';
import motion from './stationery-motion.module.css';
import { Decorations, UploadArt, StudioDock, pageLabels, pageTools } from './studio-tools';
import desk from './study/study.module.css';
import s from './studio.module.css';
import shared from './memory-books.module.css';

type Tool = 'pages' | 'writing' | 'media' | 'photos' | 'surprises' | 'decorations' | 'draw' | 'paper' | 'templates' | 'layers' | 'book' | 'pan';
// Retain the edit session across preview and gift wrapping.
export type StudioSession = {
  pageId:string; history:StudioHistory; selectedIds:string[]; tool:Tool;
  collection:boolean; properties:boolean; film:boolean; zoom:number;
};
type PhotoTarget = { page: string; object: string; hidden?: { type: SurpriseKind; itemId?: string } };
type Gesture = { snap: ReturnType<typeof dragGuides>; active: boolean; originals: BookElement[]; next: BookElement[]; x: number; y: number; rect: DOMRect; mode: string; pageId: string; nodes: Map<string, HTMLElement>; frames: number[]; previous: number };
const tools: [Tool, string, string][] = [
  ['writing', 'T', 'Writing'], ['photos', '▧', 'Photographs'], ['media', '♫', 'Media'], ['decorations', '❧', 'Stationery'],
  ['draw', '〰', 'Drawing'], ['paper', '▱', 'Paper'], ['surprises', '✉', 'Little Surprises'],
  ['templates', '▤', 'Templates'], ['layers', '▰', 'Layers'], ['book', '⌑', 'Book settings'], ['pan', '✥', 'Hand'],
];
const handles = ['nw','n','ne','e','se','s','sw','w'];
export function BookStudio({ inRoom = false, resume, book, onChange, status, onRead, onDone, onError, onCover, onGift, cloud, deskMode = false, surfaceMode = false }: {
  inRoom?: boolean; cloud: boolean; deskMode?: boolean; surfaceMode?: boolean; book: MemoryBookDocument; onChange: (book: MemoryBookDocument) => void; status: string; resume?:StudioSession; onRead: (pageIndex:number, session:StudioSession) => void; onDone: () => void; onError: (message: string) => void;
  onCover?: () => void; onGift?: (state:StudioSession) => void;
}) {
  const [samples]=useState(()=>templateNames.map(name=>templatePage(name,'')));
  const editingKey = 'dt-editing:' + book.id;
  const [pageId, setPageId] = useState(() => {
    if(resume) return resume.pageId;
    if (!surfaceMode) {
      try {
        const last = localStorage.getItem(editingKey);
        if (last && book.pages.some(page => page.id === last)) return last;
      } catch { /* Page position is optional when storage is unavailable. */ }
    }
    return book.pages[0].id;
  }), [selectedIds, setSelectedIds] = useState<string[]>(resume?.selectedIds ?? []);
  const [tool, setTool] = useState<Tool>(resume?.tool ?? (surfaceMode?'writing':'decorations'));
  const [collection, setCollection] = useState(resume?.collection ?? true);
  const [properties, setProperties] = useState(resume?.properties ?? surfaceMode);
  const [single,setSingle]=useState(surfaceMode);
  const [stationerySet,setStationerySet]=useState('The Post Office');
  const artInput=useRef<HTMLInputElement>(null);
  const uploadArt=()=>artInput.current?.click();
  const landing=useRef<string | null>(null);
  const options=useRef<HTMLDetailsElement>(null);
  const [zoom, setZoom] = useState(resume?.zoom ?? 1), [grid, setGrid] = useState(false), [safe, setSafe] = useState(false), [gutter, setGutter] = useState(false), [snap, setSnap] = useState(true), [bleed, setBleed] = useState(true);
  const [layoutName, setLayoutName] = useState<string | null>(null);
  const [fitWidth, setFitWidth] = useState(400);
  const [readyMs, setReadyMs] = useState<number>();
  const mountedAt = useRef<number>(undefined);
  const [search, setSearch] = useState(''), [category, setCategory] = useState('all'), [inline, setInline] = useState<string | null>(null), [overflow, setOverflow] = useState(false);
  const [historyTick, setHistoryTick] = useState(0), [uploading, setUploading] = useState(false);
  const [groupScale, setGroupScale] = useState(100), [groupAngle, setGroupAngle] = useState(0);
  const [multiSelect, setMultiSelect] = useState(false);
  const [clipboardCount, setClipboardCount] = useState(0);
  const [drawTool, setDrawTool] = useState<DrawingStroke['tool'] | 'eraser'>('pen'), [drawColor, setDrawColor] = useState('#643e4a'), [drawWidth, setDrawWidth] = useState(.5), [drawOpacity, setDrawOpacity] = useState(1);
  const latest = useRef(book); latest.current = book;
  const history = useRef(resume?.history ?? new StudioHistory()), clipboard = useRef<BookElement[]>([]), photoInput = useRef<HTMLInputElement>(null), replaceTarget = useRef<PhotoTarget | null>(null);
  const clipboardClips = useRef<MemoryBookDocument['clips']>(undefined);
  const [preparingClip,setPreparingClip]=useState(false);
  const movieInput=useRef<HTMLInputElement>(null);
  const [nextPlayer, setNextPlayer] = useState<SongPlayer>('vinyl');
  const [film, setFilm] = useState(resume?.film ?? false);
  const clipboardVoice = useRef<MemoryBookDocument['voiceAssets']>(undefined);
  const canvas = useRef<HTMLDivElement>(null), viewport = useRef<HTMLDivElement>(null), draft = useRef<SVGPathElement>(null), guides = useRef<HTMLDivElement>(null);
  const frame = useRef(0), gesture = useRef<Gesture | null>(null), drawing = useRef<DrawingStroke | null>(null), erased = useRef(new Set<string>()), layerDrag = useRef('');
  const pan = useRef<{ x: number; y: number; left: number; top: number } | null>(null), pointers = useRef(new Map<number, { x: number; y: number }>()), pinch = useRef<{ distance: number; zoom: number } | null>(null);
  const page = book.pages.find(p => p.id === pageId) || book.pages[0], pageIndex = book.pages.indexOf(page);
  const activePage = useRef(page.id);
  activePage.current = page.id;
  // Even-numbered leaves are on the left, with the flyleaf opposite page one.
  const left = pageIndex%2===1;
  const facingIndex = pageIndex+(left?1:-1);
  const facing = book.pages[facingIndex];
  const pageTool = pageTools.find(value=>value===tool);
  const activeDock = pageTool?'pages':tool==='surprises'?'media':tool;
  function closeDrawer(){
    setProperties(false);
    setCollection(false);
    if(tool==='draw'||tool==='pan') setTool('layers');
  }
  function chooseTool(next:Tool) {
    if(collection && (tool===next || next===activeDock)){closeDrawer();return;}
    setTool(next);setProperties(false);setCollection(true);setSearch('');
    if (next==='media') setFilm(false);
    if(next==='draw'||next==='pan')setSelectedIds([]);
  }
  function inspect(){
    setCollection(false);setProperties(true);
    if(tool==='draw'||tool==='pan')setTool('layers');
  }
  function turn(direction:number){
    const first=left?pageIndex:pageIndex-1;
    const target=single?pageIndex+direction:Math.max(0,first+2*direction);
    if(book.pages[target])go(book.pages[target].id);
  }
  function prepareDecoration(item:Partial<BookElement>,destination:BookPage) {
    if(item.sticker!=='dated-postmark')return item;
    const labels=destination.elements.filter(entry=>entry.kind==='polaroid').map(entry=>entry.dateLabel);
    return {...item,dateLabel:stampDate([...labels,book.cover.design?.date])};
  }
  function dropDecoration(item:Partial<BookElement>,x:number,y:number) {
    const leaf=document.elementFromPoint(x,y)?.closest<HTMLElement>('[data-leaf]');
    const dest=book.pages.find(p=>p.id===leaf?.dataset.leaf);
    if(!leaf||!dest||!viewport.current?.contains(leaf))return;
    if(dest.elements.length>=LIMITS.elements){onError('This page is full. Choose another page.');return;}
    const rect=leaf.getBoundingClientRect();
    const element={...newElement(item.kind ?? 'sticker'),...prepareDecoration(item,dest)};
    element.x=constrain((x-rect.left)/rect.width*100-element.width/2,0,100-element.width);
    element.y=constrain((y-rect.top)/rect.height*100-element.height/2,0,100-element.height);
    landing.current=element.id;
    changePage({...dest,elements:[...dest.elements,element]});
    go(dest.id);
    setSelectedIds([element.id]);
  }
  function writeHere(event:PointerEvent<HTMLDivElement>){
    if(surfaceMode || tool!=='writing' || !collection || selectedIds.length || inline ||
      event.button!==0 || pointers.current.size>1 || page.elements.length>=LIMITS.elements)return;
    event.preventDefault();
    const rect=event.currentTarget.getBoundingClientRect();
    const x=constrain((event.clientX-rect.left)/rect.width*100,3,72);
    const y=constrain((event.clientY-rect.top)/rect.height*100,3,78);
    const line:BookElement={...newElement('text'),text:'',x,y,width:Math.min(64,97-x),height:Math.min(33,97-y),fontSize:4.8,font:'hand',lineHeight:1.18};
    changePage({...page,elements:[...page.elements,line]});
    setSelectedIds([line.id]);setInline(line.id);
  }
  useEffect(() => {
    if (!surfaceMode) {
      try { localStorage.setItem(editingKey, page.id); } catch { /* Editing still works. */ }
    }
  }, [editingKey, page.id, surfaceMode]);
  const selected = page.elements.filter(e => selectedIds.includes(e.id)), e = selected.length === 1 ? selected[0] : undefined;
  const song = e?.clipId && book.clips?.[e.clipId]?.startsWith('data:audio/') ? e : undefined;
  const player = song ? songStyle(song) : nextPlayer;
  useLayoutEffect(()=>{
    if(!landing.current)return;
    const node=canvas.current?.querySelector<HTMLElement>('[data-object="'+landing.current+'"]');
    landing.current=null;
    if(node)settle(node);
  },[page]);
  const locked = selected.length === 0 || selected.every(v => v.locked), size = { width: book.widthMm, height: book.heightMm };
  useLayoutEffect(() => {
    if (!profileBook()) return;
    mountedAt.current ??= performance.now();
    const frame = requestAnimationFrame(() => setReadyMs(performance.now() - mountedAt.current!));
    return () => cancelAnimationFrame(frame);
  }, []);
  useLayoutEffect(() => {
    const media = matchMedia('(max-width:900px)');
    const adapt = () => { setSingle(surfaceMode||media.matches); if (media.matches) { setCollection(false); setProperties(false); } };
    if(resume) setSingle(media.matches);
    else adapt();
    media.addEventListener('change', adapt); return () => media.removeEventListener('change', adapt);
  }, [surfaceMode,resume]);
  useLayoutEffect(() => {
    const node = viewport.current; if (!node) return;
    const fit = () => {
      const style = getComputedStyle(node);
      const width=node.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
      const height=node.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
      setFitWidth(Math.max(100,Math.min(surfaceMode?620:Infinity,width/(single?1:2),height*book.widthMm/book.heightMm)));
    };
    const observer = new ResizeObserver(fit); observer.observe(node); fit(); return () => observer.disconnect();
  }, [book.widthMm, book.heightMm,single,surfaceMode]);
  useEffect(() => {
    const node = viewport.current; if (!node) return;
    const wheel = (event: WheelEvent) => { if (event.ctrlKey || event.metaKey) { event.preventDefault(); setZoom(v => constrain(v * Math.exp(-event.deltaY * .003), .5, 3)); } };
    node.addEventListener('wheel', wheel, { passive: false }); return () => node.removeEventListener('wheel', wheel);
  }, []);

  function commit(next: MemoryBookDocument, key = '') {
    if (next === latest.current) return;
    if (!surfaceMode) next = pruneVoiceAssets(next);
    history.current.record(latest.current, next, key); latest.current = next; onChange(next); setHistoryTick(v => v + 1);
  }
  function changePage(next: BookPage, key = '') { const current = latest.current; commit({ ...current, pages: current.pages.map(p => p.id === next.id ? next : p) }, key ? `${next.id}:${key}` : ''); }
  function patch(patch: Partial<BookElement>, key = '') {
    if (!e || (e.locked && !Object.hasOwn(patch, 'locked'))) return;
    const next = { ...e, ...patch };
    if (e.aspectLocked && ((patch.width !== undefined) !== (patch.height !== undefined))) {
      if (patch.width !== undefined) next.height = constrain(e.height * next.width / e.width, 1, 200);
      else next.width = constrain(e.width * next.height / e.height, 1, 200);
    }
    changePage({ ...page, elements: page.elements.map(v => v.id === e.id ? next : v) }, key);
  }
  function applySelection(patch: Partial<BookElement>, includeLocked = false) { changePage({ ...page, elements: page.elements.map(v => selectedIds.includes(v.id) && (includeLocked || !v.locked) ? { ...v, ...patch } : v) }); }
  function session(): StudioSession {
    return {pageId:page.id,history:history.current,selectedIds,tool,collection,properties,film,zoom};
  }
  function restore(forward: boolean) {
    finish(true);
    const next = forward ? history.current.redo(latest.current) : history.current.undo(latest.current);
    if (!next) return;
    // Wrapping belongs to Gift Studio, outside the page editor's undo stack.
    latest.current = {...next,gift:latest.current.gift};
    onChange(latest.current);
    setInline(null);
    setHistoryTick(v => v + 1);
  }
  function addElement(kind: ElementKind, patch: Partial<BookElement> = {}) {
    if (page.elements.length >= LIMITS.elements) { onError('This page supports 100 objects. Add another page to keep creating.'); return; }
    const object = { ...newElement(kind), ...patch };
    const cancellation = object.sticker==='dated-postmark' && cancelStamp(object,page.elements);
    const element = cancellation || placeNewObject(object, page.elements);
    if(kind==='sticker')landing.current=element.id;
    changePage({ ...page, elements: [...page.elements, element] }); setSelectedIds([element.id]);
    if(surfaceMode) {
      if(single && matchMedia('(max-width:900px)').matches) setCollection(false);
      else setProperties(true);
    } else if(kind==='text'||kind==='note'||kind==='polaroid') inspect();
  }
  async function attachFilm(file: File) {
    setPreparingClip(true);
    try {
      const data=await readClip(file,true);
      if (!canvas.current) return;
      const current=latest.current;
      const dest=current.pages.find(p=>p.id===page.id);
      if (!dest || dest.elements.length>=LIMITS.elements) throw Error('Choose an available page with fewer than 100 objects.');
      const clipId=Object.keys(current.clips??{}).find(id=>current.clips?.[id]===data) ?? uid();
      const title=file.name.replace(/\.[^.]+$/,'').slice(0,100);
      // Reserve the lower half for a second memory, even in landscape books.
      const ratio=.72*current.widthMm/current.heightMm;
      const width=Math.min(70,44/ratio);
      const card=placeNewObject({...newElement('clip'),clipId,name:'Film',text:title,
        x:(100-width)/2,y:7,width,height:width*ratio,
        aspectLocked:true,film:{caption:'',start:0},
        background:'#efe1c6',color:'#602437',font:'serif'},dest.elements);
      const next={...current,clips:{...current.clips,[clipId]:data},
        pages:current.pages.map(p=>p!==dest?p:{...p,elements:[...p.elements,card]})};
      validateBook(next);
      commit(next);
      go(dest.id);
      setSelectedIds([card.id]);
      setCollection(false);
      setProperties(true);
    } catch (err) { if (canvas.current) onError((err as Error).message); }
    finally {setPreparingClip(false);}
  }
  function select(element: BookElement, additive = false) {
    const ids = page.elements.filter(v => v.id === element.id || (element.groupId && v.groupId === element.groupId)).map(v => v.id);
    const next = additive ? selectedIds.includes(element.id) ? selectedIds.filter(id => !ids.includes(id)) : [...new Set([...selectedIds, ...ids])] : ids;
    setSelectedIds(next); return next;
  }
  function paste(items = clipboard.current) {
    if (page.elements.length + items.length > LIMITS.elements) { onError('Pasting would exceed 100 objects on this page. Add a new page first.'); return; }
    if (!items.length) return;
    const copies = copyObjects(items);
    const nextPage = { ...page, elements: [...page.elements, ...copies] };
    const audio = copies.flatMap(element => {
      const id = element.voice?.assetId;
      return id && !book.voiceAssets?.[id] && clipboardVoice.current?.[id] ? [[id, clipboardVoice.current[id]] as const] : [];
    });
    const clips=copies.flatMap(({clipId})=>clipId && !book.clips?.[clipId] && clipboardClips.current?.[clipId]
      ? [[clipId,clipboardClips.current[clipId]] as const] : []);
    if (audio.length || clips.length) {
      const next = { ...book, clips:clips.length?{...book.clips,...Object.fromEntries(clips)}:book.clips, voiceAssets: { ...book.voiceAssets, ...Object.fromEntries(audio) },
        pages: book.pages.map(value => value.id === page.id ? nextPage : value) };
      try { validateBook(next); commit(next); }
      catch { onError('This book cannot fit another recording. Remove a recording or start a new book.'); return; }
    } else changePage(nextPage);
    setSelectedIds(copies.map(v => v.id));
  }
  function copySelection() { clipboard.current = selected; clipboardClips.current = book.clips; clipboardVoice.current = book.voiceAssets; setClipboardCount(selected.length); }
  function remove() { if (!locked) { changePage({ ...page, elements: page.elements.filter(v => !selectedIds.includes(v.id) || v.locked) }); setSelectedIds([]); } }
  function layer(where: number) {
    const items = [...page.elements], moving = items.filter(v => selectedIds.includes(v.id) && !v.locked);
    if (!moving.length) return;
    const rest = items.filter(v => !moving.includes(v));
    const first = items.indexOf(moving[0]), target = where === Infinity ? rest.length : where === -Infinity ? 0 : constrain(first + where, 0, rest.length);
    rest.splice(target, 0, ...moving); changePage({ ...page, elements: rest });
  }
  function group() { if (selected.length > 1 && !selected.some(v => v.locked)) applySelection({ groupId: uid() }); }
  function addPage(copy = false, content?: BookPage) { if(surfaceMode){onError("Cover surfaces are single canvases. Choose another surface in Cover Studio.");return;}
    const current = latest.current, source = current.pages.find(p => p.id === page.id) || current.pages[0];
    if (current.pages.length >= LIMITS.pages) { onError('This book supports 200 pages. Export a backup and start another volume.'); return; }
    const next = content || (copy ? clonePage(source) : book.bookmaking?.desk ? nextDeskPage(source) : blankPage(source.chapterId));
    const pages = [...current.pages]; pages.splice(pages.findIndex(p => p.id === source.id) + 1, 0, next); commit({ ...current, pages }); setPageId(next.id); setSelectedIds([]); setInline(null);
  }
  async function upload(files: File[], replacement = replaceTarget.current, droppedOn?:string, artwork=false) {
    replaceTarget.current = null; const destination = replacement?.page || droppedOn || page.id; setUploading(true);
    try {
      for (const file of replacement ? files.slice(0, 1) : files) {
        try {
          const data = await readPhoto(file);
          if (!canvas.current) return;
          const next = insertPhoto(latest.current, destination, data, file.name, replacement?.object, replacement?.hidden, artwork);
          commit(next);
          if (!surfaceMode && !replacement && activePage.current === destination) {
            const added = next.pages.find(p=>p.id===destination)?.elements.at(-1);
            if (added) setSelectedIds([added.id]);
          }
        }
        catch (error) { onError(error instanceof Error ? error.message : 'Unable to prepare this photograph.'); }
      }
    } finally { setUploading(false); }
  }
  function start(event: PointerEvent<HTMLElement>, element: BookElement, mode: string) {
    if (tool === 'draw' || tool === 'pan' || pointers.current.size > 1) return;
    event.stopPropagation();
    const additive = mode==='move' && (event.shiftKey || multiSelect);
    const ids = additive ? select(element, true) : selectedIds.includes(element.id) ? selectedIds : select(element);
    if (additive || element.locked || !canvas.current || inline) return;
    event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId);
    const originals = page.elements.filter(v => ids.includes(v.id) && !v.locked), nodes = new Map<string, HTMLElement>();
    canvas.current.querySelectorAll<HTMLElement>('[data-object]').forEach(node => { if (node.dataset.object) nodes.set(node.dataset.object, node); });
    const rect = canvas.current.getBoundingClientRect();
    const fixed = page.elements.filter(v=>!originals.includes(v));
    gesture.current = { originals, next: originals, x: event.clientX, y: event.clientY, rect,
      active:false, snap:dragGuides(originals,fixed,rect), mode, pageId: page.id, nodes, frames: [], previous: 0 };
  }
  function move(event: PointerEvent<HTMLElement>) {
    const g = gesture.current; if (!g) return;
    const dx = event.clientX - g.x, dy = event.clientY - g.y;
    if (!g.active) {
      if (Math.hypot(dx,dy)<(event.pointerType==='touch'?4:2)) return;
      g.active=true;
      g.originals.forEach(v=>g.nodes.get(v.id)?.setAttribute('data-drag',g.mode));
    }
    if (g.mode === 'move') {
      const enabled = snap && !event.altKey;
      const rawX = dx/g.rect.width*100, rawY = dy/g.rect.height*100;
      const x = enabled ? g.snap.x(rawX) : undefined, y = enabled ? g.snap.y(rawY) : undefined;
      const offsetX = x?.offset ?? rawX, offsetY = y?.offset ?? rawY;
      if (guides.current) {
        guides.current.style.setProperty('--guide-x', (x?.guide ?? -100)+'%');
        guides.current.style.setProperty('--guide-y', (y?.guide ?? -100)+'%');
      }
      g.next = g.originals.map(v => ({ ...v, x: constrain(v.x + offsetX, -100, 200), y: constrain(v.y + offsetY, -100, 200) }));
    } else if (g.mode === 'rotate') {
      g.next = g.originals.map(v => {
        const cx = g.rect.left + (v.x + v.width / 2) / 100 * g.rect.width, cy = g.rect.top + (v.y + v.height / 2) / 100 * g.rect.height;
        const a = v.rotation + (Math.atan2(event.clientY - cy, event.clientX - cx) - Math.atan2(g.y - cy, g.x - cx)) * 180 / Math.PI;
        const rotation = rotationAngle(a,snap && !event.altKey,event.shiftKey);
        g.nodes.get(v.id)?.setAttribute('data-angle',Math.round(rotation)+'°');
        return { ...v, rotation };
      });
    } else if (g.mode==='pull') {
      g.next=g.originals.map(v=>pullTape(v,dx,dy,g.rect));
    } else g.next = g.originals.map(v => resizeObject(v, dx, dy, g.mode, { width: g.rect.width, height: g.rect.height }, v.aspectLocked || event.shiftKey));
    cancelAnimationFrame(frame.current); frame.current = requestAnimationFrame(time => {
      if (g.previous) g.frames.push(time - g.previous); g.previous = time;
      g.next.forEach((v,i) => {
        const node = g.nodes.get(v.id);
        if (!node) return;
        if(g.mode==='move'){
          const x=(v.x-g.originals[i].x)*g.rect.width/100;
          const y=(v.y-g.originals[i].y)*g.rect.height/100;
          node.style.translate=x+'px '+y+'px';
        } else Object.assign(node.style, elementStyle(v));
      });
    });
  }
  function finish(cancel = false) {
    const g = gesture.current; if (!g) return;
    cancelAnimationFrame(frame.current); gesture.current = null;
    g.originals.forEach(v=>{
      const node=g.nodes.get(v.id);
      if(!node)return;
      node.style.removeProperty('translate');
      delete node.dataset.drag;
      delete node.dataset.angle;
      if(!cancel && g.active && (g.mode==='move'||g.mode==='pull'))settle(node,g.mode==='pull');
    });
    if (guides.current) { guides.current.style.setProperty('--guide-x', '-100%'); guides.current.style.setProperty('--guide-y', '-100%'); }
    if (cancel) { g.originals.forEach(v => { const node = g.nodes.get(v.id); if (node) Object.assign(node.style, elementStyle(v)); }); return; }
    const current = latest.current;
    if (g.next.some((v, i) => JSON.stringify(v) !== JSON.stringify(g.originals[i]))) commit({ ...current, pages: current.pages.map(p => p.id === g.pageId ? { ...p, elements: p.elements.map(v => g.next.find(n => n.id === v.id) || v) } : p) });
    if (profileBook() && canvas.current && g.frames.length) { const f = g.frames.sort((a,b)=>a-b); canvas.current.dataset.dragTiming = JSON.stringify({ frames: f.length, median: f[Math.floor(f.length / 2)], p95: f[Math.floor(f.length * .95)] }); }
  }
  const commands = useRef({ key: (_event: KeyboardEvent) => {} });
  commands.current.key = event => {
    if ((event.target as HTMLElement).closest('input,textarea,select,[contenteditable],dialog[open]')) return;
    const mod = event.ctrlKey || event.metaKey, key = event.key.toLowerCase();
    if (mod && ['z','y','c','v','d','a','g'].includes(key)) {
      event.preventDefault();
      if (key === 'z' || key === 'y') restore(event.shiftKey || key === 'y');
      if (key === 'c') copySelection();
      if (key === 'v') paste(); if (key === 'd') paste(selected);
      if (key === 'a') setSelectedIds(page.elements.filter(v => !v.hidden).map(v => v.id));
      if (key === 'g') { if (event.shiftKey) applySelection({ groupId: undefined }); else group(); }
    }
    if (key === 'escape') {
      if(gesture.current){finish(true);return;}
      finish(true);
      if(options.current?.open)options.current.open=false;
      else if(!surfaceMode && (properties||collection))closeDrawer();
      else setSelectedIds([]);
    }
    if (['delete','backspace'].includes(key)) { event.preventDefault(); remove(); }
    if (event.key.startsWith('Arrow') && selected.length && !(event.target as HTMLElement).closest('[data-panel]')) {
      event.preventDefault(); const n = event.shiftKey ? 2 : .2;
      const dx = event.key === 'ArrowLeft' ? -n : event.key === 'ArrowRight' ? n : 0, dy = event.key === 'ArrowUp' ? -n : event.key === 'ArrowDown' ? n : 0;
      changePage({ ...page, elements: page.elements.map(v => selectedIds.includes(v.id) && !v.locked ? { ...v, x: constrain(v.x + dx, -100, 200), y: constrain(v.y + dy, -100, 200) } : v) }, `nudge:${selectedIds.join()}`);
    }
  };
  useEffect(() => { const key = (event: KeyboardEvent) => commands.current.key(event); document.addEventListener('keydown', key); return () => { document.removeEventListener('keydown', key); cancelAnimationFrame(frame.current); }; }, []);
  useEffect(() => {
    const object = e && [...(canvas.current?.querySelectorAll<HTMLElement>('[data-object]') || [])].find(node => node.dataset.object === e.id);
    const node = e?.kind === 'text' && object?.querySelector<HTMLElement>('[data-writing]');
    if (!node) { setOverflow(false); return; }
    const check = () => setOverflow(node.scrollHeight > node.clientHeight + 2); const observer = new ResizeObserver(check); observer.observe(node); check(); return () => observer.disconnect();
  }, [e, zoom, inline]);
  function point(event: PointerEvent) { const rect = canvas.current!.getBoundingClientRect(); return [constrain((event.clientX - rect.left) / rect.width * 100, 0, 100), constrain((event.clientY - rect.top) / rect.height * 100, 0, 100), event.pressure || .5] as [number, number, number]; }
  function drawStart(event: PointerEvent<HTMLDivElement>) {
    if (tool !== 'draw' || pointers.current.size > 1) return;
    event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); setSelectedIds([]);
    drawing.current = { id: uid(), tool: drawTool === 'eraser' ? 'pen' : drawTool, color: drawColor, width: drawWidth, opacity: drawTool === 'highlighter' ? drawOpacity * .3 : drawOpacity, points: [point(event)] }; erased.current.clear(); drawMove(event);
  }
  function drawMove(event: PointerEvent<HTMLDivElement>) {
    const line = drawing.current; if (!line) return;
    const pt = point(event);
    if (drawTool === 'eraser') {
      page.elements.filter(v => v.kind === 'drawing' && !v.locked && !v.hidden).forEach(v => v.strokes?.forEach(stroke => {
        if (strokeHit(v,stroke,pt,size)) erased.current.add(JSON.stringify([v.id,stroke.id]));
      }));
    } else {
      if (line.points.length >= LIMITS.points) return;
      const previous = line.points[line.points.length-1]; if (Math.hypot(pt[0]-previous[0],pt[1]-previous[1]) > .12) line.points.push(pt);
      cancelAnimationFrame(frame.current); frame.current = requestAnimationFrame(() => { if (draft.current) draft.current.setAttribute('d', strokePath(line)); });
    }
  }
  function drawFinish(cancel = false) {
    const line = drawing.current; if (!line) return; drawing.current = null; cancelAnimationFrame(frame.current); draft.current?.setAttribute('d', '');
    if (cancel) return;
    if (drawTool === 'eraser') { changePage({ ...page, elements: page.elements.map(v => v.kind === 'drawing' && !v.locked ? { ...v, strokes: v.strokes?.filter(stroke => !erased.current.has(JSON.stringify([v.id,stroke.id]))) } : v) }); return; }
    const previous = [...page.elements].reverse().find(v => v.kind === 'drawing' && !v.locked && v.x === 0 && v.y === 0 && v.width === 100 && v.height === 100 && v.rotation === 0 && (v.strokes?.length || 0) < LIMITS.strokes);
    if (previous) changePage({ ...page, elements: page.elements.map(v => v.id === previous.id ? { ...v, strokes: [...(v.strokes || []), line] } : v) });
    else addElement('drawing', { x: 0, y: 0, width: 100, height: 100, rotation: 0, name: 'A personal drawing', strokes: [line], text: '' });
  }
  function touchDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'touch') pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 2) { finish(true); drawFinish(true); const [a,b] = [...pointers.current.values()]; pinch.current = { distance: Math.hypot(a.x-b.x,a.y-b.y), zoom }; event.stopPropagation(); event.currentTarget.setPointerCapture(event.pointerId); }
    else if (tool === 'pan') { event.stopPropagation(); event.currentTarget.setPointerCapture(event.pointerId); pan.current = { x: event.clientX, y: event.clientY, left: event.currentTarget.scrollLeft, top: event.currentTarget.scrollTop }; }
  }
  function touchMove(event: PointerEvent<HTMLDivElement>) {
    if (pointers.current.has(event.pointerId)) pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pinch.current && pointers.current.size === 2) { event.stopPropagation(); const [a,b] = [...pointers.current.values()]; setZoom(constrain(pinch.current.zoom * Math.hypot(a.x-b.x,a.y-b.y) / Math.max(1,pinch.current.distance), .5, 3)); }
    if (pan.current && viewport.current) { viewport.current.scrollLeft = pan.current.left + pan.current.x - event.clientX; viewport.current.scrollTop = pan.current.top + pan.current.y - event.clientY; }
  }
  function go(id: string) { finish(true); drawFinish(true); setPageId(id); setSelectedIds([]); setInline(null); }
  const matchingStickers = classicStickers.filter(v => v.includes(search.toLowerCase()) && (category === 'all' || ({ romance: ['heart','bow'], botanical: ['branch','rose','daisy'], stationery: ['tape','stamp','label','bookmark'], celebrations: ['stars'], travel: ['ticket','postmark'] }[category]?.includes(v))));
  const selectedSet = new Set(selectedIds);
  const zoomControls=<div className={s.canvasBar}><span>STUDIO <i> / </i> PAGE {pageIndex+1} <i>·</i> {cloud ? "My Space" : "This browser"}</span><div><button aria-label="Zoom out" onClick={()=>setZoom(v=>constrain(v-.25,.5,3))}>−</button><button onClick={()=>setZoom(1)}>Fit page</button><button aria-label="Zoom in" onClick={()=>setZoom(v=>constrain(v+.25,.5,3))}>＋</button><span>{Math.round(zoom*100)}%</span>{surfaceMode && <button aria-pressed={properties} onClick={()=>{if(matchMedia('(max-width:900px)').matches)setCollection(false);setProperties(v=>!v);}}>Properties</button>}</div></div>;
  const guideControls=<div className={s.viewOptions}>{([['Grid',grid,setGrid],['Safe area',safe,setSafe],['Gutter',gutter,setGutter],['Snapping',snap,setSnap],['Show bleed',bleed,setBleed]] as const).map(([label,checked,set])=><button key={label} aria-pressed={checked} onClick={()=>set(v=>!v)}>{label}</button>)}</div>;
  const showSelection=surfaceMode||!!selected.length||multiSelect||!!clipboardCount;
  const photoSelected = e && (e.kind==='photo'||e.kind==='polaroid');
  const arrange = <>
    <button disabled={locked} onClick={()=>layer(1)}>Bring forward</button>
    <button disabled={locked} onClick={()=>layer(-1)}>Send backward</button>
    <button disabled={locked} onClick={()=>layer(Infinity)}>Bring to front</button>
    <button disabled={locked} onClick={()=>layer(-Infinity)}>Send to back</button>
    <button disabled={selected.length<2||selected.some(v=>v.locked)} onClick={group}>Group</button>
    <button disabled={!selected.some(v=>v.groupId&&!v.locked)} onClick={()=>applySelection({groupId:undefined})}>Ungroup</button>
    {(['x','y'] as const).flatMap(axis=>(['start','center','end','distribute'] as const).map((mode,i)=>
      <button key={axis+mode} disabled={locked||(mode==='distribute'&&selected.length<3)}
        onClick={()=>changePage({...page,elements:alignObjects(page.elements,selectedSet,axis,mode,size)})}>
        {(axis==='x'?['Align left','Center across','Align right','Space across']:['Align top','Center vertically','Align bottom','Space vertically'])[i]}
      </button>))}
    <label>Move to page<select value="" disabled={locked||book.pages.length===1}
      onChange={ev=>{try{commit(moveObjects(book,page.id,ev.target.value,selectedSet));setSelectedIds([]);}catch(error){onError((error as Error).message);}}}>
      <option value="">Choose a page…</option>{book.pages.map((p,i)=>p!==page && <option key={p.id} value={p.id}>Page {i+1}</option>)}
    </select></label>
  </>;
  const actions = <>
    <button aria-pressed={multiSelect} onClick={()=>setMultiSelect(v=>!v)}>Select several</button>
    {!!selected.length && <>
      <button disabled={locked} onClick={()=>paste(selected)}>Duplicate</button>
      <button onClick={copySelection}>Copy</button>
      <button onClick={()=>applySelection({locked:!locked},true)}>{locked?'Unlock':'Lock'}</button>
      <button disabled={locked} onClick={remove}>Delete</button>
    </>}
    {!!clipboardCount && <button onClick={()=>paste()}>Paste</button>}
  </>;
  const partner = !single && <div className={s.partner} data-leaf={facing?.id} data-side={left?'right':'left'}>
    {facing ? <>
      <PageContent book={book} page={facing} editing/>
      <button className={s.activate} aria-label={'Edit page '+(facingIndex+1)} onClick={()=>go(facing.id)}/>
      <span className={s.folio}>{facingIndex+1}</span>
    </> : facingIndex<0 ? book.cover.design?.surfaces.insideFront ?
      <BookSurface book={book} surface="insideFront"/> :
      <Flyleaf book={book} write={dedication=>commit({...book,dedication},'dedication')}/> :
      <button className={s.newLeaf} onClick={()=>addPage()}>＋ Add a page</button>}
  </div>;
  return <VoicePlayer scope={page.id}><div className={s.studio} data-workbench={!surfaceMode} data-room={inRoom} data-single={single} style={{'--binding':book.cover.color,'--mark':book.cover.design?.ribbon??book.cover.color} as CSSProperties} data-history={historyTick} data-studio-ready-ms={readyMs}>
    <header className={s.topbar}>
      {!surfaceMode && <span className={s.brand}>Dear <em>Tomorrow.</em></span>}
      <button aria-label={surfaceMode ? "Back to Cover Studio" : deskMode ? "Back to writing" : "Back to library"} onClick={onDone}>← <span className={s.desktopLabel}>{surfaceMode ? "Cover Studio" : deskMode ? "Writing desk" : "Library"}</span></button><div className={s.title}><input aria-label="Book title" readOnly={surfaceMode} maxLength={120} value={book.title} onChange={ev => commit({ ...book, title: ev.target.value }, 'book-title')}/><small role="status">{preparingClip?'Checking playback…':status}{uploading ? ' · Preparing photos…' : ''}</small></div><div className={s.undo}><button disabled={!history.current.past.length} aria-label="Undo" onClick={() => restore(false)}>↶</button><button disabled={!history.current.future.length} aria-label="Redo" onClick={() => restore(true)}>↷</button></div>{!surfaceMode && <details ref={options} className={s.bookShortcuts}
      onBlur={event=>{if(event.relatedTarget && !event.currentTarget.contains(event.relatedTarget))event.currentTarget.open=false;}}>
      <summary aria-label="Book options" title="Book options">•••</summary>
      <div>
        <button onClick={()=>{chooseTool('book');if(options.current)options.current.open=false;}}>Book settings</button>
        <button onClick={()=>{chooseTool('pan');if(options.current)options.current.open=false;}}>Zoom &amp; guides</button>
        <button onClick={()=>{setMultiSelect(v=>!v);if(options.current)options.current.open=false;}}>Select several</button>
        {onCover && <button onClick={onCover}>Cover Studio</button>}
        {onGift && <button onClick={()=>onGift(session())}>Wrap as a gift</button>}
        <button onClick={() => exportBook(latest.current)}>Export backup</button>
      </div>
    </details>}<button className={shared.primary} aria-label={surfaceMode?undefined:"Preview"} onClick={()=>onRead(pageIndex,session())}>{surfaceMode ? "Physical preview ↗" : "Preview"}</button></header>
    {inRoom && <div className={desk.closeup+' '+s.deskSurface} inert aria-hidden><div className={desk.tabletop}/></div>}
    <div data-drawer={collection||properties} className={`${s.workspace} ${collection ? s.withCollection : ''} ${properties ? s.withProperties : ''}`}>
      {surfaceMode && <nav className={s.rail} aria-label="Creative tools">{tools.filter(t=>!surfaceMode || !["templates","book","surprises","media"].includes(t[0])).map(([name,icon,label]) => <button key={name} title={label} aria-pressed={collection && tool === name} onClick={() => { setTool(name); if(matchMedia('(max-width:900px)').matches)setProperties(false); setCollection(tool !== name || !collection); setSearch(''); }}><b aria-hidden="true">{icon}</b><span>{label}</span></button>)}</nav>}
      {collection && <aside key={tool} className={s.collection} data-tool={tool} aria-label={`${tool} collection`}><div className={s.panelHeading}><h2>{pageTool?'Pages':tool==='pan'?'Zoom & guides':tools.find(t=>t[0]===tool)?.[2]}</h2>{tool==='decorations' && <UploadArt upload={uploadArt} busy={uploading}/>}<button aria-label="Close collection" onClick={surfaceMode?()=>setCollection(false):closeDrawer}>×</button></div>
        {!surfaceMode && pageTool && <div className={s.tabs}>
          {pageTools.map((id,index)=><button key={id} aria-pressed={tool===id} onClick={()=>setTool(id)}>{id==='pages'?'Browse':id==='book'?'Book':pageLabels[index]}</button>)}
        </div>}
        {tool==='pages' && <nav className={s.pages} aria-label="Book pages">
          <button className={s.addPage} onClick={()=>addPage()}>＋<small>Add page</small></button>
          {book.pages.map((p,i)=><PageThumbnail key={p.id} book={book} page={p} current={p.id===page.id} index={i} onClick={()=>{go(p.id);if(single)closeDrawer();}}/>)}
        </nav>}
        {(tool==='media'||tool==='surprises') && <div className={s.tabs}>
          <button aria-pressed={tool==='media'&&!film} onClick={()=>{setFilm(false);setTool('media');}}>Sound</button>
          <button aria-pressed={tool==='media'&&film} onClick={()=>{setFilm(true);setTool('media');}}>Film</button>
          <button aria-pressed={tool==='surprises'} onClick={()=>setTool('surprises')}>Surprises</button>
        </div>}
        {tool === 'surprises' && surpriseKinds.map(kind => <button key={kind} className={s.template} onClick={() => {
          const element = surpriseElement(kind);
          addElement(element.kind, element);
          setCollection(false);
          setProperties(true);
        }}>＋ {surpriseNames[kind]}</button>)}
        {tool==='media' && !film && <>
          <PlayerPicker value={player} title={song?.text} disabled={song?.locked}
            onChoose={style => song ? patch(playerPatch(book, song, style)) : setNextPlayer(style)}/>
          <SoundTools key={page.id} cloud={cloud} onAdd={sound => {
            const result = placeSound(latest.current, page.id, sound.kind === 'song' ?
              {...sound, style:player === 'ticket' ? nextPlayer : player} : sound);
            commit(result.next);
            setSelectedIds([result.id]);
            inspect();
          }}/>
        </>}
        {tool==='media' && film && <>
          <p className={s.help}>Leave a scene on this page. Tap the card while reading to play it.</p>
          <button className={s.mediaChoice} disabled={preparingClip} onClick={()=>movieInput.current?.click()}>Add video<small>MP4 · WebM</small></button>
          <p className={s.help}>Up to 6 MB each · 30 MB per book including encoded files. {cloud?'Saved with your book in My Space.':'Stored in this browser. Export a backup to keep a copy.'}</p>
        </>}
        {tool === 'surprises' && <button className={s.template} onClick={() => {
          const card = voiceElement();
          addElement('voice', {...card, ...soundSize(book, 'letter'), voice: {...card.voice!, style:'folded'}});
          setCollection(false);
          setProperties(true);
        }}>＋ Voice memory</button>}
        {tool === 'paper' && <PagePaperSettings book={book} page={page} changePage={changePage} commit={commit}/>}
        {tool === 'writing' && <><p className={s.help}>{surfaceMode?'A few words. A whole love letter.': 'Tap a blank spot to write, or choose a style.'}</p>{textStyles.map(([label,fontSize,font,text]) => <button className={s.textSample} key={label} onClick={() => addElement('text', { name: label, fontSize, font, text, height: label === 'Paragraph' || label === 'Handwritten letter' ? 50 : 20, italic: label === 'Quote' })}><strong style={{ fontFamily: fonts[font] }}>{label}</strong><small>{text.slice(0,42)}</small></button>)}<button onClick={() => addElement('note')}>＋ A folded little note</button></>}
        {tool === 'photos' && <>
          <p className={s.help} id="book-photograph-storage">{cloud ? 'Each photograph saves privately in My Space unless you share this book.' : 'Each photograph saves in this browser with your book.'}</p>
          <button className={s.upload} aria-describedby="book-photograph-storage" disabled={uploading} onClick={() => { replaceTarget.current = null; photoInput.current?.click(); }}>＋ Add photographs</button><p className={s.help}>Drop JPEG, PNG or WebP files onto the canvas. Up to 8 MB each. Transparent PNGs are welcome.</p><div className={s.assets}>{Object.entries(book.assets).map(([id,a]) => <button key={id} aria-label={`Insert ${a.name}`} onClick={() => addElement('photo', { assetId: id, text: a.name })}><img src={a.data} alt={a.name} loading="lazy"/><small>{a.name}</small></button>)}</div>{!Object.keys(book.assets).length && <p className={s.empty}>Your photographs will live here, ready to use again.</p>}</>}
        {tool === 'photos' && <details><summary>Instant photo frames</summary>{['classic','vintage','wide','mini','retro','thin','custom'].map((frame,i) => <button key={frame} className={s.frameSample} onClick={() => addElement('polaroid', { frame: frame as BookElement['frame'], name: `${frame} instant photo`, background: i===1 ? '#e8dec7' : '#fffaf0', frameMargin: i===5 ? 2 : 5, captionMargin: i===5 ? 9 : 20, width: i===2 ? 62 : i===3 ? 30 : 45, height: i===2 ? 43 : 52 })}><span className={s.miniPolaroid} style={{ background: i===1 ? '#e8dec7' : '#fffaf0', transform: `rotate(${i%2 ? 4 : -4}deg)` }}><i/></span><span>{frame}<small>Editable frame</small></span></button>)}</details>}
        {tool === 'decorations' && <Decorations
          set={stationerySet} change={setStationerySet} assets={book.assets} upload={uploadArt} busy={uploading}
          drop={dropDecoration} ratio={book.widthMm/book.heightMm}
          insert={item=>addElement(item.kind ?? 'sticker',prepareDecoration(item,page))}>
          <label>Find a little thing<input value={search} onChange={ev=>setSearch(ev.target.value)} placeholder="A leaf, a bow…"/></label><label>Collection<select value={category} onChange={ev=>setCategory(ev.target.value)}>{['all','romance','botanical','stationery','celebrations','travel'].map(c=><option key={c}>{c}</option>)}</select></label><div className={s.decorations}>{matchingStickers.map(sticker => <button key={sticker} aria-label={`Add ${sticker}`} onClick={() => addElement('sticker', { sticker, name: sticker, text: '', x: 35, y: 35, width: sticker === 'tape' ? 30 : 20, height: sticker === 'tape' ? 10 : 20, color: ['branch','rose','daisy'].includes(sticker) ? '#78836b' : '#79505a', background: sticker === 'tape' ? '#d8c8a4' : '#e8c8bf', rotation: -5 })}><CreativeGraphic element={{ ...newElement('sticker'), sticker, background: '#ead7c5', color: '#79505a' }}/><small>{sticker}</small></button>)}</div>{!matchingStickers.length && <p className={s.help}>No little things match this search.</p>}
        <details><summary>Shapes and borders</summary><div className={s.decorations}>{shapeNames.map(shape => <button key={shape} aria-label={`Add ${shape}`} onClick={() => addElement('shape', { shape, name: shape, text: '', width: 30, height: shape === 'line' || shape === 'arrow' ? 5 : 30, background: '#e8c8bf', fillNone: ['line','arrow','border'].includes(shape) })}><CreativeGraphic element={{ ...newElement('shape'), shape, background: '#e8c8bf' }}/><small>{shape}</small></button>)}</div></details></Decorations>}
        {tool === 'draw' && <><p className={s.help}>A signature, a small sketch, a line only you could make. Draw directly on the page.</p><div className={s.drawTools}>{(['pencil','pen','marker','highlighter','eraser'] as const).map(name => <button key={name} aria-pressed={drawTool === name} onClick={()=>{setDrawTool(name);if(name!=='eraser'){setDrawWidth(({pencil:.25,pen:.5,marker:1.4,highlighter:2.6})[name]);setDrawOpacity(name==='marker'?.85:1);}}}>{name}</button>)}</div><label>Ink<input type="color" value={drawColor} onChange={ev=>setDrawColor(ev.target.value)}/></label><label>Stroke width<input type="range" min=".1" max="4" step=".1" value={drawWidth} onChange={ev=>setDrawWidth(Number(ev.target.value))}/></label><label>Opacity<input type="range" min=".1" max="1" step=".05" value={drawOpacity} onChange={ev=>setDrawOpacity(Number(ev.target.value))}/></label><p className={s.help}>The eraser removes a touched stroke. Each stroke can be undone or recolored in Properties.</p><button onClick={()=>{setTool('layers');setCollection(false);}}>Done drawing</button></>}
        {tool === 'templates' && <><p className={s.help}>Choose a layout to add a new page. Your current page stays as it is.</p><div className={s.lookbook}>{templateNames.map((name,index)=><button key={name} onClick={()=>addPage(false,templatePage(name,page.chapterId))}>
          <span aria-hidden inert style={{aspectRatio:book.widthMm/book.heightMm}}><PageContent book={book} page={samples[index]}/></span>＋ {name}
        </button>)}</div><details><summary>Your saved layouts</summary>{book.templates?.map(t=><div className={s.savedTemplate} key={t.id}><button onClick={()=>addPage(false,clonePage(t.page,page.chapterId))}>{t.title}</button><button aria-label={`Remove saved layout ${t.title}`} onClick={()=>commit({...book,templates:book.templates?.filter(v=>v.id!==t.id)})}>×</button></div>)}<button disabled={(book.templates?.length||0)>=20} onClick={()=>setLayoutName('A page of our story')}>Save this page as a layout</button></details></>}
        {tool === 'layers' && <><p className={s.help}>Topmost first. Drag a row to reorder, or use the selection toolbar’s layer controls.</p><div className={s.layers}>{[...page.elements].reverse().map(v=><div className={selectedIds.includes(v.id)?s.activeLayer:''} key={v.id} draggable={!v.locked} onDragStart={()=>{layerDrag.current=v.id;}} onDragOver={ev=>ev.preventDefault()} onDrop={ev=>{ev.preventDefault(); const source=page.elements.find(v=>v.id===layerDrag.current);if(!source||source.locked||source===v)return;const items=page.elements.filter(v=>v!==source);items.splice(items.indexOf(v),0,source);changePage({...page,elements:items});}}><button aria-label={`Select layer ${v.name||v.kind}`} aria-pressed={selectedIds.includes(v.id)} onClick={ev=>select(v,ev.shiftKey||multiSelect)}>{v.name||v.text.slice(0,20)||v.kind}{v.groupId&&<small> · group</small>}</button><button aria-label={`${v.hidden?'Show':'Hide'} ${v.name||v.kind}`} onClick={()=>changePage({...page,elements:page.elements.map(n=>n.id===v.id?{...n,hidden:!n.hidden}:n)})}>{v.hidden?'○':'◉'}</button><button aria-label={`${v.locked?'Unlock':'Lock'} ${v.name||v.kind}`} onClick={()=>changePage({...page,elements:page.elements.map(n=>n.id===v.id?{...n,locked:!n.locked}:n)})}>{v.locked?'⌑':'◇'}</button></div>)}</div></>}
        {tool === 'book' && <StudioBookSettings book={book} page={page} commit={commit} changePage={changePage} addPage={addPage} go={go}/>}
        {tool === 'pan' && <p className={s.help}>Drag the canvas to look around. Use ⌘ / Ctrl + wheel or two fingers to zoom. Your selection stays in place.</p>}
        {!surfaceMode && tool==='pan' && <>
          {zoomControls}
          {guideControls}
          <button onClick={closeDrawer}>Done</button>
        </>}
      </aside>}
      <input hidden ref={movieInput} aria-label="Video file" type="file" accept={movieTypes.join(',')} onChange={ev=>{const file=ev.target.files?.[0];ev.target.value='';if(file)void attachFilm(file);}}/>
      <section className={s.center} aria-label="Page workbench">
        {surfaceMode && zoomControls}
        {showSelection && (!surfaceMode && selected.length>0 ?
          <SelectionTools key={selectedIds.join()} item={e} count={selected.length} locked={locked}
            patch={patch} inspect={inspect} photo={e?.assetId?book.assets[e.assetId]:undefined}
            layer={e?page.elements.indexOf(e)+1:0} total={page.elements.length} arrange={arrange}
            primary={<>
              {e?.kind==='text' && !locked && <button onClick={()=>setInline(e.id)}>Edit text</button>}
              {photoSelected && !locked && <button aria-label={e.assetId?'Replace photo':'Choose photo'} onClick={()=>{
                replaceTarget.current={page:page.id,object:e.id};
                photoInput.current?.click();
              }}>{e.assetId?'Replace':'Choose'}<span className={s.desktopLabel}> photo</span></button>}
              {multiSelect && <button aria-pressed onClick={()=>setMultiSelect(false)}>Done</button>}
              {locked && <button onClick={()=>applySelection({locked:false},true)}>Unlock</button>}
            </>}>
            {actions}
          </SelectionTools> :
          <div className={s.selectionBar} aria-label="Selection actions">
            {actions}
            {selected.length>0 ? <details><summary>Arrange ↕</summary><div className={s.popover}>{arrange}</div></details>
              : <span>Choose a tool to add something to this page.</span>}
          </div>
        )}
        <div ref={viewport} className={`${s.viewport} ${tool==='pan'?s.panning:''}`} onPointerDownCapture={touchDown} onPointerMoveCapture={touchMove} onPointerUpCapture={ev=>{pointers.current.delete(ev.pointerId);if(pointers.current.size<2)pinch.current=null;pan.current=null;}} onPointerCancelCapture={ev=>{pointers.current.delete(ev.pointerId);pinch.current=null;pan.current=null;}} onDragOver={ev=>{if(ev.dataTransfer.types.includes('Files'))ev.preventDefault();}}
          onDrop={ev=>{
            ev.preventDefault();
            if(ev.dataTransfer.files.length){
              const dest=(ev.target as HTMLElement).closest<HTMLElement>('[data-leaf]')?.dataset.leaf;
              if(dest)go(dest);
              void upload([...ev.dataTransfer.files],null,dest);
            }
          }}>
          <div className={s.pageSizer} data-spread={!single} style={{ '--ratio':book.widthMm/book.heightMm, '--zoom':zoom, width:fitWidth*zoom*(single?1:2) } as CSSProperties}>
            {!left && partner}
            <div ref={canvas} data-leaf={page.id} data-current-page={pageIndex+1} data-side={left?'left':'right'} className={`${s.page} ${grid?s.grid:''}`} style={{aspectRatio:book.widthMm/book.heightMm,backgroundColor:page.paper,overflow:bleed?'visible':'hidden'}} onPointerDown={event=>{if(tool!=='draw'){setSelectedIds([]);writeHere(event);}}}>
              <PaperBackground page={page} book={book}/>{safe&&<div className={s.safe} aria-hidden="true"/>}{gutter&&<div className={s.gutter} aria-hidden="true"/>}
              {page.elements.filter(v=>!v.hidden).map(v=><div key={v.id} data-object={v.id} data-material={material(v)} className={`${shared.object} ${s.object} ${motion.movable} ${selectedIds.includes(v.id)?s.selected:''} ${v.locked?s.locked:''}`} style={elementStyle(v)} tabIndex={tool==='draw'?-1:0} role="group" aria-label={`${v.name||v.kind}: ${v.text.slice(0,50)}`} onFocus={ev=>{if(ev.target===ev.currentTarget&&!selectedIds.includes(v.id))select(v);}} onKeyDown={ev=>{if(ev.target===ev.currentTarget && ev.key==='Enter'){if(v.kind==='text'&&!v.locked)setInline(v.id);else if(!surfaceMode)inspect();}}} onPointerDown={ev=>start(ev,v,'move')} onPointerMove={move} onPointerUp={ev=>{if(gesture.current?.mode==='pull')move(ev);finish();}} onPointerCancel={()=>finish(true)} onLostPointerCapture={()=>{if(gesture.current)finish(true);}} onDoubleClick={ev=>{if(v.kind==='text'&&!v.locked){ev.stopPropagation();setSelectedIds([v.id]);setInline(v.id);}}}>
                {inline===v.id?<textarea className={s.inlineText} aria-label="Edit writing on page" autoFocus defaultValue={v.text} maxLength={20000} onPointerDown={ev=>ev.stopPropagation()} onBlur={ev=>{const text=ev.target.value;if(!text && !v.text && !surfaceMode)changePage({...page,elements:page.elements.filter(n=>n.id!==v.id)});else if(text!==v.text)changePage({...page,elements:page.elements.map(n=>n.id===v.id?{...n,text,runs:editText(n.text,text,n.runs)}:n)});setInline(null);}} onKeyDown={ev=>{ev.stopPropagation();if(ev.key==='Escape'){ev.currentTarget.value=v.text;ev.currentTarget.blur();}}}/>:<ElementContent element={v} book={book} pageId={page.id} editing={tool!=='draw' && tool!=='pan'}/>}
                {selectedIds.length===1&&selectedIds[0]===v.id&&!v.locked&&!inline&&tool!=='draw'&&<>
                  <button className={s.rotate} aria-label="Rotate selected object" onPointerDown={ev=>start(ev,v,'rotate')}>↻</button>
                  {handles.map(handle=>handle==='e' && material(v)==='washi' && !v.aspectLocked ?
                    <TapeGrip key={handle} item={v} size={size} start={ev=>start(ev,v,'pull')} resize={patch}/> :
                    <button key={handle} className={`${s.handle} ${s[handle]}`} aria-label={`Resize ${handle} corner or edge`} onPointerDown={ev=>start(ev,v,handle)}/>)}
                </>}
              </div>)}
              {!surfaceMode && <span className={s.folio} aria-hidden>{pageIndex+1}</span>}
              <div ref={guides} className={s.guides} aria-hidden="true"/>
              {tool==='draw'&&<div className={s.drawingOverlay} onPointerDown={drawStart} onPointerMove={drawMove} onPointerUp={()=>drawFinish()} onPointerCancel={()=>drawFinish(true)}><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path ref={draft} fill="none" stroke={drawColor} strokeWidth={drawWidth} opacity={drawTool==='highlighter'?drawOpacity*.3:drawOpacity} strokeLinecap="round" strokeLinejoin="round"/></svg></div>}
            </div>
            {left && partner}
          </div>
        </div>
        {!surfaceMode && <>
          <div className={s.stepper}>
            <button aria-label="Previous spread" disabled={pageIndex===0} onClick={()=>turn(-1)}>‹</button>
            <button aria-label="Browse pages" onClick={()=>chooseTool('pages')}>{pageIndex+1} of {book.pages.length}</button>
            {single && pageIndex===book.pages.length-1 && book.pages.length<LIMITS.pages ?
              <button aria-label="Add a page at the end" onClick={()=>{addPage();closeDrawer();}}>＋</button> :
              <button aria-label="Next spread" disabled={pageIndex+(single||!left?1:2)>=book.pages.length} onClick={()=>turn(1)}>›</button>}
          </div>
          <StudioDock choose={chooseTool} active={collection?activeDock:undefined}/>
        </>}
        {(selected.some(v=>outside(v,size))||overflow)&&<div className={s.warning} role="status">{overflow?'Some writing extends beyond its text box. Enlarge the box or continue on another page. ':'Artwork extends beyond the paper. It is retained in your project and clipped to the page in Reading. '}</div>}
        {surfaceMode && guideControls}
      </section>
      {properties&&<aside className={s.properties} aria-label="Selection properties"><div className={s.panelHeading}><h2>{selected.length>1?`${selected.length} little things`:'Make it yours'}</h2><button aria-label="Close properties" onClick={()=>setProperties(false)}>×</button></div>{selected.length>1&&<p className={s.help}>Move the selection together. Use Arrange to group, layer, align or distribute. Select one layer for its individual details.</p>}{selected.length>1&&<form className={s.fields} onSubmit={ev=>{ev.preventDefault();try{const transformed=transformSelection(selected,size,groupScale/100,groupAngle);changePage({...page,elements:page.elements.map(v=>transformed.find(t=>t.id===v.id)||v)});setGroupScale(100);setGroupAngle(0);}catch(error){onError((error as Error).message);}}}><label>Scale selection (%)<input type="number" min="10" max="300" required value={groupScale} onChange={ev=>setGroupScale(ev.target.valueAsNumber)}/></label><label>Rotate selection (°)<input type="number" min="-180" max="180" required value={groupAngle} onChange={ev=>setGroupAngle(ev.target.valueAsNumber)}/></label><button disabled={selected.some(v=>v.locked)} type="submit">Apply to selection</button></form>}<StudioInspector cloud={cloud} book={book} page={page} selected={e} allowSurprises={!surfaceMode} onVoice={(asset) => { if (e) commit(setVoiceAsset(latest.current, page.id, e.id, asset)); }} uploadHidden={(type, itemId) => { if (e) { replaceTarget.current = { page: page.id, object: e.id, hidden: { type, itemId } }; photoInput.current?.click(); } }} patch={patch} changePage={changePage} commit={commit} upload={()=>{if(e){replaceTarget.current={page:page.id,object:e.id};photoInput.current?.click();}}} continueText={()=>{if(!e)return;const p=blankPage(page.chapterId);p.elements=[{...newElement('text'),x:10,y:10,width:80,height:80,font:e.font,fontSize:e.fontSize,color:e.color,text:'Continue your letter here…'}];addPage(false,p);}}/><button className={s.mobileDone} onClick={()=>setProperties(false)}>Done</button></aside>}
    </div>
    {layoutName !== null && <StationeryDialog size="small" title="Name this reusable layout" onClose={() => setLayoutName(null)}>
      <form onSubmit={event => {
        event.preventDefault();
        if (!layoutName || (book.templates?.length || 0) >= 20) return;
        commit({...book,templates:[...(book.templates||[]),{id:uid(),title:layoutName,page:{...page,chapterId:''}}]});
        setLayoutName(null);
      }}>
        <label className="dt-dialog-field">Layout name<input autoFocus required maxLength={100} value={layoutName} onChange={event => setLayoutName(event.target.value)} /></label>
        <div className="dt-sheet-actions"><button className="dt-tactile-primary" type="submit">Save layout</button></div>
      </form>
    </StationeryDialog>}
    <input ref={artInput} hidden type="file" multiple accept="image/png,image/webp,image/jpeg" onChange={ev=>{
      const files=[...(ev.target.files||[])];
      ev.target.value='';
      if(files.length){setStationerySet('My artwork');void upload(files,null,page.id,true);}
    }}/>
    <input ref={photoInput} hidden type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={ev=>{const files=[...(ev.target.files||[])];ev.target.value='';if(files.length)void upload(files);}}/>
  </div></VoicePlayer>;
}
function PageThumbnail({book,page,current,index,onClick}:{book:MemoryBookDocument;page:BookPage;current:boolean;index:number;onClick:()=>void}) {
  const ref=useRef<HTMLButtonElement>(null),[visible,setVisible]=useState(current||index<5);
  useEffect(()=>{if(!ref.current)return;const observer=new IntersectionObserver(entries=>setVisible(entries.some(v=>v.isIntersecting)),{rootMargin:'150px'});observer.observe(ref.current);return()=>observer.disconnect();},[]);
  return <button ref={ref} aria-current={current?'page':undefined} onClick={onClick}><div aria-hidden="true" style={{aspectRatio:book.widthMm/book.heightMm,background:page.paper}}>{visible&&<PageContent book={book} page={page}/>}</div><small>Page {index+1}</small></button>;
}
