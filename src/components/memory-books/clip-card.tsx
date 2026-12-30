'use client';

import {useContext, useState} from 'react';
import {Film} from './film';
import {VoicePlayback} from './voice-memory';
import {createPortal} from 'react-dom';
import {StationeryDialog} from '@/components/stationery-dialog';
import type {BookElement} from '@/lib/memory-books';
import s from './clip-card.module.css';

export function ClipCard({element, data, interactive, editing}: {element:BookElement; data:string; interactive:boolean; editing:boolean}) {
  const audio=useContext(VoicePlayback);
  const [open,setOpen]=useState(false);
  const [failed,setFailed]=useState(false);
  const [playing,setPlaying]=useState(false);
  const video=data.startsWith('data:video/');
  const title=element.text || (video?'A little film':'Our song');
  if (video && element.film) return <Film element={element} film={element.film} data={data} title={title} interactive={interactive} editing={editing}/>;
  const style={backgroundColor:element.background,color:element.color};
  const face=<><i aria-hidden className={video?undefined:s.record} data-playing={playing}>{video?'▶':''}</i><span><small>{video?'Play film':'Play song'}</small><em>{title}</em></span></>;
  if (!interactive) return <div className={s.ticket} style={style}>{face}</div>;
  return <>
    <button className={s.ticket} style={style} aria-label={'Play '+title} onPointerDown={ev=>ev.stopPropagation()}
      onClick={ev=>{ev.stopPropagation();if(audio?.id)audio.stop(audio.id);setFailed(false);setOpen(true);}}>{face}</button>
    {open && createPortal(<StationeryDialog title={title} eyebrow={video?'A little film':'On the record'} onClose={()=>{setOpen(false);setPlaying(false);}}>
      {!video && !failed && <div aria-hidden className={s.record} data-playing={playing}/>}
      {failed ? <p role="alert">This device cannot play this file.</p> : video ?
        <video className={s.player} aria-label={title} src={data} playsInline controls autoPlay onError={()=>setFailed(true)}/> :
        <audio onPlaying={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onWaiting={()=>setPlaying(false)} onEnded={()=>setPlaying(false)} className={s.player} aria-label={title} src={data} controls autoPlay onError={()=>setFailed(true)}/>}
    </StationeryDialog>,document.body)}
  </>;
}
