'use client';

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { StationeryDialog } from '@/components/stationery-dialog';
import { displayDay, MAX_PHOTOS, type Chapter, type MemoryInput, type Photo } from '@/lib/memory-tree';
import { preparePhoto } from '@/lib/memory-tree-storage';
import { TreeIcon } from './tree-icons';
import './memory-composer.css';

type Props = {
  initial: MemoryInput;
  editing: boolean;
  cloud: boolean;
  chapters: Chapter[];
  busy: boolean;
  paused: boolean;
  error: ReactNode;
  save: (input: MemoryInput) => Promise<boolean>;
  close: () => void;
};

const marks = [['favorite','Favorite'],['milestone','Special milestone'],['annual','Repeat annually']] as const;

export function MemoryComposer({initial, editing, cloud, chapters, busy, paused, error, save, close}: Props) {
  const [memory, setMemory] = useState(initial);
  const [tags, setTags] = useState(initial.tags.join(', '));
  const [preparing, setPreparing] = useState(false);
  const [message, setMessage] = useState('');
  const [discard, setDiscard] = useState(false);
  const [saved, setSaved] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const details = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLInputElement>(null);
  const timer = useRef<number>(undefined);
  const detailsId = useId();
  const storageId = useId();
  const locked = busy || saved;
  const dirty = tags !== initial.tags.join(', ') ||
    (Object.keys(initial) as (keyof MemoryInput)[]).some(key => memory[key] !== initial[key]);

  useEffect(() => {
    if (matchMedia('(pointer:fine)').matches) title.current?.focus({preventScroll:true});
    return () => window.clearTimeout(timer.current);
  }, []);
  useEffect(() => {
    if (!dirty || saved) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, saved]);

  function field<K extends keyof MemoryInput>(key: K, value: MemoryInput[K]) {
    setMemory(current => ({...current, [key]: value}));
  }

  async function includePhotos(files: File[]) {
    if (!files.length) return;
    setMessage('');
    if (files.length + memory.photos.length > MAX_PHOTOS) {
      setMessage('Each memory can hold up to four photographs.');
      return;
    }
    setPreparing(true);
    try {
      const photos: Photo[] = [];
      for (const file of files) photos.push(await preparePhoto(file));
      setMemory(current => ({...current, photos: [...current.photos, ...photos]}));
      requestAnimationFrame(() => {
        title.current?.form?.querySelector('.mt-prints')?.scrollIntoView({block:'nearest', behavior:'instant'});
      });
    } catch (failure) {
      setMessage(failure instanceof Error ? failure.message : 'Unable to open the photograph.');
    } finally {
      setPreparing(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked || preparing || discard) return;
    if (!memory.title.trim()) {
      title.current?.focus();
      setMessage('Give this memory a title.');
      return;
    }
    setMessage('');
    const words = tags.split(',').map(tag => tag.trim().slice(0, 36)).filter(Boolean);
    const success = await save({...memory, title: memory.title.trim(), tags: [...new Set(words)].slice(0, 12)});
    if (!success) return;
    if (paused || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      close();
      return;
    }
    setSaved(true);
    timer.current = window.setTimeout(close, 195);
  }

  return <>
    <StationeryDialog title={editing ? 'Edit memory' : 'Add a memory'}
      className={'mt-composer' + (saved ? ' mt-stowing' : '')} busy={locked}
      onClose={close} dismissOnBackdrop beforeClose={() => {
        if (!dirty && !preparing) return true;
        setDiscard(true);
        return false;
      }}>
      <form className="mt-entry" onSubmit={submit}>
        <label className="mt-entry-date">
          <TreeIcon name="calendar" size={17}/>
          <span aria-hidden="true">{memory.date ? displayDay(memory.date) : 'Choose a date'}</span>
          <input aria-label="Date" type="date" required min="1900-01-01" max="2199-12-31" disabled={locked}
            value={memory.date} onChange={event => field('date', event.target.value)}/>
        </label>
        <div className="mt-page" inert={locked}>
          <input ref={title} className="mt-entry-title" aria-label="Title" placeholder="Give it a title"
            required maxLength={140} value={memory.title} onChange={event => field('title', event.target.value)}/>
          <div className="mt-writing">
            <textarea className="mt-entry-story" aria-label="Story" placeholder="What do you want to remember?"
              rows={6} maxLength={16000} value={memory.story} onChange={event => field('story', event.target.value)}/>
          </div>
          {!!memory.photos.length && <div className="mt-prints">
            {memory.photos.map((photo, index) => <figure key={photo.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.data} alt={photo.name}/>
              <button type="button" aria-label={'Remove photograph ' + (index + 1)} title="Remove photograph"
                onClick={() => field('photos', memory.photos.filter(item => item.id !== photo.id))}>
                <TreeIcon name="close" size={16}/>
              </button>
            </figure>)}
          </div>}
          <small id={storageId} className={memory.photos.length ? 'mt-entry-storage' : 'mt-visually-hidden'}>
            {cloud ? 'Photographs save privately in My Space unless you share this tree.' : 'Photographs save with this tree in this browser.'}
          </small>
          <div id={detailsId} ref={details} className="mt-entry-details" hidden={!expanded}>
            <label>Chapter<select value={memory.chapterId} onChange={event => field('chapterId', event.target.value)}>
              <option value="">Unassigned</option>
              {chapters.map(chapter => <option value={chapter.id} key={chapter.id}>{chapter.name}</option>)}
            </select></label>
            <label>Location<input maxLength={140} value={memory.location}
              onChange={event => field('location', event.target.value)}/></label>
            <label>Time<input type="time" value={memory.time} onChange={event => field('time', event.target.value)}/></label>
            <label>Tags<input placeholder="Tea, picnic" maxLength={444} value={tags}
              onChange={event => setTags(event.target.value)}/></label>
            <div className="mt-entry-marks">{marks.map(([key, label]) => <label key={key}>
              <input type="checkbox" checked={memory[key]} onChange={event => field(key, event.target.checked)}/>
              {label}
            </label>)}</div>
          </div>
        </div>
        <footer className="mt-entry-footer">
          {message && <p role="alert">{message}</p>}
          {error}
          <label className="mt-attach">
            <TreeIcon name="photo" size={19}/>
            <span role="status">{preparing ? 'Preparing…' : memory.photos.length ? memory.photos.length + ' of ' + MAX_PHOTOS : 'Add photos'}</span>
            <input aria-label="Photographs" aria-describedby={storageId} type="file" accept="image/jpeg,image/png,image/webp"
              multiple disabled={locked || preparing || memory.photos.length >= MAX_PHOTOS}
              onChange={event => {
                const files = Array.from(event.target.files ?? []);
                event.target.value = '';
                void includePhotos(files);
              }}/>
          </label>
          <button className="mt-entry-more" type="button" aria-expanded={expanded} aria-controls={detailsId}
            disabled={locked} onClick={() => {
              setExpanded(!expanded);
              if (!expanded) requestAnimationFrame(() => {
                details.current?.querySelector('select')?.focus({preventScroll: true});
                details.current?.scrollIntoView({block:'nearest', behavior:'instant'});
              });
            }}>More details <TreeIcon name="down" size={15}/></button>
          <button className="mt-primary" type="submit" disabled={locked || preparing}>
            {!editing && <TreeIcon name="leaf" size={20}/>}
            {busy ? 'Saving…' : editing ? 'Save changes' : 'Grow a leaf'}
          </button>
        </footer>
      </form>
    </StationeryDialog>
    {discard && <StationeryDialog title="Leave this memory?" size="small" className="mt-discard" onClose={() => setDiscard(false)}>
      <p>Your changes haven’t been saved yet.</p>
      <div className="dt-sheet-actions">
        <button className="mt-primary" type="button" onClick={() => setDiscard(false)}>Keep writing</button>
        <button className="mt-link" type="button" onClick={close}>Discard changes</button>
      </div>
    </StationeryDialog>}
  </>;
}
