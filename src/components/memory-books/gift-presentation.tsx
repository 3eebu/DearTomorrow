'use client';
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import type { GiftDesign } from '@/lib/book-gift';
import { StationeryDialog } from '@/components/stationery-dialog';
import s from './gift-presentation.module.css';

function Bow({loop}:{loop:boolean}) {
  const silk=useId();
  const fold='url(#'+silk+')';
  return <svg className={s.bow} viewBox="0 0 240 160" aria-hidden="true">
    <defs>
      <linearGradient id={silk} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="currentColor"/>
        <stop offset=".26" stopColor="color-mix(in srgb, currentColor, white 24%)"/>
        <stop offset=".52" stopColor="currentColor"/>
        <stop offset=".85" stopColor="color-mix(in srgb, currentColor, black 24%)"/>
        <stop offset="1" stopColor="currentColor"/>
      </linearGradient>
    </defs>
    {[false,true].map(right=><g key={String(right)} transform={right?'translate(240 0) scale(-1 1) rotate(8 120 65)':undefined}>
      <g className={s.tail}>
        <path fill={fold} d="M124 57C85 59 86 112 26 115L47 129 40 149C100 140 94 90 124 77Z"/>
        <path fill="#280b2338" d="M122 62C88 79 92 113 40 149C100 140 94 90 124 77Z"/>
      </g>
      {loop && <g className={s.loop}>
        <path fill={fold} d="M120 65C92 25 34 -1 18 19C3 38 0 77 17 85C42 99 86 81 121 76Z"/>
        <path fill="currentColor" d="M13 69Q30 52 104 74Q8 104 13 69"/>
        <path fill="#190a1a77" d="M13 69Q30 52 104 74Q8 104 13 69M120 70L60 39L108 70 68 66 121 77Z"/>
        <path fill="none" stroke="#fff6" d="M17 28Q31 -9 106 53M13 69Q32 53 99 72"/>
      </g>}
    </g>)}
    <g className={s.knot}>
      <path fill={fold} transform="rotate(76 120 65)" d="M99 51Q119 43 142 49Q148 71 140 82Q115 78 99 84Q92 69 99 51"/>
    </g>
  </svg>;
}

export function GiftPaper({ gift, releasing = false, unwrap }: {
  gift: GiftDesign; releasing?: boolean; unwrap?: () => void;
}) {
  return <div className={s.paper} data-releasing={releasing} data-pattern={gift.pattern}
    data-ribbon={gift.material} data-bow={gift.bow}
    style={{ '--wrap': gift.color, '--ribbon-ink': gift.ribbon } as CSSProperties}>
    <div className={s.edges} aria-hidden="true"/>
    <div className={s.side} aria-hidden="true"/><div className={s.top} aria-hidden="true"/>
    <div className={s.bottom} aria-hidden="true"/><div className={s.left} aria-hidden="true"/>
    <div className={s.ribbon}>
      <i aria-hidden="true"/><i aria-hidden="true"/>
      <div className={s.tag}>
        <strong>{gift.tag}</strong>
        {gift.to && <span>To {gift.to}</span>}{gift.from && <span>From {gift.from}</span>}
      </div>
      <Bow loop={gift.bow==='loop'}/>
      {unwrap && !releasing && <button className={s.untieKnot} type="button" aria-label="Untie gift ribbon" onClick={unwrap}/>}
    </div>
  </div>;
}

export function WrappedCover({ gift, releasing, unwrap }: { gift: GiftDesign; releasing: boolean; unwrap: () => void }) {
  return <div className={s.wrappedCover}><GiftPaper gift={gift} releasing={releasing} unwrap={unwrap}/></div>;
}

export function GiftActions({ releasing, unwrap, skip }: { releasing: boolean; unwrap: () => void; skip: () => void }) {
  return <div className={s.giftActions}>
    <button type="button" disabled={releasing} onClick={unwrap}>{releasing ? 'Opening…' : 'Untie the ribbon'}</button>
    <button type="button" onClick={skip}>Skip wrapping</button>
  </div>;
}

function OpeningNote({gift}:{gift:GiftDesign}) {
  const note=useRef<HTMLParagraphElement>(null);
  const [long,setLong]=useState(false);
  const [reading,setReading]=useState(false);
  useEffect(()=>{
    const el=note.current;
    if (!el) return;
    const observer=new ResizeObserver(()=>setLong(el.scrollHeight>el.clientHeight+1));
    observer.observe(el);
    return ()=>observer.disconnect();
  },[gift.message]);
  return <>
    <div className={s.openingMessage}>
      <p ref={note} role="status">{gift.message}</p>
      {long && <button type="button" aria-haspopup="dialog" onClick={()=>setReading(true)}>Read full message</button>}
    </div>
    {reading && <StationeryDialog title={gift.from.trim()?'From '+gift.from:'Opening message'}
      closeLabel="Close message" onClose={()=>setReading(false)} dismissOnBackdrop>
      <p className={s.fullNote}>{gift.message}</p>
    </StationeryDialog>}
  </>;
}

export function GiftGreeting({gift,wrapped}:{gift:GiftDesign;wrapped:boolean}) {
  const name=gift.to.trim()?'For '+gift.to:gift.tag.trim() || 'Something for you';
  if (!wrapped && gift.message.trim()) return <OpeningNote gift={gift}/>;
  return <div className={s.greeting}>
    <h1>{name}</h1>
    {gift.from.trim() && <p>From {gift.from}</p>}
  </div>;
}

export function GiftEnding({gift,title,read,replay,back,canReplay}:{
  gift:GiftDesign; title:string; read:()=>void; replay:()=>void; back:()=>void; canReplay:boolean;
}) {
  const note=gift.closing?.trim();
  return <main className={s.ending}>
    <div className={s.letter} style={{'--ribbon-ink':gift.ribbon} as CSSProperties}>
      <svg viewBox="0 0 180 34" aria-hidden="true">
        <path fill="none" stroke="currentColor" d="M6 17Q48 28 69 13M29 21Q22 10 16 13Q19 19 29 21M41 21Q31 22 27 29Q38 28 41 21M50 19Q44 7 36 9Q40 17 50 19M58 18Q64 9 74 8Q68 15 58 18M174 17Q132 28 111 13M151 21Q158 10 164 13Q161 19 151 21M139 21Q149 22 153 29Q142 28 139 21M130 19Q136 7 144 9Q140 17 130 19M122 18Q116 9 106 8Q112 15 122 18"/>
        <path fill="#812f44" d="M90 27C70 14 84 3 90 13C97 2 109 14 90 27"/>
      </svg>
      <h1 tabIndex={-1}>{note ? gift.to.trim()?'For '+gift.to:'One last note' : 'The end'}</h1>
      <p>{note || title}</p>
      {!note && gift.to.trim() && <span>For {gift.to}</span>}
      {gift.from.trim() && <span>From {gift.from}</span>}
    </div>
    <div className={s.giftActions}>
      <button onClick={read}>Read again</button>
      {canReplay && <button onClick={replay}>Replay gift opening</button>}
      <button onClick={back}>Back to last page</button>
    </div>
  </main>;
}

export function useGiftPresentation(startWrapped: boolean, bookId: string) {
  const [step, setStep] = useState<'wrapped' | 'releasing' | 'revealed'>(startWrapped ? 'wrapped' : 'revealed');
  const [presented, setPresented] = useState(startWrapped);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), [bookId]);
  function skip() {
    clearTimeout(timer.current);
    setStep('revealed');
  }
  function unwrap() {
    if (step !== 'wrapped') return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      skip();
      return;
    }
    setStep('releasing');
    timer.current = setTimeout(skip, 1260);
  }
  return { wrapped: step !== 'revealed', releasing: step === 'releasing', unwrap, skip, presented,
    replay: () => { clearTimeout(timer.current); setPresented(true); setStep('wrapped'); } };
}
