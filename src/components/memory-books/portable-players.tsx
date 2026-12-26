'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import type { BookElement } from '@/lib/memory-books';
import s from './illustrated-sound.module.css';

// Wound tape occupies an annulus. Its area, not its radius, is proportional
// to elapsed time. Radii are fractions of the largest possible winding.
const core = .44;
function radius(fraction: number) {
  return Math.sqrt(core * core + (1 - core * core) * fraction);
}

type TapePosition = { running: boolean; readTime?: () => number; duration: number; progress: number };

function Reels({ running, readTime, duration, progress }: TapePosition) {
  const supply = useRef<HTMLSpanElement>(null);
  const takeUp = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const left = supply.current, right = takeUp.current;
    if (!running || !readTime || !duration || !left || !right) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    function rotate() {
      if (!readTime || !left || !right) return;
      const time = Math.min(readTime(), duration);
      const fraction = time / duration;
      // Integral of constant tape speed / changing radius. Read the audio
      // clock directly so pausing, background tabs and seeks cannot add drift.
      left.style.transform = 'rotate(' + (-240 * time / (1 + radius(1 - fraction))) + 'deg)';
      right.style.transform = 'rotate(' + (-240 * time / (core + radius(fraction))) + 'deg)';
      frame = requestAnimationFrame(rotate);
    }
    function update() {
      cancelAnimationFrame(frame);
      if (!motion.matches) rotate();
    }
    update();
    motion.addEventListener('change', update);
    return () => { cancelAnimationFrame(frame); motion.removeEventListener('change', update); };
  }, [running, readTime, duration]);

  return <span className={s.window} aria-hidden>
    {[supply, takeUp].map((ref, index) =>
      <span className={s.reel} key={index}>
        <span className={s.winding} style={{transform:'scale(' + radius(index ? progress : 1 - progress) + ')'}}/>
        <span ref={ref} className={s.hub} data-reel={index ? 'take-up' : 'supply'}>
          <i/><i/><i/>
        </span>
      </span>)}
  </span>;
}

export function Cassette({ element, title, photograph, control, ...position }: TapePosition & {
  element?: BookElement; title: string; photograph?: CSSProperties; control?: ReactNode;
}) {
  const sticker = element?.tapeSticker;
  const room = 80 - (sticker ? 14 : 0) - (photograph ? 16 : 0);
  const letterSize = Math.min(8, Math.max(5.5, room / (Math.max(1,title.length) * (element?.font === 'serif' ? .52 : .38))));
  return <div className={s.cassette}>
    <div className={s.shell} data-shell={element?.shell ?? 'sage'}/>
    <span className={s.hand} style={{fontSize:letterSize + 'cqw',left:sticker ? '24%' : '10%',right:photograph ? '26%' : '10%'}}>{title}</span>
    {sticker && <span className={s.sticker} style={{backgroundImage:'url(/study/stationery/' + sticker + '.webp)'}}/>}
    {photograph && <span className={s.snapshot} style={photograph}/>}
    <Reels {...position}/>
    {control}
  </div>;
}

function Knob({ value, change }: { value: number; change?: (value: number) => void }) {
  const drag = useRef({ x:0, y:0, value:0 });
  return <div className={s.volume}>
    <span aria-hidden className={s.knob} style={{transform:'rotate(' + (value * 2.7 - 135) + 'deg)'}}/>
    {change && <>
      <input type="range" aria-label="Radio volume" min={0} max={100} value={value}
        aria-valuetext={value + '%'} title="Volume · drag up or down"
        onChange={e => change(e.target.valueAsNumber)}
        onClick={e => e.stopPropagation()}
        onPointerDown={e => {
          e.stopPropagation();
          e.preventDefault();
          e.currentTarget.focus({preventScroll:true});
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = {x:e.clientX, y:e.clientY, value};
        }}
        onPointerMove={e => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const { x, y, value } = drag.current;
          change(Math.min(100, Math.max(0, Math.round(value + e.clientX - x + y - e.clientY))));
        }}/>
      <span aria-hidden className={s.level}>{value}%</span>
    </>}
  </div>;
}

export function Radio({ finish, progress, control, volume, changeVolume }: {
  finish?: BookElement['radioFinish']; progress: number; control?: ReactNode;
  volume: number; changeVolume?: (value: number) => void;
}) {
  return <div className={s.radio}>
    <div className={s.cabinet} data-finish={finish ?? 'burgundy'}/>
    <div className={s.tuner} aria-hidden>
      <div className={s.scale}>
        {[88,92,96,100,104,108].map(n => <span key={n}>{n}</span>)}
        <i className={s.needle} style={{transform:'translateX(' + (100 * progress) + '%)'}}/>
      </div>
    </div>
    {control}
    <Knob value={volume} change={changeVolume}/>
  </div>;
}
