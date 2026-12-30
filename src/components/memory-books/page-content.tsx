'use client';
/* Local, resized data images are rendered directly; no external image service is used. */
/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from 'react';
import { fonts, songStyle, type BookElement, type BookPage, type MemoryBookDocument } from '@/lib/memory-books';
import s from './memory-books.module.css';
import { CreativeGraphic, Drawing, PaperBackground } from './creative-objects';
import { PaperSurprise, useInteraction } from './paper-surprise';
import { surpriseOverlapsStrip } from '@/lib/book-surprises';
import { IllustratedSound } from './illustrated-sound';
import { ClipCard } from './clip-card';
import { VoiceCard } from './voice-memory';

function LegacyNote({ element, interactive, pageId }: { element: BookElement; interactive: boolean; pageId?: string }) {
  const [state, setState] = useInteraction(pageId ?? '', element.id);
  const content = state.opened || (!interactive && pageId === undefined) ? element.text :
    <><span className={s.noteFold}/><em>Open a little note ↗</em></>;
  const style = { background: element.background };
  return interactive ? <button type="button" className={s.note} style={style} aria-expanded={!!state.opened}
    onClick={() => setState({ opened: !state.opened })}>{content}</button> : <div className={s.note} style={style}>{content}</div>;
}

export function ElementContent({ element: e, book, interactive = false, pageId, editing = false }: {
  element: BookElement; book: MemoryBookDocument; interactive?: boolean; pageId?: string; editing?: boolean;
}) {
  if (e.surprise) return <PaperSurprise element={e} book={book} interactive={interactive} pageId={pageId ?? ''}
    front={e.surprise.type === 'reverse' ? <Photograph element={e} book={book}/> : undefined}/>;
  if (songStyle(e) !== 'ticket' || e.voice?.style === 'folded') return <IllustratedSound element={e} book={book} pageId={pageId ?? ''}
    interactive={interactive || editing} editing={editing}/>;
  if (e.clipId && book.clips?.[e.clipId]) return <ClipCard element={e} data={book.clips[e.clipId]} interactive={interactive} editing={editing}/>;
  if (e.voice) return <VoiceCard element={e} book={book} pageId={pageId ?? ''} interactive={interactive}/>;
  if (e.kind === 'drawing') return <Drawing strokes={e.strokes || []}/>;
  if (e.kind === 'shape' || e.kind === 'sticker') return <CreativeGraphic element={e}/>;
  if (e.kind === 'text') return <div data-writing className={s.words} style={{ padding: `${e.padding ?? 0}cqw`, background: e.textBackground ? e.background : undefined, textShadow: e.textShadow ? '.04em .08em .12em #30221e35' : undefined, display: 'flex', flexDirection: 'column', justifyContent: e.verticalAlign === 'center' ? 'center' : e.verticalAlign === 'bottom' ? 'flex-end' : 'flex-start' }}><div style={{textDecoration:!e.runs && e.underline ? "underline" : undefined}}>{e.runs ? e.runs.map((r, i) => <span key={i} style={{ fontWeight: r.bold === undefined ? undefined : r.bold ? 700 : 400, fontStyle: r.italic === undefined ? undefined : r.italic ? 'italic' : 'normal', textDecoration: (r.underline ?? e.underline) ? 'underline' : undefined, color: r.color }}>{r.text}</span>) : e.text}</div></div>;
  if (e.kind === 'note') return <LegacyNote element={e} interactive={interactive} pageId={pageId}/>;
  return <Photograph element={e} book={book}/>;
}

function Photograph({ element: e, book }: { element: BookElement; book: MemoryBookDocument }) {
  const image = e.assetId && book.assets[e.assetId];
  const framed = e.kind === 'polaroid';
  return <><div className={framed ? s.polaroid : s.photo} style={{ background: framed || !image ? e.background : 'transparent', borderRadius: `${e.radius ?? 0}%`, border: e.border !== undefined ? `${e.border * .1}cqw solid ${e.borderColor || e.color}` : undefined, boxShadow: e.shadow !== undefined ? `0 ${e.shadow * .7}cqw ${e.shadow * 1.4}cqw #30231b35` : undefined, padding: framed && e.frameMargin !== undefined ? `${e.frameMargin}%` : undefined, flexDirection: e.captionPosition === 'top' ? 'column-reverse' : undefined }}>
    <div className={s.photoWell} style={{background:image ? 'transparent' : undefined}}>{image ? <img src={image.data} alt={e.text || image.name || 'A personal memory'} draggable={false} style={{ objectPosition: `${e.cropX}% ${e.cropY}%`, objectFit: e.fit ?? 'cover', transform: `scale(${(e.flipX ? -1 : 1) * (e.imageZoom ?? 1)},${(e.flipY ? -1 : 1) * (e.imageZoom ?? 1)})`, transformOrigin: `${e.cropX}% ${e.cropY}%`, filter: e.filter === 'sepia' ? 'sepia(.65)' : e.filter === 'mono' ? 'grayscale(1)' : e.filter === 'warm' ? 'sepia(.2) saturate(.8)' : undefined }}/>: <div className={s.photoPlaceholder}><svg viewBox="0 0 100 80" aria-hidden="true"><path d="M10 65 36 35 54 52 68 29 92 65M63 16a7 7 0 1 0 14 0a7 7 0 1 0-14 0" fill="none" stroke="currentColor" strokeWidth="1"/></svg><span>Your photograph, here</span></div>}</div>
    {framed && e.captionMargin!==0 && <div className={s.photoCaption} style={{ lineHeight:e.lineHeight ?? 1.15, justifyContent:e.align === 'left' ? 'flex-start' : e.align === 'right' ? 'flex-end' : 'center', height: e.captionMargin !== undefined ? `${e.captionMargin}%` : undefined, minHeight: e.captionMargin !== undefined ? `${e.captionMargin}%` : undefined }}>{e.text}</div>}
    {!!e.grain && <i aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: e.grain * .15, backgroundImage: 'repeating-linear-gradient(23deg,#453b2b33 0 1px,transparent 1px 3px)' }}/>}
    {e.dateLabel && <small style={{ position: 'absolute', bottom: '3%', right: '6%', fontSize: '.7em' }}>{e.dateLabel}</small>}
  </div>{e.tape && <span aria-hidden="true" style={{ position: 'absolute', left: '30%', top: '-6%', width: '40%', height: '12%', opacity: .8, background: 'repeating-linear-gradient(82deg,#fdf2bc33 0 1px,transparent 1px 3px),linear-gradient(104deg,#d5af6d,#f1dcac 44%,#d2ad6b)', transform: 'rotate(-4deg)', clipPath: 'polygon(2% 0,100% 3%,97% 18%,100% 39%,98% 63%,100% 76%,97% 100%,0 97%,2% 78%,0 57%,3% 34%,0 13%)' }}/>}</>;
}
export function elementStyle(e: BookElement): CSSProperties {
  return { left: `${e.x}%`, top: `${e.y}%`, width: `${e.width}%`, height: `${e.height}%`, transform: `rotate(${e.rotation}deg)`, opacity: e.opacity, color: e.color, fontFamily: fonts[e.font], fontSize: `${e.fontSize}cqw`, textAlign: e.align, fontWeight: e.bold ? 700 : undefined, fontStyle: e.italic ? 'italic' : undefined, textDecoration: e.kind !== 'text' && e.underline ? 'underline' : undefined, lineHeight: e.lineHeight ?? 1.5, letterSpacing: `${e.letterSpacing ?? 0}em`, display: e.hidden ? 'none' : undefined, pointerEvents: e.kind === 'drawing' ? 'none' : undefined };
}
export function PageContent({ page, book, interactive = false, strip, editing = false }: {
  page?: BookPage; book: MemoryBookDocument; interactive?: boolean; strip?: [left: number, right: number]; editing?: boolean;
}) {
  const elements = strip ? page?.elements.filter(element => !element.hidden &&
    surpriseOverlapsStrip(element, book.widthMm / book.heightMm, strip[0], strip[1])) : page?.elements;
  return <div className={s.paper} style={{backgroundColor:page?.paper||'#eee5d4'}}><PaperBackground page={page} book={book}/>
    {page ? elements?.map(e => <div key={e.id} className={s.object} style={elementStyle(e)}
      data-surprise-object={e.surprise ? true : undefined}>
      <ElementContent element={e} book={book} pageId={page.id} interactive={interactive && !e.hidden} editing={editing && !strip && !e.hidden}/>
    </div>) : <div className={s.endpaper}><span>Dear Tomorrow.</span><em>{book.dedication || 'For all the things that stay.'}</em></div>}
  </div>;
}
