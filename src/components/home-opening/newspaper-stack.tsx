'use client';

import { useRef, useState, type PointerEvent, type ReactNode } from 'react';
import styles from './newspaper.module.css';

export function NewspaperStack({ children }: { children: ReactNode }) {
  const stack = useRef<HTMLDivElement>(null);
  const [take, setTake] = useState(0);

  function drift(event: PointerEvent<HTMLElement>) {
    if (!stack.current || !window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    stack.current.style.setProperty('--x', `${((event.clientX - rect.left) / rect.width - .5) * 8}px`);
    stack.current.style.setProperty('--y', `${((event.clientY - rect.top) / rect.height - .5) * 8}px`);
  }

  return <figure className={styles.collection} aria-label="Six fictional editions of Dear Tomorrow on a writing desk"
    onPointerMove={drift} onPointerLeave={() => stack.current?.removeAttribute('style')}>
    <div className={styles.stack} aria-hidden="true" key={take} ref={stack}>{children}</div>
    <button className={styles.replay} type="button" aria-label="Replay montage" title="Replay montage"
      onClick={() => setTake(value => value + 1)}>
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M4.2 6.1A6.4 6.4 0 1 1 3.6 12M4.2 2.8v3.7h3.7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </button>
    <span className={styles.status} role="status">{take > 0 && `Montage replay ${take} started.`}</span>
  </figure>;
}
