'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { voiceTime } from '@/lib/book-voice';
import s from './illustrated-sound.module.css';

// Only visible waveform cards need PCM. Downsample to limit memory, and
// release decoded samples as soon as we have the envelope.
async function sampleSong(data: string, signal: AbortSignal) {
  const bytes = await (await fetch(data, {signal})).arrayBuffer();
  const buffer = await new OfflineAudioContext(1, 1, 8000).decodeAudioData(bytes);
  if (signal.aborted) return;
  const samples = buffer.getChannelData(0);
  const stride = samples.length / 42;
  const peaks = Array.from({length:42}, (_, i) => {
    let peak = 0;
    for (let j = Math.floor(i * stride); j < (i+1) * stride && j < samples.length; j+=4) {
      peak = Math.max(peak, Math.abs(samples[j]));
    }
    return peak;
  });
  const max = Math.max(.001, ...peaks);
  return peaks.map(n => Math.sqrt(n / max));
}

export function SongStrip({album, source, title, photograph, control, time, duration, seek}: {
  album:boolean; source?:string; title:string; photograph?:CSSProperties; control:ReactNode;
  time:number; duration:number; seek?:(seconds:number)=>void;
}) {
  const [samples, setSamples] = useState<number[]>([]);
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (album || !source || !card.current) return;
    const controller = new AbortController();
    let timer=0;
    const observer=new IntersectionObserver(entries=>{
      window.clearTimeout(timer);
      if (!entries.some(entry=>entry.isIntersecting)) return;
      timer=window.setTimeout(()=>{
        observer.disconnect();
        void sampleSong(source,controller.signal).then(peaks => {
          if (peaks && !controller.signal.aborted) setSamples(peaks);
        }).catch(() => { /* A plain timeline remains usable on unsupported codecs. */ });
      },180);
    });
    observer.observe(card.current);
    return () => {observer.disconnect();window.clearTimeout(timer); controller.abort();};
  }, [album,source]);
  const progress = duration ? Math.min(1, time / duration) : 0;
  return <div ref={card} className={s.song} data-album={album}>
    {album && <span className={s.art} style={photograph}/>}
    <span className={s.songTitle}>{title}</span>
    {control}
    <span className={s.timeline}>
      {!album && samples.length ? <span className={s.bars} aria-hidden>
        {samples.map((n,i)=><i key={i} style={{height:(10+n*90)+'%',opacity:!duration || i<progress*samples.length ? 1:.3}}/>)}
      </span> : <span className={s.rail}><i style={{width:progress*100+'%'}}/></span>}
      {seek && duration>0 && <input type="range" min={0} max={duration} step=".01" aria-label={'Seek on page · '+title}
        value={time} aria-valuetext={voiceTime(time)} onPointerDown={ev=>ev.stopPropagation()}
        onChange={ev=>seek(ev.target.valueAsNumber)}/>}
    </span>
    <span className={s.elapsed}>{voiceTime(time)}{duration>0 && ' / '+voiceTime(duration)}</span>
  </div>;
}
