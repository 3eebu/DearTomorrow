'use client';

import { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { StationeryDialog } from '@/components/stationery-dialog';
import { readClip, songTypes } from '@/lib/book-clips';
import { voiceTime, type VoiceAsset } from '@/lib/book-voice';
import { prepareVoice } from '@/lib/voice-capture';
import type { Sound } from '@/lib/studio-document';
import { VoicePlayback } from './voice-memory';
import { useVoiceCapture } from './voice-inspector';
import s from './sound-tools.module.css';

type Draft = { data: string } & ({ file: File; recording?: never } | { recording: VoiceAsset; file?: never });

function Listen({ data }: { data: string }) {
  const player = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [failed, setFailed] = useState(false);
  function toggle() {
    const el = player.current;
    if (!el) return;
    setFailed(false);
    if (el.paused) void el.play().catch(() => setFailed(true));
    else el.pause();
  }
  return <>
    <audio ref={player} src={data} preload="metadata" onPlay={() => setPlaying(true)}
      onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} onError={() => setFailed(true)}
      onDurationChange={e => setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
      onTimeUpdate={e => setTime(e.currentTarget.currentTime)}/>
    <div className={s.transport}>
      <button type="button" onClick={toggle} aria-label={playing ? 'Pause preview' : 'Play preview'}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d={playing ? 'M5 4h5v16H5zm9 0h5v16h-5z' : 'M6 3l15 9-15 9z'}/>
        </svg>
      </button>
      <span>{voiceTime(time)}</span>
      <input aria-label="Seek preview" type="range" min={0} max={duration} step={0.01}
        aria-valuetext={voiceTime(time)} value={time} disabled={!duration}
        onChange={e => { if (player.current) player.current.currentTime = e.target.valueAsNumber; }}/>
      <span>{duration ? voiceTime(duration) : '–:––'}</span>
    </div>
    {failed && <p role="alert">This preview could not play. Try another audio file.</p>}
  </>;
}

export function SoundTools({ cloud, onAdd, replacing }: {
  cloud: boolean; onAdd: (sound: Sound) => void; replacing?: {title: string};
}) {
  const audio = useRef<HTMLInputElement>(null);
  const movie = useRef<HTMLInputElement>(null);
  const job = useRef<AbortController | null>(null);
  const [source, setSource] = useState<'upload' | 'video' | 'mic'>();
  const [draft, setDraft] = useState<Draft>();
  const [title, setTitle] = useState('');
  const [voice, setVoice] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const player = useContext(VoicePlayback);
  const mic = useVoiceCapture(recording => setDraft({ data: recording.data, recording }));
  useEffect(() => () => job.current?.abort(), []);

  function close() {
    job.current?.abort();
    job.current = null;
    mic.reset();
    setSource(undefined);
    setDraft(undefined);
    setError('');
    setBusy(false);
  }

  function record() {
    setSource('mic');
    setVoice(true);
    if (!draft) setTitle('A voice to keep');
    setDraft(undefined);
    setError('');
    void mic.start();
  }

  async function choose(file: File, video: boolean) {
    if (player?.id) player.stop(player.id);
    job.current?.abort();
    const controller = new AbortController();
    job.current = controller;
    const { signal } = controller;
    setSource(video ? 'video' : 'upload');
    setVoice(false);
    setError('');
    setBusy(true);
    try {
      let sound = file;
      // Some systems label audio-only WebM files as video/webm. Keep only their audio track.
      if (video || file.type === 'video/webm') {
        const { extractSound } = await import('@/lib/extract-sound');
        sound = await extractSound(file, signal);
      }
      signal.throwIfAborted();
      const data = await readClip(sound, false);
      signal.throwIfAborted();
      setTitle(replacing?.title || sound.name.replace(/\.[^.]+$/, '').slice(0, 100) || 'Our song');
      setDraft({data, file: sound});
    } catch (reason) {
      if (!signal.aborted) setError((reason as Error).message);
    } finally {
      if (!signal.aborted) setBusy(false);
    }
  }

  async function add() {
    if (!draft || busy || !title.trim()) return;
    const signal = job.current?.signal;
    setBusy(true);
    setError('');
    try {
      if (voice) {
        const asset = draft.recording ?? await prepareVoice(draft.file, draft.file.name);
        signal?.throwIfAborted();
        onAdd({kind: 'voice', title: title.trim(), asset});
      } else {
        onAdd({kind: 'song', title: title.trim(), data: draft.data});
      }
      close();
    } catch (reason) {
      if (!signal?.aborted) setError((reason as Error).message);
    } finally {
      if (!signal?.aborted) setBusy(false);
    }
  }

  return <div className={s.sources}>
    <button type="button" onClick={() => audio.current?.click()}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 17V6l12-3v11M8 10l12-3"/><ellipse cx="5" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="15" rx="3" ry="2.5"/></svg>
      {replacing ? 'Replace audio' : 'Upload audio'}
    </button>
    {!replacing && <button type="button" onClick={record}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5m-4 0h8"/></svg>
      Record your voice
    </button>}
    <button type="button" onClick={() => movie.current?.click()}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="3" width="20" height="18" rx="2"/><path d="M6 3v18M18 3v18M2 9h4m12 0h4M2 15h4m12 0h4M10 9l5 3-5 3z"/></svg>
      Extract audio from video
    </button>
    <input ref={audio} aria-label="Song file" hidden type="file" accept={[...songTypes,'.wav','.m4a','.mp3','.ogg','.webm'].join(',')}
      onChange={event => {const file = event.target.files?.[0]; event.target.value = ''; if (file) void choose(file, false);}}/>
    <input ref={movie} aria-label="Video for audio extraction" hidden type="file" accept="video/mp4,video/webm,video/quicktime,.mov"
      onChange={event => {const file = event.target.files?.[0]; event.target.value = ''; if (file) void choose(file, true);}}/>
    {!replacing && <details>
      <summary>Formats &amp; limits</summary>
      <p>Choose a song or a voice note after uploading. Voice notes can be up to one minute.</p>
      <p>MP3, M4A, WAV, Ogg or WebM · 6 MB per sound. Extract from MP4, MOV or WebM up to 250 MB.</p>
      <p>30 MB per book. {cloud ? 'Saved in My Space.' : 'Saved in this browser. Export a backup to keep a copy.'}</p>
    </details>}
    {source && createPortal(<StationeryDialog size="small" className={s.sheet} eyebrow="Adventure Book"
      title={draft ? 'Listen first' : source === 'mic' ? 'Record your voice' : source === 'video' ? 'Extract audio' : 'Upload audio'}
      onClose={close} beforeClose={() => {close(); return false;}}>
      <div className={s.review}>
        {source === 'mic' && !draft && <p role="status">{{
          requesting: 'Waiting for microphone access…', recording: 'Recording · ' + voiceTime(mic.elapsed) + ' / 1:00',
          preparing: 'Preparing your recording…', idle: '',
        }[mic.phase]}</p>}
        {busy && <p role="status">{draft ? 'Preparing your sound…' : source === 'video' ? 'Extracting sound on this device…' : 'Checking playback…'}</p>}
        {draft && <>
          <Listen data={draft.data}/>
          <label className="dt-dialog-field">Title<input value={title} disabled={busy} maxLength={100} onChange={event => setTitle(event.target.value)}/></label>
          {!replacing && draft.file && <fieldset disabled={busy}>
            <legend>Add as</legend>
            <label><input type="radio" name="sound-kind" checked={!voice} onChange={() => {setError(''); setVoice(false);}}/> Song</label>
            <label><input type="radio" name="sound-kind" checked={voice} onChange={() => {setError(''); setVoice(true);}}/> Voice memory</label>
          </fieldset>}
          {source === 'video' && <p>Only the sound will go into your book. The video stays on this device.</p>}
          {voice && <p>Up to one minute. You can add a transcript in the voice settings.</p>}
        </>}
        {(error || mic.error) && <p role="alert">{error || mic.error}</p>}
        <div className="dt-sheet-actions">
          <button type="button" className="dt-tactile-secondary" onClick={close}>Cancel</button>
          {source === 'mic' && mic.phase === 'recording' && <button type="button" className="dt-tactile-primary" onClick={mic.stop}>Stop recording</button>}
          {source === 'mic' && mic.phase === 'idle' && <button type="button" className="dt-tactile-secondary" onClick={record}>Record again</button>}
          {draft && <button type="button" className="dt-tactile-primary" disabled={busy || !title.trim()} onClick={add}>
            {replacing ? 'Save replacement' : 'Add to page'}
          </button>}
        </div>
      </div>
    </StationeryDialog>, document.body)}
  </div>;
}
