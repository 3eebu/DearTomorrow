'use client';

import Link from 'next/link';
import {useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode} from 'react';
import {capsuleOutline, duration, inkPath, transferInk, type Capsule, type Ink} from './liquid';
import s from './study.module.css';

const links = [
  ['Our Story', 'about'],
  ['How It Works', 'how-it-works'],
  ['Memory Books', 'memory-books'],
  ['Memory Tree', 'memory-tree'],
  ['Letters', 'letters'],
  ['Journey Letters', 'journey-letters'],
] as const;

const routeEvent = 'dt-study-route';
function selectedRoute() {
  const route = new URLSearchParams(window.location.search).get('destination');
  return Math.max(0, links.findIndex(([, slug]) => route === slug));
}
function subscribeRoute(refresh: () => void) {
  window.addEventListener(routeEvent, refresh);
  window.addEventListener('popstate', refresh);
  return () => {
    window.removeEventListener(routeEvent, refresh);
    window.removeEventListener('popstate', refresh);
  };
}

const preference = '(prefers-reduced-motion: reduce)';
function subscribeMotion(refresh: () => void) {
  const media = window.matchMedia(preference);
  media.addEventListener('change', refresh);
  return () => media.removeEventListener('change', refresh);
}
function systemReduced() { return window.matchMedia(preference).matches; }

const phases = [
  [0, 'Resting'], [6, 'Peeling'], [16, 'Stretching'], [25, 'Detaching'],
  [35, 'Contracted'], [45, 'Traveling'], [64, 'Reaching'], [78, 'Spreading'], [95, 'Settling'], [100, 'Resting'],
] as const;

function Chevron() {
  return <svg viewBox="0 0 12 8" width="11" height="8" aria-hidden="true"><path d="m1.5 1.5 4.5 4.5 4.5-4.5" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}

function Popover({label, icon, children, className}: {label: ReactNode; icon?: ReactNode; children: ReactNode; className?: string}) {
  const id = useId();
  const wrapper = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);
  function close(restoreFocus: boolean) {
    setOpen(false);
    if (restoreFocus) button.current?.focus();
  }
  return <div className={s.popover} ref={wrapper}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) close(false); }}
    onKeyDown={event => { if (open && event.key === 'Escape') { event.preventDefault(); close(true); } }}>
    <button ref={button} type="button" className={className} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>{label}{icon ?? <Chevron />}</button>
    <div className={s.popoverPanel} id={id} hidden={!open} onClick={event => {
      if (event.target instanceof Element && event.target.closest('a, button')) close(true);
    }}>{children}</div>
  </div>;
}

function sampleState() { return false; }

export function NavigationMotionStudy() {
  const selected = useSyncExternalStore(subscribeRoute, selectedRoute, () => 0);
  const reducedBySystem = useSyncExternalStore(subscribeMotion, systemReduced, sampleState);
  const [signedIn, setSignedIn] = useState(false);
  const [slow, setSlow] = useState(false);
  const [reduce, setReduce] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [note, setNote] = useState('');
  const [replayable, setReplayable] = useState(false);
  const reduceMotion = reduce || reducedBySystem;
  const mobileId = useId();
  const shapeId = useId();
  const clipId = useId();
  const nav = useRef<HTMLDivElement>(null);
  const linksRef = useRef<(HTMLAnchorElement | null)[]>([]);
  const mobileButton = useRef<HTMLButtonElement>(null);
  const mobilePanel = useRef<HTMLDivElement>(null);
  const shape = useRef<SVGPathElement>(null);
  const captionRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const progress = useRef<HTMLInputElement>(null);
  const phase = useRef<HTMLOutputElement>(null);
  const request = useRef(0);
  const fromRoute = useRef<number | null>(null);
  const displayed = useRef<Ink | undefined>(undefined);
  const lastPair = useRef<[number, number]>([0, 1]);
  const routeJob = useRef<{to: number} | null>(null);
  const rapidJob = useRef<number[]>([]);
  const timing = useRef(Math.round(duration));

  const measure = useCallback(() => {
    if (!nav.current?.offsetWidth) return;
    const origin = nav.current.getBoundingClientRect();
    const boxes: Capsule[] = [];
    for (const anchor of linksRef.current) {
      if (!anchor) return;
      const rect = anchor.getBoundingClientRect();
      boxes.push({x:rect.left-origin.left+rect.width/2, y:rect.top-origin.top+rect.height/2, width:rect.width, height:rect.height});
    }
    boxes.forEach((box, index) => {
      const caption = captionRefs.current[index];
      if (caption) Object.assign(caption.style, {
        left: box.x-box.width/2+'px', top: box.y-box.height/2+'px', width:box.width+'px', height:box.height+'px',
      });
    });
    return boxes;
  }, []);

  const writeProgress = useCallback((percent: number) => {
    if (progress.current) progress.current.value = String(percent);
    const label = [...phases].reverse().find(([start]) => percent >= start)?.[1] ?? 'Resting';
    if (phase.current && phase.current.textContent !== label) phase.current.textContent = label;
  }, []);

  const still = useCallback((percent = 100) => {
    cancelAnimationFrame(request.current);
    request.current = 0;
    displayed.current = undefined;
    shape.current?.removeAttribute('d');
    if (nav.current) nav.current.dataset.moving = 'false';
    writeProgress(percent);
  }, [writeProgress]);

  const render = useCallback((ink: Ink, percent: number) => {
    displayed.current = ink;
    shape.current?.setAttribute('d', inkPath(ink));
    if (nav.current) nav.current.dataset.moving = 'true';
    writeProgress(percent);
  }, [writeProgress]);

  const clearRapid = useCallback(() => {
    rapidJob.current.forEach(window.clearTimeout);
    rapidJob.current = [];
  }, []);

  const animate = useCallback((from: number, to: number, useVisible = true) => {
    const boxes = measure();
    if (!boxes || reduceMotion || (from === to && !displayed.current)) {
      still();
      return;
    }
    cancelAnimationFrame(request.current);
    const interrupted = useVisible ? displayed.current : undefined;
    lastPair.current = [from, to];
    const started = performance.now();
    const ms = timing.current;
    const intervals: number[] = [];
    let previousFrame = 0;
    const advance = (now: number) => {
      if (previousFrame) intervals.push(now-previousFrame);
      previousFrame = now;
      const t = Math.max(0, (now-started)/ms);
      if (t >= 1) {
        if (nav.current && intervals.length) {
          const sorted = intervals.toSorted((a, b) => a-b);
          nav.current.dataset.frameSample = JSON.stringify({
            frames: intervals.length, elapsed: Math.round(now-started),
            median: Math.round(sorted[Math.floor(sorted.length/2)]*10)/10,
            p95: Math.round(sorted[Math.ceil(sorted.length*.95)-1]*10)/10,
          });
        }
        still();
        return;
      }
      render(transferInk(boxes[from], boxes[to], t, interrupted), Math.round(t*100));
      request.current = requestAnimationFrame(advance);
    };
    advance(started);
  }, [measure, reduceMotion, render, still]);

  useLayoutEffect(() => {
    timing.current = slow ? 3 * duration : duration;
    if (reduceMotion) still();
  }, [reduceMotion, slow, still]);

  useLayoutEffect(() => {
    const previous = fromRoute.current;
    fromRoute.current = previous === null ? selectedRoute() : selected;
    if (previous === null) return;
    if (routeJob.current?.to === selected) {
      routeJob.current = null;
      return;
    }
    if (previous !== selected) {
      animate(previous, selected);
    }
  }, [selected, animate]);

  useEffect(() => {
    const group = nav.current;
    const observe = new ResizeObserver(() => { if (displayed.current) still(); });
    if (group) observe.observe(group);
    return () => {
      observe.disconnect();
      cancelAnimationFrame(request.current);
      clearRapid();
    };
  }, [clearRapid, still]);

  useEffect(() => {
    if (!mobileOpen) return;
    const dismiss = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!mobilePanel.current?.contains(target) && !mobileButton.current?.contains(target)) setMobileOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [mobileOpen]);

  function updateRoute(to: number) {
    const url = new URL(window.location.href);
    url.searchParams.set('destination', links[to][1]);
    window.history.pushState(null, '', url);
    window.dispatchEvent(new Event(routeEvent));
  }

  function choose(to: number, from = selectedRoute()) {
    if (from === to && !displayed.current) return;
    setNote('');
    lastPair.current = [from, to];
    setReplayable(true);
    animate(from, to);
    if (to !== selectedRoute()) {
      routeJob.current = {to};
      updateRoute(to);
    }
  }

  function follow(event: MouseEvent<HTMLAnchorElement>, index: number, close = false) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    clearRapid();
    choose(index);
    if (close) {
      setMobileOpen(false);
      mobileButton.current?.focus();
    }
  }

  function replay() {
    clearRapid();
    const [from, to] = lastPair.current;
    animate(from, to, false);
    if (to !== selectedRoute()) {
      routeJob.current = {to};
      updateRoute(to);
    }
  }

  function rapid() {
    clearRapid();
    const from = selectedRoute();
    const sequence = [(from+1)%links.length, (from+4)%links.length, (from+2)%links.length];
    choose(sequence[0]);
    rapidJob.current = sequence.slice(1).map((to, index) => window.setTimeout(() => choose(to), (index+1)*145));
  }

  function scrub(percent: number) {
    clearRapid();
    cancelAnimationFrame(request.current);
    request.current = 0;
    const [from, to] = lastPair.current;
    const boxes = measure();
    if (!boxes || reduceMotion) return;
    const t = percent / 100;
    const frame = t === 0 || t === 1
      ? {center: boxes[t ? to : from], outline:capsuleOutline(boxes[t ? to : from]), tendrils:[]}
      : transferInk(boxes[from], boxes[to], t);
    render(frame, percent);
  }

  function action(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setNote('These controls show the proposed layout. Your account and keepsakes are separate from this study.');
  }

  const account = signedIn
    ? <Popover className={s.profile} label={<><span aria-hidden="true" className={s.avatar}>JD</span><span className={s.profileName}>Jamie Day</span></>}>
        <a href="/my-space" onClick={action}>My Space</a>
        <a href="/our-space" onClick={action}>Our Space</a>
        <a href="/settings" onClick={action}>Settings</a>
        <button type="button" onClick={() => setSignedIn(false)}>Sign out</button>
      </Popover>
    : <div className={s.guest}><a href="/login" onClick={action}>Sign in</a><a href="/signup" onClick={action} className={s.filled}>Create account</a></div>;

  return <main className={s.page} data-navigation-motion-study>
    <div className={s.intro}>
      <Link className={s.back} href="/"><span aria-hidden="true">←</span> Dear Tomorrow</Link>
      <h1>Navigation in <em>motion.</em></h1>
      <p>Choose a destination to see the burgundy ink peel away and settle around the next label.</p>
    </div>

    <div className={s.scene}>
      <div className={s.disclosure}>
        {signedIn ? 'Interactive preview · Guest keepsakes stay in this browser' : 'Guest keepsakes are saved in this browser'}
      </div>
      <div className={s.header} onKeyDown={event => {
        if (mobileOpen && event.key === 'Escape' && !event.defaultPrevented) {setMobileOpen(false); mobileButton.current?.focus();}
      }}>
        <Link href="/" className={s.wordmark}>Dear <em>Tomorrow.</em></Link>

        <div ref={nav} className={s.liquid} data-moving="false">
          <svg className={s.ink} aria-hidden="true" focusable="false">
            <defs>
              <path id={shapeId} ref={shape} />
              <clipPath id={clipId} clipPathUnits="userSpaceOnUse"><use href={'#'+shapeId}/></clipPath>
            </defs>
            <use href={'#'+shapeId} />
          </svg>
          <nav className={s.desktopLinks} aria-label="Study destinations">
            {links.map(([label, slug], index) => <a key={slug} href={'?destination='+slug}
              ref={anchor => {linksRef.current[index] = anchor;}} className={s.destination}
              aria-current={index === selected ? 'page' : undefined} onClick={event => follow(event,index)}>{label}</a>)}
          </nav>
          <div aria-hidden="true" className={s.captions} style={{clipPath:'url(#'+clipId+')'}}>
            {links.map(([label, slug], index) => <span className={s.destination} key={slug} ref={caption => {captionRefs.current[index] = caption;}}>{label}</span>)}
          </div>
        </div>

        <div className={s.right}>
          <button ref={mobileButton} type="button" className={s.mobileToggle} aria-controls={mobileId} aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(!mobileOpen)}><span aria-hidden="true" className={s.menuLines}/><span className={s.menuLabel}>Menu</span></button>
          <div className={s.desktopCreate}><Popover className={s.create} label={<>Create Something <span aria-hidden="true">↗</span></>} icon={false}>
            <a href="/letters" onClick={action}>Write a letter</a><a href="/memory-books" onClick={action}>Create a Memory Book</a>
            <a href="/memory-tree" onClick={action}>Add to Memory Tree</a><a href="/journey-letters" onClick={action}>Begin a Journey Letter</a>
          </Popover></div>
          <div className={signedIn ? s.account : s.guestAccount}>{account}</div>
        </div>
        <div className={s.mobilePanel} ref={mobilePanel} id={mobileId} hidden={!mobileOpen}>
          <nav aria-label="Study destinations">
            {links.map(([label, slug], index) => <a key={slug} href={'?destination='+slug} className={s.destination}
              aria-current={index === selected ? 'page' : undefined} onClick={event => follow(event,index,true)}>{label}</a>)}
          </nav>
          <div className={s.mobileActions}>
            <Popover className={s.create} label="Create Something">
              <a href="/letters" onClick={action}>Write a letter</a><a href="/memory-books" onClick={action}>Create a Memory Book</a>
              <a href="/memory-tree" onClick={action}>Add to Memory Tree</a><a href="/journey-letters" onClick={action}>Begin a Journey Letter</a>
            </Popover>
            {!signedIn && <div className={s.mobileGuest}><a href="/login" onClick={action}>Sign in</a><a href="/signup" onClick={action} className={s.filled}>Create account</a></div>}
          </div>
        </div>
      </div>
      <div className={s.stage} aria-hidden="true" />
      <div className={s.current}><span>Selected destination</span><strong>{links[selected][0]}</strong></div>
    </div>

    <div className={s.console}>
      <section aria-labelledby="study-playback">
        <h2 id="study-playback">Playback</h2>
        <div className={s.segmented} role="group" aria-label="Animation speed">
          <button type="button" aria-pressed={!slow} onClick={() => setSlow(false)}>Normal</button>
          <button type="button" aria-pressed={slow} onClick={() => setSlow(true)}>Slow motion</button>
        </div>
        <div className={s.actions}>
          <button type="button" onClick={() => {clearRapid(); choose((selected+1)%links.length);}}>Adjacent</button>
          <button type="button" onClick={() => {clearRapid(); choose((selected+3)%links.length);}}>Distant</button>
          <button type="button" onClick={rapid}>Rapid clicks</button>
          <button type="button" onClick={replay} disabled={!replayable}><span aria-hidden="true">↻</span> Replay</button>
        </div>
      </section>
      <section aria-labelledby="study-appearance">
        <h2 id="study-appearance">Appearance</h2>
        <div className={s.segmented} role="group" aria-label="Account state">
          <button type="button" aria-pressed={!signedIn} onClick={() => setSignedIn(false)}>Logged out</button>
          <button type="button" aria-pressed={signedIn} onClick={() => setSignedIn(true)}>Logged in</button>
        </div>
        <label className={s.motion}><input type="checkbox" checked={reduceMotion} disabled={reducedBySystem} onChange={event => setReduce(event.target.checked)}/> Reduced motion</label>
      </section>
      <section className={s.frame} aria-labelledby="study-frame">
        <div className={s.frameTop}><h2 id="study-frame">Frame by frame</h2><output ref={phase} role="presentation">Resting</output></div>
        <input ref={progress} type="range" min={0} max={100} defaultValue={0} disabled={reduceMotion}
          aria-label="Inspect animation frame" onChange={event => scrub(Number(event.target.value))}/>
        <div className={s.rangeLabels}><span>Release</span><span>Travel</span><span>Settle</span></div>
      </section>
    </div>
    <p className={s.note} role="status">{note || 'The account controls are a visual sample. On smaller screens the menu uses an immediate selection.'}</p>
  </main>;
}
