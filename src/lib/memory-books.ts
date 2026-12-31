import { stationeryIds } from './stationery';
import { validSurprise, type Surprise } from './book-surprises';
import { validGift, type GiftDesign } from './book-gift';
import {validClip} from './book-clips';
import { validVoiceAsset, validVoiceDesign, VOICE_BOOK_LIMIT, VOICE_COUNT_LIMIT, type VoiceAsset, type VoiceDesign } from './book-voice';

export type ElementKind = 'text' | 'polaroid' | 'photo' | 'note' | 'shape' | 'sticker' | 'drawing' | 'surprise' | 'voice' | 'clip';
export type TextRun = { text: string; bold?: boolean; italic?: boolean; underline?: boolean; color?: string };
export type DrawingStroke = { id: string; tool: 'pencil' | 'pen' | 'marker' | 'highlighter'; color: string; width: number; opacity: number; points: [number, number, number][] };
export const pressedFlowers = ['pressed-daisy','pressed-fern','pressed-poppy','pressed-lavender','pressed-cosmos','pressed-olive'] as const;
export const classicStickers = ['heart', 'bow', 'branch', 'daisy', 'rose', 'tape', 'stamp', 'label', 'ticket', 'postmark', 'stars', 'bookmark'] as const;
export const stickers = [...stationeryIds, ...classicStickers] as const;
export const shapeNames = ['rectangle', 'ellipse', 'heart', 'star', 'line', 'arrow', 'border', 'highlight'] as const;
export const songPlayers = ['vinyl', 'cassette', 'radio', 'music-box', 'gramophone', 'album', 'waveform'] as const;
export const boxFinishes = { sage:'Sage', honey:'Honey', rose:'Rose', pewter:'Pewter' };
export type SongPlayer = typeof songPlayers[number];
export const shells = { sage:'Sage', blue:'Cornflower blue', rose:'Dusty rose', honey:'Honey' };
export const finishes = { burgundy:'Burgundy enamel', spruce:'Spruce enamel', navy:'Midnight blue', black:'Graphite' };
export const tapeStickers = { alpine:'Alpine stamp', 'wild-rose':'Wild rose stamp', 'stitched-heart':'Linen heart', kulfu:'Kulfu', chippu:'Chippu' };

export type BookElement = {
  id: string; kind: ElementKind; x: number; y: number; width: number; height: number;
  rotation: number; opacity: number; locked: boolean; text: string; color: string;
  background: string; font: 'serif' | 'sans' | 'hand' | 'mono'; fontSize: number;
  align: 'left' | 'center' | 'right'; assetId?: string; cropX: number; cropY: number;
  name?: string; hidden?: boolean; groupId?: string; aspectLocked?: boolean;
  bold?: boolean; italic?: boolean; underline?: boolean; lineHeight?: number; letterSpacing?: number; padding?: number;
  verticalAlign?: 'top' | 'center' | 'bottom'; textShadow?: boolean; textBackground?: boolean; runs?: TextRun[];
  imageZoom?: number; flipX?: boolean; flipY?: boolean; fit?: 'cover' | 'contain'; radius?: number; border?: number; borderColor?: string;
  shadow?: number; filter?: 'none' | 'sepia' | 'mono' | 'warm'; frame?: 'classic' | 'vintage' | 'wide' | 'mini' | 'retro' | 'thin' | 'custom';
  frameMargin?: number; captionMargin?: number; captionPosition?: 'top' | 'bottom'; grain?: number; dateLabel?: string; tape?: boolean;
  shape?: typeof shapeNames[number]; fillNone?: boolean; strokeWidth?: number;
  sticker?: typeof stickers[number]; strokes?: DrawingStroke[];
  surprise?: Surprise;
  clipId?: string;
  film?: { caption: string; start: number; end?: number; poster?: number };
  playerStyle?: SongPlayer | 'ticket';
  shell?: keyof typeof shells;
  boxFinish?: keyof typeof boxFinishes;
  radioFinish?: keyof typeof finishes;
  tapeSticker?: keyof typeof tapeStickers;
  wood?: 'walnut' | 'oak' | 'rosewood' | 'ebony';
  voice?: VoiceDesign;
};
// Books from before the style picker use a wood finish to identify vinyl.
export function songStyle(element: BookElement) {
  return element.playerStyle ?? (element.wood ? 'vinyl' : 'ticket');
}
export type BookPage = { id: string; chapterId: string; paper: string; texture: 'plain' | 'grain' | 'lines' | 'dots' | 'graph' | 'handmade' | 'vintage' | 'pattern'; elements: BookElement[]; textureStrength?: number; gradient?: string; backgroundAssetId?: string; backgroundX?: number; backgroundY?: number;
  deskGuide?: {layout:'photo'|'letter'; prompt:string};
};
export type MemoryBookDocument = {
  version: 2; id: string; title: string; subtitle: string; dedication: string;
  createdAt: string; updatedAt: string; archived: boolean;
  widthMm: number; heightMm: number; cover: { color: string; material: 'linen' | 'leather' | 'smooth'; design?: CoverDesign };
  chapters: { id: string; title: string; description?: string; color?: string }[]; pages: BookPage[];
  assets: Record<string, { data: string; name: string; artwork?: boolean }>;
  templates?: { id: string; title: string; page: BookPage }[];
  bookmaking?: { version: 1; desk?: 'memory'|'blank'; collection?: string; series?: string; volume?: number; contents?: boolean };
  gift?: GiftDesign;
  clips?: Record<string,string>;
  voiceAssets?: Record<string, VoiceAsset>;
};
export const coverSurfaces = ['front','back','insideFront','insideBack'] as const;
export type CoverSurface = typeof coverSurfaces[number];
export const letteringStyles = ['print','gold','rose','silver','emboss','deboss','engraved'] as const;
export type CoverDesign = {
  version: 1; motif?: 'valley';
  fabric: 'linen'|'cotton'|'velvet'|'leather'|'pebbled'|'suede'|'matte'|'vintage'|'modern';
  finish: 'matte'|'satin'|'gloss'|'textured'|'distressed';
  lettering: typeof letteringStyles[number]; ink: string;
  initials: string; recipient: string; date: string; branding: boolean;
  spineTitle: string; bands: boolean; ribbon?: string;
  surfaces: Partial<Record<CoverSurface,BookPage>>;
  illustration?: 'valley'|'moon'|'monogram'|'photo'|'none'|'swans'|'cake'|'bouquet';
  photoId?: string; photoX?: number; photoY?: number; photoZoom?: number;
  border?: 'sprigs'|'double'|'none';
  corners?: boolean; clasp?: boolean;
  spineColor?: string; spineLettering?: typeof letteringStyles[number];
  ornament?: 'stars'|'leaves'|'none';
};
export const LIMITS = { pages: 200, elements: 100, books: 32, uploadBytes: 8 * 1024 * 1024, projectBytes: 30 * 1024 * 1024, assetBytes: 24 * 1024 * 1024, strokes: 200, points: 2000 };
export const uid = () => crypto.randomUUID();
export function projectBytes(book: MemoryBookDocument) {
  const text = JSON.stringify(book);
  return text.length + (text.match(/[^\x00-\x7f]/gu) || []).reduce((extra, ch) => extra + (ch.codePointAt(0)! > 0xffff ? 2 : ch.charCodeAt(0) > 0x7ff ? 2 : 1), 0);
}
export function shouldCompleteTurn(direction: 1 | -1, progress: number, velocity: number, ageMs: number, cancelled = false) {
  const distance = direction === 1 ? progress : 1 - progress;
  const flick = ageMs < 100 && (direction === 1 ? velocity < -.4 : velocity > .4);
  return !cancelled && (distance > .38 || flick);
}
export const fonts = { serif: 'Georgia, serif', sans: 'Arial, sans-serif', hand: 'Caveat, "Segoe Print", "Bradley Hand", cursive', mono: '"Courier New", monospace' };
export function valleyDesign(title:string,material:MemoryBookDocument['cover']['material']):CoverDesign {
  return {
    version:1,motif:'valley',fabric:material==='smooth'?'matte':material,finish:'matte',lettering:'gold',
    ink:'#f1dfbc',initials:'',recipient:'',date:'',branding:false,spineTitle:title.slice(0,120),
    bands:true,ribbon:'#d59430',surfaces:{},
  };
}

// The painted heirloom's front board excludes the exposed page block and ribbon.
export const heirloom={title:'Every Little Thing About Us',widthMm:250,heightMm:150,color:'#721e26'} as const;

export const formats = [
  ['Small square', 152.4, 152.4], ['Classic square', 203.2, 203.2], ['Portrait keepsake', 152.4, 203.2],
  ['A5 portrait', 148, 210], ['Landscape album', 254, 203.2], ['Custom', 200, 200],
] as const;
export function blankPage(chapterId = ''): BookPage {
  return { id: uid(), chapterId, paper: '#f6efdf', texture: 'grain', elements: [] };
}
export function newElement(kind: ElementKind, id = uid()): BookElement {
  return { id, kind, x: 18, y: 20, width: kind === 'text' ? 64 : 45, height: kind === 'text' ? 28 : 52,
    rotation: kind === 'polaroid' ? -5 : 0, opacity: 1, locked: false,
    text: kind === 'text' ? 'A little moment worth keeping.' : kind === 'note' ? 'Something I never told you…' : 'The little things.',
    color: '#493b34', background: kind === 'note' ? '#e9dcb9' : '#fffaf0', font: kind === 'text' ? 'serif' : 'hand', fontSize: kind === 'text' ? 5 : 3.1,
    align: kind === 'text' ? 'left' : 'center', cropX: 50, cropY: 50 };
}
export function createBook(title: string, widthMm: number, heightMm: number, color: string, material: MemoryBookDocument['cover']['material'], blank: boolean): MemoryBookDocument {
  const chapterId = uid();
  const first = blankPage(chapterId);
  if (!blank) first.elements = [
    { ...newElement('text'), y: 12, height: 22, text: 'All the little things\nI love about us.', fontSize: 7.2, align: 'center' },
    { ...newElement('polaroid'), x: 26, y: 39, width: 48, height: 47 },
  ];
  return { version: 2, id: uid(), title: title.trim() || 'Our little forever', subtitle: 'A book of moments', dedication: '', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), archived: false,
    widthMm, heightMm, cover: { color, material }, chapters: [{ id: chapterId, title: 'The beginning' }], pages: [first, blankPage(chapterId)], assets: {} };
}

// Validate every nested value before it reaches a renderer or the local library.
export function validateBook(input: unknown): MemoryBookDocument {
  const fail = (): never => { throw new Error('This project is damaged or uses an unsupported format. Your existing books were kept.'); };
  if (!input || typeof input !== 'object') return fail();
  const b = input as MemoryBookDocument;
  const str = (v: unknown, max = 2000) => typeof v === 'string' && v.length <= max;
  const num = (v: unknown, min: number, max: number) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
  const color = (v: unknown) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
  const version = (input as { version: unknown }).version;
  if (![1, 2].includes(version as number) || !str(b.id, 100) || !str(b.title, 120) || !str(b.subtitle, 200) || !str(b.dedication) || !str(b.createdAt, 50) || !str(b.updatedAt, 50) || typeof b.archived !== 'boolean' || !num(b.widthMm, 100, 320) || !num(b.heightMm, 100, 320)) return fail();
  if (!b.cover || !color(b.cover.color) || !['linen', 'leather', 'smooth'].includes(b.cover.material)) return fail();
  if (b.gift !== undefined && (version !== 2 || !validGift(b.gift))) return fail();
  if (!Array.isArray(b.chapters) || b.chapters.length > 100 || !b.chapters.every(c => c && str(c.id, 100) && str(c.title, 120))) return fail();
  if (!b.assets || typeof b.assets !== 'object' || Array.isArray(b.assets) || Object.keys(b.assets).length > 500) return fail();
  let assetSize = 0;
  for (const a of Object.values(b.assets)) {
    if (a?.artwork !== undefined && typeof a.artwork !== 'boolean') return fail();
    if (!a || !str(a.name, 300) || !str(a.data, 8 * 1024 * 1024) || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(a.data)) return fail();
    assetSize += a.data.length;
  }
  if (assetSize > LIMITS.projectBytes) return fail();
  if (b.clips !== undefined) {
    if (version !== 2 || !b.clips || typeof b.clips !== 'object' || Array.isArray(b.clips)) return fail();
    for (const [id, data] of Object.entries(b.clips)) {
      if (!/^[a-zA-Z0-9-]{1,100}$/.test(id) || !validClip(data)) return fail();
      assetSize += data.length;
      if (assetSize > LIMITS.projectBytes) return fail();
    }
  }
  if (b.voiceAssets !== undefined) {
    if (version !== 2 || !b.voiceAssets || typeof b.voiceAssets !== 'object' || Array.isArray(b.voiceAssets)) return fail();
    const audio = Object.entries(b.voiceAssets);
    if (audio.length > VOICE_COUNT_LIMIT || !audio.every(([id, asset]) =>
      str(id, 100) && id !== '__proto__' && id !== 'constructor' && validVoiceAsset(asset)) ||
      audio.reduce((size, [, asset]) => size + asset.data.length, 0) > VOICE_BOOK_LIMIT) return fail();
  }
  if (!Array.isArray(b.pages) || !b.pages.length || b.pages.length > LIMITS.pages) return fail();
  const ids = new Set<string>();
  const optional = (v: unknown, check: (v: unknown) => boolean) => v === undefined || check(v);
  function page(p: BookPage): BookPage {
    if (p?.deskGuide !== undefined && (!p.deskGuide || !['photo','letter'].includes(p.deskGuide.layout) || !str(p.deskGuide.prompt,160))) return fail();
    if (!p || !str(p.id, 100) || !str(p.chapterId, 100) || (p.chapterId && !b.chapters.some(c => c.id === p.chapterId)) || !color(p.paper) || !['plain', 'grain', 'lines', 'dots', 'graph', 'handmade', 'vintage', 'pattern'].includes(p.texture) || !Array.isArray(p.elements) || p.elements.length > LIMITS.elements) return fail();
    for (const key of ['textureStrength', 'backgroundX', 'backgroundY'] as const) if (!optional(p[key], v => num(v, 0, key === 'textureStrength' ? 1 : 100))) return fail();
    if (!optional(p.gradient, color) || !optional(p.backgroundAssetId, v => str(v, 100) && Object.hasOwn(b.assets, v as string))) return fail();
    const elementIds = new Set<string>();
    for (const e of p.elements) {
      if (!e || !str(e.id, 100) || elementIds.has(e.id) || !(version === 1 ? ['text', 'photo', 'polaroid', 'note'] : ['text', 'photo', 'polaroid', 'note', 'shape', 'sticker', 'drawing', 'surprise', 'voice', 'clip']).includes(e.kind) || !str(e.text, 20000) || !color(e.color) || !color(e.background) || !['serif', 'sans', 'hand', 'mono'].includes(e.font) || !['left', 'center', 'right'].includes(e.align) || typeof e.locked !== 'boolean' || !num(e.x, version === 1 ? 0 : -100, version === 1 ? 100 : 200) || !num(e.y, version === 1 ? 0 : -100, version === 1 ? 100 : 200) || !num(e.width, 1, version === 1 ? 100 : 200) || !num(e.height, 1, version === 1 ? 100 : 200) || (version === 1 && (e.x + e.width > 100.01 || e.y + e.height > 100.01)) || !num(e.rotation, -180, 180) || !num(e.opacity, 0, 1) || !num(e.fontSize, 1, 20) || !num(e.cropX, 0, 100) || !num(e.cropY, 0, 100) || (e.assetId !== undefined && (!str(e.assetId, 100) || !Object.hasOwn(b.assets, e.assetId)))) return fail();
      for (const key of ['hidden', 'aspectLocked', 'bold', 'italic', 'underline', 'textShadow', 'textBackground', 'flipX', 'flipY', 'tape', 'fillNone'] as const) if (!optional(e[key], v => typeof v === 'boolean')) return fail();
      for (const [key, min, max] of [['lineHeight', .6, 3], ['letterSpacing', -.2, 1], ['padding', 0, 20], ['imageZoom', 1, 5], ['radius', 0, 50], ['border', 0, 10], ['shadow', 0, 1], ['frameMargin', 0, 20], ['captionMargin', 0, 40], ['grain', 0, 1], ['strokeWidth', .1, 10]] as const) if (!optional(e[key], v => num(v, min, max))) return fail();
      for (const key of ['name', 'groupId', 'dateLabel'] as const) if (!optional(e[key], v => str(v, 100))) return fail();
      if (!optional(e.borderColor, color) || !optional(e.verticalAlign, v => ['top', 'center', 'bottom'].includes(v as string)) || !optional(e.fit, v => ['cover', 'contain'].includes(v as string)) || !optional(e.filter, v => ['none', 'sepia', 'mono', 'warm'].includes(v as string)) || !optional(e.frame, v => ['classic', 'vintage', 'wide', 'mini', 'retro', 'thin', 'custom'].includes(v as string)) || !optional(e.captionPosition, v => ['top', 'bottom'].includes(v as string)) || !optional(e.shape, v => (shapeNames as readonly unknown[]).includes(v)) || !optional(e.sticker, v => (stickers as readonly unknown[]).includes(v))) return fail();
      if (e.runs !== undefined && (!Array.isArray(e.runs) || e.runs.length > 1000 || !e.runs.every(r => r && str(r.text, 20000) && ['bold', 'italic', 'underline'].every(k => optional(r[k as keyof TextRun], v => typeof v === 'boolean')) && optional(r.color, color)) || e.runs.map(r => r.text).join('') !== e.text)) return fail();
      if (e.strokes !== undefined && (!Array.isArray(e.strokes) || e.strokes.length > LIMITS.strokes || new Set(e.strokes.map(s => s?.id)).size !== e.strokes.length || !e.strokes.every(s => s && str(s.id, 100) && ['pencil', 'pen', 'marker', 'highlighter'].includes(s.tool) && color(s.color) && num(s.width, .1, 10) && num(s.opacity, 0, 1) && Array.isArray(s.points) && s.points.length >= 1 && s.points.length <= LIMITS.points && s.points.every(pt => Array.isArray(pt) && pt.length === 3 && num(pt[0], 0, 100) && num(pt[1], 0, 100) && num(pt[2], 0, 1))))) return fail();
      if (e.surprise !== undefined) {
        if (version !== 2 || !validSurprise(e.surprise, id => Object.hasOwn(b.assets, id))) return fail();
        const compatible = e.kind === 'surprise' ? e.surprise.type !== 'reverse' :
          e.surprise.type === 'reverse' ? ['photo', 'polaroid'].includes(e.kind) :
          e.surprise.type === 'fold' && e.kind === 'note';
        if (!compatible) return fail();
      } else if (e.kind === 'surprise') return fail();
      if (e.kind === 'clip' ? !str(e.clipId,100) || !Object.hasOwn(b.clips ?? {}, e.clipId!) : e.clipId !== undefined) return fail();
      if (e.film !== undefined) {
        const film = e.film;
        if (!film || !e.clipId || !b.clips?.[e.clipId]?.startsWith('data:video/') ||
            !str(film.caption, 500) || !num(film.start, 0, 86400) ||
            !optional(film.end, t => num(t, 0, 86400) && Number(t) > film.start) ||
            !optional(film.poster, t => num(t, 0, 86400))) return fail();
      }
      if (e.wood !== undefined || e.playerStyle !== undefined || e.shell !== undefined ||
          e.boxFinish !== undefined || e.radioFinish !== undefined || e.tapeSticker !== undefined) {
        if (!e.clipId || !b.clips?.[e.clipId]?.startsWith('data:audio/') ||
            !optional(e.wood, value => ['walnut', 'oak', 'rosewood', 'ebony'].includes(value as string)) ||
            !optional(e.playerStyle, value => value === 'ticket' || songPlayers.includes(value as SongPlayer)) ||
            !optional(e.shell, value => typeof value === 'string' && Object.hasOwn(shells, value)) ||
            !optional(e.boxFinish, value => typeof value === 'string' && Object.hasOwn(boxFinishes, value)) ||
            !optional(e.radioFinish, value => typeof value === 'string' && Object.hasOwn(finishes, value)) ||
            !optional(e.tapeSticker, value => typeof value === 'string' && Object.hasOwn(tapeStickers, value))) return fail();
      }
      if (e.kind === 'voice' ? version !== 2 || !validVoiceDesign(e.voice, id => Object.hasOwn(b.voiceAssets ?? {}, id)) : e.voice !== undefined) return fail();
      elementIds.add(e.id);
    }
    return p;
  }
  b.pages.forEach(p => { if (ids.has(p.id)) fail(); ids.add(p.id); page(p); });
  for(const c of b.chapters) if(!optional(c.description,v=>str(v,2000))||!optional(c.color,color)) return fail();
  if(b.bookmaking !== undefined){const m=b.bookmaking;if(!m||m.version!==1||!optional(m.desk,v=>v==='memory'||v==='blank')||!optional(m.collection,v=>str(v,100))||!optional(m.series,v=>str(v,100))||!optional(m.volume,v=>num(v,1,999)&&Number.isInteger(v))||!optional(m.contents,v=>typeof v==='boolean'))return fail();}
  if(b.cover.design !== undefined){const d=b.cover.design;
    if(!d||d.version!==1||(d.motif!==undefined&&d.motif!=='valley')||!['linen','cotton','velvet','leather','pebbled','suede','matte','vintage','modern'].includes(d.fabric)||!['matte','satin','gloss','textured','distressed'].includes(d.finish)||!letteringStyles.includes(d.lettering)||!color(d.ink)||![d.initials,d.recipient,d.date,d.spineTitle].every(v=>str(v,120))||typeof d.branding!=='boolean'||typeof d.bands!=='boolean'||!optional(d.ribbon,color)||!d.surfaces||typeof d.surfaces!=='object'||Array.isArray(d.surfaces)||Object.keys(d.surfaces).some(k=>!(coverSurfaces as readonly string[]).includes(k)))return fail();
    if(!optional(d.illustration,v=>typeof v==='string'&&['valley','moon','monogram','photo','none','swans','cake','bouquet'].includes(v))
      || !optional(d.photoId,v=>str(v,100)&&Object.hasOwn(b.assets,v as string))
      || (d.illustration==='photo'&&!d.photoId)
      || ![d.photoX,d.photoY].every(n=>optional(n,v=>num(v,0,100)))
      || !optional(d.photoZoom,v=>num(v,1,3))
      || !optional(d.border,v=>v==='sprigs'||v==='double'||v==='none')
      || !optional(d.ornament,v=>v==='stars'||v==='leaves'||v==='none')
      || !optional(d.spineColor,color)
      || (d.spineLettering!==undefined&&!letteringStyles.includes(d.spineLettering))
      || ![d.corners,d.clasp].every(flag=>optional(flag,v=>typeof v==='boolean')))return fail();
    for(const surface of Object.values(d.surfaces))if(!surface||surface.chapterId!==''||!page(surface))return fail();
  }
  if (b.templates !== undefined && (!Array.isArray(b.templates) || b.templates.length > 20 || !b.templates.every(t => t && str(t.id, 100) && str(t.title, 100) && page(t.page)))) return fail();
  if (version === 2 && projectBytes(b) > LIMITS.projectBytes) throw new Error('This project exceeds the 30 MB project budget. Your previously saved library has not been overwritten.');
  // An in-memory upgrade only. Stable IDs, media and user content are retained;
  // IndexedDB is not touched until a real edit is saved successfully.
  return { ...b, version: 2 };
}
