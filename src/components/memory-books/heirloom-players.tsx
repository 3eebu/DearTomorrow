import { useId, type ReactNode } from 'react';
import type { BookElement } from '@/lib/memory-books';
import s from './heirloom-players.module.css';

type Mechanism = {
  control: ReactNode;
  running: boolean;
};

export function MusicBox({ finish, control, running, open }: Mechanism & { open: boolean; finish?: BookElement['boxFinish'] }) {
  return <div className={s.box} data-finish={finish} data-open={open} data-turning={running}>
    <div className={s.base} aria-hidden/>
    <div className={s.figure} aria-hidden>
      <div className={s.dancer}/>
    </div>
    <div className={s.hinge} aria-hidden>
      <div className={s.inside}/>
      <div className={s.cover}/>
    </div>
    {control}
  </div>;
}

export function Gramophone({ finish = 'walnut', control, running, progress, record }: Mechanism & {
  finish?: BookElement['wood'];
  progress: number;
  record: ReactNode;
}) {
  const brass = useId();
  return <div className={s.gramophone} data-finish={finish}>
    <div className={s.cabinet} aria-hidden/>
    <div className={s.turntable} aria-hidden>{record}</div>
    <svg className={s.needle} viewBox="0 0 640 800" aria-hidden>
      <defs>
        <linearGradient id={brass} x2="1" y2=".14">
          <stop stopColor="#73360f"/>
          <stop offset=".27" stopColor="#edb557"/>
          <stop offset=".45" stopColor="#ffedb2"/>
          <stop offset=".75" stopColor="#bb701d"/>
          <stop offset="1" stopColor="#603012"/>
        </linearGradient>
      </defs>
      <g fill={'url(#'+brass+')'} stroke="#592f15" strokeWidth="2">
        <ellipse cx="478" cy="452" rx="29" ry="9"/>
        <path d="M456 451v-25h44v25Q478 464 456 451Z"/>
        {/* Rotate in the plane of the record before projecting onto the cabinet. */}
        <g transform="translate(478 425) scale(1 .24)">
          <g className={s.sweep} style={{transform:'rotate(' + (running ? 12 + progress*25 : -5) + 'deg)'}}>
            <path d="M-10 0C-10 110 17 100 -9 214L8 214C32 90 10 108 10 0Z" strokeWidth="3"/>
            <g transform="translate(0 214) scale(1 4.1667)">
              <path d="M-6 8 0 23 5 8Z"/>
              <circle r="18"/><circle r="13" fill="#382c21"/><circle r="8"/>
            </g>
          </g>
        </g>
        <ellipse cx="478" cy="425" rx="22" ry="8"/>
      </g>
    </svg>
    {control}
  </div>;
}
