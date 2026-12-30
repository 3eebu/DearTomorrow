'use client';
import { boxFinishes, finishes, shells, songStyle, tapeStickers, fonts, type BookElement, type BookPage, type MemoryBookDocument } from '@/lib/memory-books';
import { isStationery } from '@/lib/stationery';
import { editText, formatRange } from '@/lib/studio-content';
import { VoicePlayback } from './voice-memory';
import { interactionKey } from '@/lib/book-surprises';
import { useContext, useRef } from 'react';
import type { SurpriseKind } from '@/lib/book-surprises';
import { SurpriseInspector } from './surprise-inspector';
import { VoiceInspector } from './voice-inspector';
import { FilmInspector } from './film';
import { SoundTools } from './sound-tools';
import { placeSound, playerPatch } from '@/lib/studio-document';
import type { VoiceAsset } from '@/lib/book-voice';
import s from './studio.module.css';

function ListenOnPage({ id, data }: { id: string; data: string }) {
  const audio = useContext(VoicePlayback);
  if (!audio) return null;
  return <button type="button" onClick={() => audio.toggle(id, { data })}>
    {audio.id === id && audio.playing ? 'Pause on page' : 'Listen on page'}
  </button>;
}

export function StudioInspector({ book, page, selected: e, patch, changePage, commit, upload, continueText, allowSurprises, uploadHidden, onVoice, cloud }: {
  book: MemoryBookDocument; page: BookPage; selected?: BookElement; patch: (p: Partial<BookElement>, key?: string) => void;
  changePage: (p: BookPage, key?: string) => void; commit: (b: MemoryBookDocument, key?: string) => void; upload: () => void; continueText: () => void;
  cloud: boolean; allowSurprises: boolean; onVoice: (asset?: VoiceAsset) => void; uploadHidden: (type: SurpriseKind, itemId?: string) => void;
}) {
  const selection = useRef({ start: 0, end: 0 });
  const field = (label: string, key: keyof BookElement, min: number, max: number, fallback: number, step = .1) => e && <label>{label}<input type="number" min={min} max={max} step={step} value={Number(Number(e[key] ?? fallback).toFixed(2))} disabled={e.locked} onChange={ev => { const n = ev.target.valueAsNumber; if (Number.isFinite(n)) patch({ [key]: Math.max(min, Math.min(max, n)) }, `${e.id}:${key}`); }}/></label>;
  const check = (label: string, key: keyof BookElement) => e && <label className={s.check}><input type="checkbox" checked={!!e[key]} disabled={e.locked} onChange={ev => patch({ [key]: ev.target.checked })}/>{label}</label>;
  const colour = (label: string, key: 'color' | 'background' | 'borderColor', fallback = '#493b34') => e && <label>{label}<input type="color" value={e[key] || fallback} disabled={e.locked} onChange={ev => patch({ [key]: ev.target.value }, `${e.id}:${key}`)}/></label>;
  const style = e && songStyle(e);
  const record = style === 'vinyl' || style === 'gramophone';
  const folded = e?.voice?.style === 'folded';
  const sound = e?.clipId ? book.clips?.[e.clipId] : e?.voice?.assetId ? book.voiceAssets?.[e.voice.assetId]?.data : undefined;
  function format(key: 'bold' | 'italic' | 'underline') {
    if (!e) return;
    const { start, end } = selection.current;
    if (end > start && e.kind === 'text') {
      const existing = e.runs || [{ text: e.text }];
      let pos = 0; const at = existing.find(r => { pos += r.text.length; return pos > start; });
      patch({ runs: formatRange(e.text, e.runs, start, end, { [key]: !(at?.[key] ?? e[key]) }) });
    } else patch({ [key]: !e[key] });
  }
  return <div className={s.inspectorContent}>
    {e ? <>
      <span className={s.kicker}>{e.kind} · {e.locked ? 'Locked' : 'Make it yours'}</span>
      {e.kind === 'photo' && <label>Image description<textarea maxLength={20000} rows={3} value={e.text} disabled={e.locked} onChange={ev=>patch({text:ev.target.value},`${e.id}:description`)}/></label>}
      {e.kind === 'note' && !e.surprise && colour('Note paper', 'background')}
      {e.kind === 'shape' && e.shape === 'rectangle' && field('Corner radius', 'radius', 0, 50, 0, 1)}
      {e.kind==='sticker' && e.sticker==='dated-postmark' && <>
        <label>Postmark place<input maxLength={24} disabled={e.locked} value={e.text} onChange={ev=>patch({text:ev.target.value},e.id+':place')}/></label>
        <label>Postmark date<input type="date" disabled={e.locked} value={e.dateLabel || ''} onChange={ev=>patch({dateLabel:ev.target.value},e.id+':date')}/></label>
      </>}
      {e.kind==='sticker' && ['dated-postmark','always-yours','love-you'].includes(e.sticker || '') && colour('Ink colour','color')}
      <label>Layer name<input disabled={e.locked} maxLength={100} value={e.name || ''} placeholder={e.kind} onChange={ev => patch({ name: ev.target.value }, `${e.id}:name`)}/></label>
      {(e.kind === 'photo' || e.kind === 'polaroid' || (allowSurprises && e.surprise)) &&
        <p className={s.help}>{cloud ? 'Photographs save with this book in My Space.' : 'Photographs save with this book in this browser.'}</p>}
      {allowSurprises && <SurpriseInspector element={e} book={book} patch={patch} upload={uploadHidden}/>}
      {e.clipId && <>
        <label>Playback title<input maxLength={100} value={e.text} disabled={e.locked} onChange={ev=>patch({text:ev.target.value},'clip-title')}/></label>
        {sound?.startsWith('data:audio/') && <label>Player style<select disabled={e.locked} value={style}
          onChange={event => patch(playerPatch(book, e, event.target.value as ReturnType<typeof songStyle>))}>
          <option value="vinyl">Vinyl record</option><option value="cassette">Cassette</option>
          <option value="radio">Vintage radio</option><option value="music-box">Music box</option>
          <option value="gramophone">Gramophone</option><option value="album">Music card</option>
          <option value="waveform">Waveform</option><option value="ticket">Classic ticket</option>
        </select></label>}
        {style === 'music-box' && <label>Box finish<select disabled={e.locked} value={e.boxFinish ?? 'sage'} onChange={ev=>patch({boxFinish:ev.target.value as BookElement['boxFinish']})}>
          {Object.entries(boxFinishes).map(([id,name])=><option key={id} value={id}>{name}</option>)}
        </select></label>}
        {record && <label>Wood finish<select disabled={e.locked} value={e.wood ?? 'walnut'} onChange={ev=>patch({wood:ev.target.value as BookElement['wood']})}>
          <option value="walnut">Walnut</option><option value="oak">Honey oak</option>
          <option value="rosewood">Rosewood</option><option value="ebony">Ebony</option>
        </select></label>}
        {style === 'cassette' && <>
          <label>Shell colour<select disabled={e.locked} value={e.shell ?? 'sage'} onChange={ev=>patch({shell:ev.target.value as BookElement['shell']})}>
            {Object.entries(shells).map(([id,name])=><option key={id} value={id}>{name}</option>)}
          </select></label>
          <label>Label sticker<select disabled={e.locked} value={e.tapeSticker ?? ''} onChange={ev=>patch({tapeSticker:ev.target.value as BookElement['tapeSticker'] || undefined})}>
            <option value="">No sticker</option>
            {Object.entries(tapeStickers).map(([id,name])=><option key={id} value={id}>{name}</option>)}
          </select></label>
        </>}
        {style === 'radio' && <>
          <label>Radio finish<select disabled={e.locked} value={e.radioFinish ?? 'burgundy'} onChange={ev=>patch({radioFinish:ev.target.value as BookElement['radioFinish']})}>
            {Object.entries(finishes).map(([id,name])=><option key={id} value={id}>{name}</option>)}
          </select></label>
          <p className={s.help}>Press the left knob to play. Drag the right knob up or down for volume.</p>
        </>}
        {(record || style === 'cassette' || style === 'album') && <>
          <label>{record ? 'Centre label' : 'Label photograph'}<select disabled={e.locked} value={e.assetId || ''} onChange={ev=>patch({assetId:ev.target.value || undefined})}>
            <option value="">{record ? 'Mountain print' : style === 'album' ? 'Daybreak' : 'No photograph'}</option>
            {Object.entries(book.assets).map(([id,photo])=><option key={id} value={id}>{photo.name}</option>)}
          </select></label>
          <button disabled={e.locked} onClick={upload}>Choose label photograph</button>
          {e.assetId && <div className={s.fields}>{field('Pan across','cropX',0,100,50,1)}{field('Pan down','cropY',0,100,50,1)}</div>}
        </>}
        {style === 'ticket' && <div className={s.fields}>{colour('Card paper', 'background')}{colour('Card ink', 'color')}</div>}
        {book.clips?.[e.clipId]?.startsWith('data:video/') ?
          <FilmInspector key={e.id} element={e} data={book.clips[e.clipId]} patch={patch}/> :
          style === 'ticket' && <audio key={e.clipId} style={{width:'100%'}} src={book.clips?.[e.clipId]} controls preload="metadata"/>}
        {!e.locked && book.clips?.[e.clipId]?.startsWith('data:audio/') &&
          <SoundTools key={e.id} cloud={cloud} replacing={{title:e.text}}
            onAdd={sound => commit(placeSound(book, page.id, sound, e.id).next)}/>}
      </>}
      {(folded || style !== 'ticket') && <>
        <label>Handwriting<select disabled={e.locked} value={e.font !== 'hand' ? 'book' : e.bold ? 'bold' : e.italic ? 'slant' : 'hand'}
          onChange={ev=>patch({font:ev.target.value==='book'?'serif':'hand',bold:ev.target.value==='bold',italic:ev.target.value==='slant'})}>
          <option value="hand">Soft pencil</option><option value="bold">Bold pen</option>
          <option value="slant">Slanted script</option><option value="book">Book serif</option>
        </select></label>
        <div className={s.fields}>{colour('Ink','color')}{colour(folded?'Waveform':record?'Label ring & play':'Play symbol','borderColor','#782437')}</div>
        {sound && <ListenOnPage id={interactionKey(page.id,e.id)} data={sound}/>}
      </>}
      {e.voice && <>{!folded && <div className={s.fields}>{colour('Card paper', 'background')}{colour('Card ink', 'color')}</div>}
        <VoiceInspector cloud={cloud} key={e.id} element={e} book={book} onChange={patch} onRecording={onVoice}/></>}
      {(e.kind === 'photo' || e.kind === 'polaroid') && <><label>Use a saved photograph<select disabled={e.locked} value={e.assetId || ''} onChange={ev => patch({ assetId: ev.target.value || undefined })}><option value="">Choose from this book…</option>{Object.entries(book.assets).map(([id, asset]) => <option key={id} value={id}>{asset.name}</option>)}</select></label><button disabled={e.locked} onClick={upload}>{e.assetId ? 'Replace photograph' : 'Choose photograph'} ↗</button></>}
      {['text', 'note', 'polaroid'].includes(e.kind) && !(e.kind === 'note' && e.surprise) && <details open={e.kind === 'text' || e.kind === 'note'}><summary>Writing & caption</summary><label>{e.kind === 'text' || e.kind === 'note' ? 'Your words' : 'Caption / image description'}<textarea rows={5} maxLength={20000} value={e.text} disabled={e.locked} onSelect={ev => { selection.current = { start: ev.currentTarget.selectionStart, end: ev.currentTarget.selectionEnd }; }} onChange={ev => patch({ text: ev.target.value, runs: editText(e.text, ev.target.value, e.runs) }, `${e.id}:text`)}/></label>
      <p className={s.help}>Double-click writing on the page to edit. Select words here to format just that passage.</p>
      <div className={s.actionRow}>{(['bold', 'italic', 'underline'] as const).map((key, i) => <button key={key} disabled={e.locked} aria-label={key} aria-pressed={!!e[key]} onMouseDown={ev => ev.preventDefault()} onClick={() => format(key)}>{['B', 'I', 'U'][i]}</button>)}</div>
      <label>Writing style<select disabled={e.locked} value={e.font} onChange={ev => patch({ font: ev.target.value as BookElement['font'] })}>{Object.keys(fonts).map(f => <option key={f} value={f}>{({ serif: 'Classic book · Georgia', sans: 'Clean sans · Arial', hand: 'Handwritten · Caveat', mono: 'Typewriter · Courier' })[f]}</option>)}</select></label>
      <div className={s.fields}>{field('Type size (% page)', 'fontSize', 1, 20, 4)}{colour('Ink', 'color')}<label>Align<select value={e.align} disabled={e.locked} onChange={ev => patch({ align: ev.target.value as BookElement['align'] })}><option>left</option><option>center</option><option>right</option></select></label>{e.kind === 'text' && <label>Vertical<select disabled={e.locked} value={e.verticalAlign ?? 'top'} onChange={ev => patch({ verticalAlign: ev.target.value as BookElement['verticalAlign'] })}><option>top</option><option>center</option><option>bottom</option></select></label>}</div>
      <details><summary>Spacing & writing surface</summary><div className={s.fields}>{field('Line spacing', 'lineHeight', .6, 3, 1.5)}{field('Letter spacing (em)', 'letterSpacing', -.2, 1, 0, .01)}{e.kind === 'text' && <>{field('Padding (% page)', 'padding', 0, 20, 0)}{colour('Paper behind text', 'background')}</>}</div>{e.kind === 'text' && <>{check('Show text background', 'textBackground')}{check('Soft text shadow', 'textShadow')}</>}{e.kind === 'text' && <button disabled={e.locked} onClick={continueText}>Continue on a new page ↗</button>}</details></details>}
      {(e.kind === 'photo' || e.kind === 'polaroid') && <>
        <details open><summary>Crop & photograph</summary><div className={s.fields}>{field('Pan left / right', 'cropX', 0, 100, 50, 1)}{field('Pan up / down', 'cropY', 0, 100, 50, 1)}{field('Crop zoom', 'imageZoom', 1, 5, 1)}<label>Fit<select value={e.fit ?? 'cover'} disabled={e.locked} onChange={ev => patch({ fit: ev.target.value as BookElement['fit'] })}><option value="cover">Fill</option><option value="contain">Fit entire photo</option></select></label></div>{check('Flip horizontally', 'flipX')}{check('Flip vertically', 'flipY')}<label>Photo tone<select disabled={e.locked} value={e.filter ?? 'none'} onChange={ev => patch({ filter: ev.target.value as BookElement['filter'] })}><option value="none">Original</option><option value="warm">Soft warmth</option><option value="sepia">Vintage sepia</option><option value="mono">Black & white</option></select></label></details>
        {e.kind === 'polaroid' && <details open><summary>Instant photograph frame</summary><label>Frame style<select value={e.frame ?? 'classic'} disabled={e.locked} onChange={ev => { const frame = ev.target.value as BookElement['frame']; const presets = { classic: [5, 17, '#fffaf0', 45, 52], vintage: [7, 21, '#e8dec7', 45, 52], wide: [4, 17, '#fffaf0', 62, 43], mini: [6, 24, '#fffaf0', 30, 45], retro: [8, 18, '#dfd6bd', 47, 49], thin: [2, 9, '#faf7f1', 48, 48], custom: [5, 17, e.background, e.width, e.height] }[frame!]; patch({ frame, frameMargin: Number(presets[0]), captionMargin: Number(presets[1]), background: String(presets[2]), width: Number(presets[3]), height: Number(presets[4]) }); }}>{['classic', 'vintage', 'wide', 'mini', 'retro', 'thin', 'custom'].map(v => <option key={v}>{v}</option>)}</select></label><div className={s.fields}>{colour('Frame colour', 'background')}{field('Frame width (%)', 'frameMargin', 0, 20, 5, 1)}{field('Caption area (%)', 'captionMargin', 0, 40, 17, 1)}{field('Paper grain', 'grain', 0, 1, 0)}</div><label>Caption position<select disabled={e.locked} value={e.captionPosition ?? 'bottom'} onChange={ev => patch({ captionPosition: ev.target.value as BookElement['captionPosition'] })}><option>bottom</option><option>top</option></select></label><label>Date label<input disabled={e.locked} maxLength={100} value={e.dateLabel || ''} onChange={ev => patch({ dateLabel: ev.target.value }, `${e.id}:date`)}/></label>{check('Attach a little tape', 'tape')}</details>}
      </>}
      {(e.kind === 'shape' || (e.kind === 'sticker' && !isStationery(e.sticker))) && <div className={s.fields}>{colour('Fill / paper', 'background')}{colour('Line / ink', 'color')}{field('Stroke width', 'strokeWidth', .1, 10, 1.2)}{check('Outline only', 'fillNone')}</div>}
      {e.kind === 'drawing' && <details open><summary>Editable drawing strokes · {e.strokes?.length || 0}</summary>{e.strokes?.map((stroke, i) => <div key={stroke.id} className={s.strokeRow}><label>Stroke {i + 1}<input aria-label={`Stroke ${i + 1} color`} type="color" value={stroke.color} disabled={e.locked} onChange={ev => patch({ strokes: e.strokes!.map(v => v.id === stroke.id ? { ...v, color: ev.target.value } : v) })}/></label><button disabled={e.locked} onClick={() => patch({ strokes: e.strokes!.filter(v => v.id !== stroke.id) })}>Remove</button></div>)}</details>}
      <details><summary>Position & dimensions</summary><div className={s.fields}>{field('Left (%)', 'x', -100, 200, 0)}{field('Top (%)', 'y', -100, 200, 0)}{field('Width (%)', 'width', 1, 200, 40)}{field('Height (%)', 'height', 1, 200, 40)}{field('Rotation (°)', 'rotation', -180, 180, 0, 1)}{field('Opacity', 'opacity', 0, 1, 1, .05)}</div>{check('Lock aspect ratio', 'aspectLocked')}</details>
      {(e.kind === 'photo' || e.kind === 'polaroid') && <details><summary>Edges & shadow</summary><div className={s.fields}>{field('Corner radius (%)', 'radius', 0, 50, 0, 1)}{field('Border', 'border', 0, 10, 0)}{colour('Border colour', 'borderColor')}{field('Shadow strength', 'shadow', 0, 1, .3)}</div></details>}
    </> : <><span className={s.kicker}>A little room for everything</span><h3>A page of your own.</h3><p className={s.help}>Choose writing, a photograph, or something small from the collection. Shift-click to select several objects.</p></>}
  </div>;
}

export function PagePaperSettings({ book, page, changePage, commit }: {
  book: MemoryBookDocument; page: BookPage; changePage: (page: BookPage, group?: string) => void;
  commit: (book: MemoryBookDocument) => void;
}) {
  return <div className={s.inspectorContent}><div className={s.swatches}>{['#f6efdf','#fffdf8','#f3e6ce','#e6eadf','#eee0da','#e2e7ec'].map(color => <button key={color} aria-label={`Paper ${color}`} style={{ background: color }} onClick={() => changePage({ ...page, paper: color })}/>)}</div><label>Custom colour<input type="color" value={page.paper} onChange={ev => changePage({ ...page, paper: ev.target.value }, 'paper')}/></label><label>Material<select value={page.texture} onChange={ev => changePage({ ...page, texture: ev.target.value as BookPage['texture'] }, 'texture')}>{['plain', 'grain', 'handmade', 'vintage', 'lines', 'dots', 'graph', 'pattern'].map(t => <option key={t}>{t}</option>)}</select></label><label>Texture strength<input type="range" min="0" max="1" step=".05" value={page.textureStrength ?? .35} onChange={ev => changePage({ ...page, textureStrength: Number(ev.target.value) }, 'texture-strength')}/></label><label className={s.check}><input type="checkbox" checked={!!page.gradient} onChange={ev => changePage({ ...page, gradient: ev.target.checked ? '#ead4d6' : undefined })}/>Subtle gradient</label>{page.gradient && <label>Second colour<input type="color" value={page.gradient} onChange={ev => changePage({ ...page, gradient: ev.target.value }, 'gradient')}/></label>}<label>Personal background<select value={page.backgroundAssetId || ''} onChange={ev => changePage({ ...page, backgroundAssetId: ev.target.value || undefined })}><option value="">No photograph</option>{Object.entries(book.assets).map(([id,a]) => <option key={id} value={id}>{a.name}</option>)}</select></label>{page.backgroundAssetId && <div className={s.fields}>{(['backgroundX','backgroundY'] as const).map(key => <label key={key}>{key === 'backgroundX' ? 'Background left/right' : 'Background up/down'}<input type="range" min="0" max="100" value={page[key] ?? 50} onChange={ev => changePage({ ...page, [key]: Number(ev.target.value) }, key)}/></label>)}</div>}<button onClick={() => commit({ ...book, pages: book.pages.map(p => ({ ...p, paper: page.paper, texture: page.texture, textureStrength: page.textureStrength, gradient: page.gradient, backgroundAssetId: page.backgroundAssetId, backgroundX: page.backgroundX, backgroundY: page.backgroundY })) })}>Apply this paper to every page</button>
  </div>;
}
