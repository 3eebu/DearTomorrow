'use client';

import { useContext, useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { voiceEnvelope, voiceTime } from '@/lib/book-voice';
import { interactionKey } from '@/lib/book-surprises';
import { songStyle, fonts, type BookElement, type MemoryBookDocument } from '@/lib/memory-books';
import { Cassette, Radio } from './portable-players';
import { Gramophone, MusicBox } from './heirloom-players';
import { SongStrip } from './song-strip';
import { VoicePlayback } from './voice-memory';
import s from './illustrated-sound.module.css';

// Integrate angular speed rather than restarting a CSS animation on every pause.
// Keep the last phase across stops. The audio element owns playback and seeking.
function usePlatter(running: boolean, style: string) {
  const disc = useRef<HTMLDivElement>(null);
  const motor = useRef({ angle: 0, speed: 0 });
  useEffect(() => {
    const node = disc.current;
    if (!node || (!running && !motor.current.speed)) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const state = motor.current;
    let frame = 0;
    let last = performance.now();
    function spin(now: number) {
      if (!node) return;
      const dt = Math.min(.08, Math.max(0, now - last) / 1000);
      last = now;
      // 33 1/3 rpm, with a softer coast than start.
      const next = running ? Math.min(200, state.speed + 400 * dt) : Math.max(0, state.speed - 260 * dt);
      state.angle = (state.angle + (next + state.speed) * dt / 2) % 360;
      state.speed = next;
      node.style.transform = 'rotate(' + state.angle + 'deg)';
      if (next || running) frame = requestAnimationFrame(spin);
    }
    function update() {
      cancelAnimationFrame(frame);
      if (reduced.matches) {
        state.speed = state.angle = 0;
        node?.style.removeProperty('transform');
      } else frame = requestAnimationFrame(spin);
    }
    update();
    reduced.addEventListener('change', update);
    return () => { cancelAnimationFrame(frame); reduced.removeEventListener('change', update); };
  }, [running, style]);
  return disc;
}

function Mark({ playing }: { playing: boolean }) {
  return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d={playing ? 'M5 4h5v16H5zm9 0h5v16h-5z' : 'M6 3l15 9-15 9z'}/>
  </svg>;
}

type Player = NonNullable<React.ContextType<typeof VoicePlayback>>;
function Transport({ title, transcript, player, toggle, close, editing, open, setOpen }: {
  open: boolean; setOpen: (value: boolean) => void;
  title: string; transcript?: string; player: Player; toggle: () => void; close: () => void; editing: boolean;
}) {
  const { duration, time, playing, error } = player;
  const slot = player.controls?.current;
  const dock = useRef<HTMLElement>(null);
  useEffect(() => {
    if (slot && !slot.closest('[data-inline=true]')) dock.current?.scrollIntoView({block:'nearest'});
  }, [slot, open]);
  return createPortal(<section ref={dock} data-embedded={!!slot} className={s.dock} aria-label="Listening controls" data-editing={editing}
    onPointerDown={e => e.stopPropagation()} onClick={e => e.stopPropagation()}>
    <button className={s.pause} type="button" aria-label={playing ? 'Pause sound' : 'Resume sound'} onClick={toggle}>
      <Mark playing={playing}/>
    </button>
    <div className={s.track}>
      <strong title={title}>{title}</strong>
      <input aria-label={'Seek ' + title} type="range" min="0" max={duration} step=".01"
        value={Math.min(duration, time)} disabled={!duration} aria-valuetext={voiceTime(time)}
        style={{'--played':(duration ? time / duration * 100 : 0) + '%'} as CSSProperties}
        onChange={event => player.seek(event.target.valueAsNumber)}/>
      <div><span>{voiceTime(time)}</span><span>{voiceTime(duration)}</span></div>
    </div>
    {transcript && <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>Transcript</button>}
    <button type="button" aria-label="Close listening controls" onClick={close}>×</button>
    {error && <p role="alert">{error}</p>}
    {open && transcript && <p tabIndex={0}>{transcript}</p>}
  </section>, slot ?? document.fullscreenElement ?? document.body);
}

export function IllustratedSound({ element: e, book, pageId, interactive, editing = false }: {
  element: BookElement; book: MemoryBookDocument; pageId: string; interactive: boolean; editing?: boolean;
}) {
  const [showText, setShowText] = useState(false);
  const voice = e.voice;
  const asset = voice?.assetId ? book.voiceAssets?.[voice.assetId] : undefined;
  const data = asset?.data ?? (e.clipId && book.clips?.[e.clipId]);
  const photo = e.assetId && book.assets[e.assetId]?.data;
  const title = voice ? voice.title || 'Voice memory' : e.text || 'Our song';
  const key = interactionKey(pageId, e.id);
  const player = useContext(VoicePlayback);
  const live = interactive && data && player;
  const active = live && live.id === key ? live : null;
  const playing = !!active?.playing;
  const running = !!active?.running;
  const progress = active?.duration ? Math.min(1, active.time / active.duration) : 0;
  const styleName = voice ? 'letter' : songStyle(e);
  const platter = usePlatter((styleName === 'vinyl' || styleName === 'gramophone') && running, styleName);
  const [volume, setVolume] = useState(100);
  const level = styleName === 'radio' ? volume : 100;
  const setLevel = active?.setLevel;
  useEffect(() => { setLevel?.(level); }, [level, setLevel]);
  const stop = live ? live.stop : undefined;
  useEffect(() => () => stop?.(key), [key, data, stop]);
  const play = () => {
    if (!active) setShowText(false);
    if (live) live.toggle(key, { data });
  };
  const envelope = asset ? voiceEnvelope(asset) : [];
  const mark = <span className={s.key}><Mark playing={playing}/></span>;
  const control = live ? <button type="button" className={s.hit} aria-label={(playing ? 'Pause ' : 'Play ') + title}
    onPointerDown={event => event.stopPropagation()} onClick={event => {event.stopPropagation(); play();}}>{mark}</button>
    : data ? <span className={s.hit}>{mark}</span> : null;
  const photograph = photo ? {backgroundImage:'url("' + photo + '")',
    backgroundPosition:e.cropX + '% ' + e.cropY + '%'} : undefined;
  const record = <>
    <div ref={platter} className={s.disc}>
      <span className={s.label} style={photograph}/>
    </div>
    <span className={s.spindle}/>
  </>;
  const lidOpen = !live || (!!active && !active.error && (!active.duration || active.time < active.duration));
  const strip = <div className={s.strip}><span>{title}</span></div>;
  const style = { '--ink': e.color, '--accent': e.borderColor || '#782437', fontFamily: fonts[e.font],
    fontWeight: e.bold ? 700 : 400, fontStyle: e.italic ? 'italic' : 'normal' } as CSSProperties;
  return <div className={s.frame} style={style} data-sound={styleName} data-running={running} data-playing={playing}>
    {voice ? <div className={s.letter}>
      <span className={s.dedication}>{voice.dedication || title}</span>
      {control}
      {asset ? <>
        <div className={s.wave} aria-hidden>
          {envelope.map((level, i) => <i key={i} style={{height: (5 + level * 95) + '%',
            opacity: !active || i < progress * envelope.length ? 1 : .32}}/>)}
        </div>
        {active && <input type="range" className={s.scrub} aria-label="Seek waveform" min={0} step=".01"
          max={asset.durationMs / 1000} value={active.time} aria-valuetext={voiceTime(active.time)}
          onPointerDown={event => event.stopPropagation()} onChange={event => active.seek(event.target.valueAsNumber)}/>}
        {live && voice.transcript ?
          <button type="button" className={s.duration} aria-label={'Read transcript of ' + title}
            title="Transcript" aria-expanded={!!active && showText} onPointerDown={event => event.stopPropagation()}
            onClick={() => { live.cue(key, data); setShowText(!active || !showText); }}>
            {voiceTime(asset.durationMs / 1000)}
          </button> : <span className={s.duration}>{voiceTime(asset.durationMs / 1000)}</span>}
      </> : <span className={s.empty}>No recording yet</span>}
    </div> : styleName === 'album' || styleName === 'waveform' ?
      <SongStrip key={e.clipId} album={styleName === 'album'} source={live ? data || undefined : undefined}
        title={title} photograph={photograph} control={control} time={active?.time ?? 0}
        duration={active?.duration ?? 0} seek={active?.seek}/> :
      styleName === 'cassette' ?
      <Cassette element={e} title={title} photograph={photograph} control={control}
        readTime={active?.readTime} running={running} duration={active?.duration ?? 0} progress={progress}/>
      : <div className={s.single}>
      {styleName === 'music-box' ?
        <MusicBox control={control} finish={e.boxFinish} running={running} open={lidOpen}/> :
      styleName === 'gramophone' ?
        <Gramophone control={control} finish={e.wood} running={running} progress={progress} record={record}/> :
      styleName === 'radio' ?
        <Radio finish={e.radioFinish} progress={progress} control={control} volume={volume}
          changeVolume={live ? setVolume : undefined}/> :
      <div className={s.deck}>
        <div className={s.wood} data-wood={e.wood}/>
        <div className={s.rim}>{record}</div>
        <i className={s.pivot}/>
        <i className={s.arm} style={{ transform: 'rotate(' + (running ? -5 + progress * 14 : -11) + 'deg)' }}/>
        {control}
      </div>}
      {strip}
    </div>}
    {active && <Transport player={active} editing={editing} title={title} transcript={voice?.transcript}
      open={showText} setOpen={setShowText} toggle={play} close={() => active.stop(key)}/>}
  </div>;
}
