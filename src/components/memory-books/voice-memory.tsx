'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { voiceEnvelope, voiceTime, type VoiceAsset } from '@/lib/book-voice';
import { interactionKey } from '@/lib/book-surprises';
import type { BookElement, MemoryBookDocument } from '@/lib/memory-books';
import s from './voice-memory.module.css';

type Playback = {
  preview: RefObject<HTMLVideoElement | null>;
  controls?: RefObject<HTMLDivElement | null>;
  id?: string; duration: number; running: boolean; stop: (id: string) => void; playing: boolean; time: number; error: string;
  readTime: () => number;
  setLevel: (percent: number) => void;
  cue: (id: string, data: string) => void;
  toggle: (id: string, asset: Pick<VoiceAsset, 'data'>) => void; seek: (seconds: number) => void;
};
export const VoicePlayback = createContext<Playback | null>(null);

export function VoicePlayer({ scope, children, controls }: { scope: string; children: ReactNode; controls?: Playback["controls"] }) {
  const audio = useRef<HTMLAudioElement>(null);
  const preview = useRef<HTMLVideoElement>(null);
  const gain = useRef<GainNode | null>(null);
  const readTime = useCallback(() => audio.current?.currentTime ?? 0, []);
  const setLevel = useCallback((percent: number) => {
    const element = audio.current;
    if (!element) return;
    const value = percent / 100;
    if (!gain.current) {
      element.volume = value;
      if (Math.abs(element.volume - value) < .001 || !window.AudioContext) return;
      // Mobile Safari may leave media.volume permanently at one. Only route
      // through Web Audio on those devices, on the first knob adjustment.
      const context = new AudioContext();
      gain.current = context.createGain();
      context.createMediaElementSource(element).connect(gain.current).connect(context.destination);
    }
    const node = gain.current;
    node.gain.setTargetAtTime(value, node.context.currentTime, .01);
    if (node.context.state === 'suspended') void (node.context as AudioContext).resume();
  }, []);
  useEffect(() => () => {
    if (gain.current) void (gain.current.context as AudioContext).close();
    gain.current = null;
  }, []);
  const active = useRef<{ key: string; data: string }>(undefined);
  const request = useRef(0);
  const [id, setId] = useState<string>();
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [running, setRunning] = useState(false);
  const [time, setTime] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    const element = audio.current;
    const serial = request;
    return () => {
      serial.current++;
      active.current = undefined;
      element?.pause();
      element?.removeAttribute('src');
      element?.load();
    };
  }, [scope]);
  const stop = useCallback((key: string) => {
    if (active.current?.key !== key) return;
    request.current++;
    active.current = undefined;
    audio.current?.pause();
    audio.current?.removeAttribute('src');
    audio.current?.load();
    setId(undefined);
    setRunning(false);
    setPlaying(false);
    setTime(0);
    setError('');
  }, []);
  useEffect(() => { setId(undefined); setRunning(false); setPlaying(false); setTime(0); setError(''); }, [scope]);

  function cue(key: string, data: string) {
    const element = audio.current;
    if (!element || (active.current?.key === key && active.current.data === data)) return;
    request.current++;
    element.pause();
    setLevel(100);
    active.current = { key, data };
    setId(key);
    setPlaying(false);
    setRunning(false);
    setDuration(0);
    setTime(0);
    setError('');
    element.preload = 'metadata';
    element.src = data;
  }

  function toggle(key: string, asset: Pick<VoiceAsset, 'data'>) {
    preview.current?.pause();
    const element = audio.current;
    if (!element) return;
    cue(key, asset.data);
    if (!element.paused) {
      request.current++;
      element.pause();
      return;
    }
    setError('');
    const attempt = ++request.current;
    void element.play().catch(() => {
      if (attempt === request.current) setError('This recording could not play. Try again or replace the recording.');
    });
  }

  return <VoicePlayback.Provider value={{ preview, controls, readTime, setLevel, id, playing, running, duration, time, error, cue, toggle, stop, seek: seconds => {
    if (audio.current && Number.isFinite(audio.current.duration)) { audio.current.currentTime = seconds; setTime(seconds); }
  } }}>
    <audio ref={audio} data-book-audio preload="none" hidden
      onDurationChange={e => setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
      onPlaying={() => setRunning(true)} onWaiting={() => setRunning(false)}
      onSeeking={() => setRunning(false)}
      onSeeked={e => setRunning(!e.currentTarget.paused && e.currentTarget.readyState >= 3)}
      onError={() => { setRunning(false); setPlaying(false); if (active.current) setError('Could not play this sound. Try another file.'); }}
      onPlay={() => setPlaying(true)} onPause={() => { setPlaying(false); setRunning(false); }} onEnded={() => { setPlaying(false); setRunning(false); }}
      onTimeUpdate={event => setTime(event.currentTarget.currentTime)}/>
    {children}
  </VoicePlayback.Provider>;
}

export function VoiceCard({ element, book, pageId, interactive = false, linear = false }: {
  element: BookElement; book: MemoryBookDocument; pageId: string; interactive?: boolean; linear?: boolean;
}) {
  const design = element.voice!;
  const asset = design.assetId ? book.voiceAssets?.[design.assetId] : undefined;
  const player = useContext(VoicePlayback);
  const key = interactionKey(pageId, element.id);
  const stop = interactive ? player?.stop : undefined;
  useEffect(() => () => stop?.(key), [key, stop]);
  const active = player?.id === key;
  const playing = !!active && !!player?.playing;
  const title = design.title || 'Voice memory';
  const duration = (asset?.durationMs ?? 0) / 1000;

  return <div className={s.voiceCard} data-style={design.style} data-linear={linear || undefined}
    style={{ backgroundColor: element.background, color: element.color }}>
    <div className={s.label}><strong>{title}</strong><small>{asset ? voiceTime(duration) : 'No recording yet'}</small></div>
    {design.style === 'cassette' && <div className={s.tape} aria-hidden="true"><i/><i/></div>}
    {design.style === 'waveform' && asset && <div className={s.wave} aria-hidden="true">
      {voiceEnvelope(asset).map((height, index) => <i key={index} style={{ height: (height * 100) + '%' }}/>)}
    </div>}
    {interactive && asset && player ? <div className={s.playback}>
      <button type="button" aria-label={`${playing ? 'Pause' : 'Play'} ${title}`} onClick={() => player.toggle(key, asset)}>
        <span aria-hidden="true">{playing ? 'Ⅱ' : '▶'}</span><span>{playing ? 'Pause' : 'Play'}</span>
      </button>
      {active && <input type="range" min={0} max={duration} step=".01" value={Math.min(duration, player.time)}
        aria-label={`Seek ${title}`} aria-valuetext={voiceTime(player.time)}
        onChange={event => player.seek(event.target.valueAsNumber)}/>}
      {active && player.error && <span role="alert">{player.error}</span>}
    </div> : asset && <span className={s.printPlay} aria-hidden="true">▷</span>}
    {interactive && design.transcript && <details className={s.transcript}>
      <summary>Transcript</summary><p tabIndex={0}>{design.transcript}</p>
    </details>}
  </div>;
}
