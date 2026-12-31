'use client';

import { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { StationeryDialog } from '@/components/stationery-dialog';
import type { BookElement } from '@/lib/memory-books';
import { voiceTime } from '@/lib/book-voice';
import { VoicePlayback } from './voice-memory';
import s from './clip-card.module.css';

type Cut = NonNullable<BookElement['film']>;
type Source = {element:BookElement; data:string};

export function FilmInspector({element, data, patch}: Source & {
  patch:(change:Partial<BookElement>, key?:string)=>void;
}) {
  const fallback = useRef<HTMLVideoElement>(null);
  const audio = useContext(VoicePlayback);
  const video = audio?.preview ?? fallback;
  const [time,setTime] = useState(0);
  const [duration,setDuration] = useState(0);
  const film = element.film;
  const cursor = Math.round(time*100)/100;
  const update = (value:Partial<Cut>) => {
    video.current?.pause();
    patch({film:{caption:'', start:0, ...film, ...value}});
  };
  return <>
    <video ref={video} style={{width:'100%'}} src={data} playsInline controls preload="metadata"
      onPlay={()=>{ if (audio?.id) audio.stop(audio.id); }}
      onDurationChange={ev=>setDuration(Number.isFinite(ev.currentTarget.duration)?ev.currentTarget.duration:0)}
      onTimeUpdate={ev=>setTime(ev.currentTarget.currentTime)} onSeeked={ev=>setTime(ev.currentTarget.currentTime)}/>
    {!film ? <button disabled={element.locked} onClick={()=>patch({film:{start:0,caption:''},
      height:Math.min(75,element.height*2.875),aspectLocked:true})}>Show a film frame</button> : <>
      <label>Film caption<textarea disabled={element.locked} maxLength={500} value={film.caption}
        onChange={ev=>patch({film:{...film,caption:ev.target.value}},element.id+':caption')}/></label>
      <p>Pause or scrub above to choose a frame or trim playback. The full file stays in the book.</p>
      <button disabled={element.locked || !duration} onClick={()=>update({poster:cursor})}>Use this frame as poster</button>
      <p>Play from {voiceTime(film.start)} to {film.end === undefined ? 'the end' : voiceTime(film.end)}</p>
      <button disabled={element.locked || cursor >= (film.end ?? duration)-.05} onClick={()=>update({start:cursor})}>Start here</button>
      <button disabled={element.locked || cursor <= film.start+.05} onClick={()=>update({end:cursor})}>End here</button>
      <button disabled={element.locked} onClick={()=>update({start:0,end:undefined,poster:undefined})}>Reset film</button>
    </>}
  </>;
}

// Keep one small still on the page. Release the decoder and original video
// buffer as soon as the frame is ready, including when a page is turned.
function Still({data, at}: {data:string; at:number}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const target=canvas.current;
    if (!target) return;
    const clip=document.createElement('video');
    clip.muted=true;
    clip.playsInline=true;
    const release=()=>{
      clip.onloadeddata=clip.onseeked=clip.onerror=null;
      clip.removeAttribute('src');
      clip.load();
    };
    const draw=()=>{
      const ratio=Math.min(1,800/Math.max(clip.videoWidth,clip.videoHeight));
      target.width=Math.round(clip.videoWidth*ratio);
      target.height=Math.round(clip.videoHeight*ratio);
      target.getContext('2d')?.drawImage(clip,0,0,target.width,target.height);
      release();
    };
    clip.onerror=release;
    clip.onloadeddata=()=>{
      // A re-encoded cut can signal loadeddata at zero before the first frame
      // can be painted. Seek into that frame and wait for the decoder.
      if (Number.isFinite(clip.duration) && clip.duration > 0) {
        clip.onseeked=draw;
        clip.currentTime=Math.min(Math.max(.001,at),Math.max(.001,clip.duration-.04));
      } else draw();
    };
    const observer=new IntersectionObserver(entries=>{
      if (!entries.some(entry=>entry.isIntersecting)) return;
      observer.disconnect();
      clip.src=data;
    });
    observer.observe(target);
    return ()=>{observer.disconnect();release();};
  },[data,at]);
  return <canvas aria-hidden ref={canvas}/>;
}

export function Film({element, data, film, title, interactive, editing}: Source & {
  film:Cut; title:string; interactive:boolean; editing:boolean;
}) {
  const [open,setOpen]=useState(false);
  const [failed,setFailed]=useState(false);
  const audio=useContext(VoicePlayback);
  const video=useRef<HTMLVideoElement>(null);
  function launch() {
    audio?.preview.current?.pause();
    if (audio?.id) audio.stop(audio.id);
    setFailed(false);
    setOpen(true);
  }
  function constrain(v:HTMLVideoElement) {
    if (v.currentTime<film.start-.02 && film.start<v.duration) v.currentTime=film.start;
    if (film.end!==undefined && v.currentTime>=film.end) {
      v.pause();
      v.currentTime=film.start;
    }
  }
  useEffect(()=>{
    const clip=video.current;
    if (!open || !clip || film.end===undefined) return;
    // timeupdate alone may fire a quarter second after the chosen cut.
    const end=film.end;
    let timer=0;
    const schedule=()=>{
      window.clearTimeout(timer);
      if (clip.paused || clip.seeking || clip.playbackRate<=0) return;
      const left=(end-clip.currentTime)/clip.playbackRate;
      if (left>0) timer=window.setTimeout(schedule,Math.max(16,left*1000));
      else {clip.pause();clip.currentTime=film.start;}
    };
    const events=['playing','seeked','ratechange','pause'];
    events.forEach(name=>clip.addEventListener(name,schedule));
    schedule();
    return ()=>{
      window.clearTimeout(timer);
      events.forEach(name=>clip.removeEventListener(name,schedule));
    };
  },[open,film.start,film.end]);
  return <>
    <div className={s.film} data-film style={{backgroundColor:element.background,color:element.color}}>
      <div className={s.negative}>
        {(interactive || editing) && <Still data={data} at={film.poster ?? film.start}/>}
        {interactive || editing ?
          <button type="button" data-editing={editing} aria-label={'Play '+title}
            onPointerDown={ev=>ev.stopPropagation()} onClick={ev=>{ev.stopPropagation();launch();}}><i>▶</i></button> :
          <i>▶</i>}
      </div>
      <span>{title}</span>
    </div>
    {open && createPortal(<StationeryDialog title={title} size="wide" className={s.cinema} dismissOnBackdrop
      eyebrow="A little film" closeLabel="Close film" beforeClose={()=>{video.current?.pause();return true;}} onClose={()=>setOpen(false)}>
      {failed ? <p role="alert">This browser could not play the film.</p> :
        <video className={s.screen} ref={video} aria-label={title} src={data} playsInline controls autoPlay
          onLoadedMetadata={ev=>constrain(ev.currentTarget)} onSeeked={ev=>constrain(ev.currentTarget)}
          onTimeUpdate={ev=>constrain(ev.currentTarget)} onError={()=>setFailed(true)}/>}
      {film.caption && <p className={s.caption}>{film.caption}</p>}
    </StationeryDialog>,document.body)}
  </>;
}
