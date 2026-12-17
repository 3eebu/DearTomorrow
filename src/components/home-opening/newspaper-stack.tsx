'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Image from 'next/image';
import { editions, type Edition } from './editions';
import { Papers, PrintedEdition, TextEdition, EditionList } from './newspaper';
import { mountDesk } from './reading-desk';
import './newspaper.css';
import './reading-desk.css';

export function NewspaperStack() {
  const root = useRef<HTMLDivElement>(null);
  const [paper, setPaper] = useState<Edition | null>(null);

  useLayoutEffect(() => {
    return mountDesk(root.current, (id: string) => {
      // The opening animation measures the new front page in the same frame.
      flushSync(() => setPaper(editions.find((item) => item.id === id) ?? null));
    });
  }, []);

  return (
    <div className="dt-press" ref={root}>
      <span id="paper-instructions" hidden>
        Press Enter to read. Use arrow keys to move a paper. Hold Shift to move farther.
      </span>
      <figure className="collection" aria-label="Six fictional editions of Dear Tomorrow on a writing desk">
        <Papers />
        <div className="paper-controls">
          <button className="explore" type="button" aria-haspopup="dialog">
            Explore the papers
          </button>
          <button
            className="replay"
            type="button"
            aria-label="Replay newspaper delivery"
            title="Replay newspaper delivery"
          >
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path
                d="M4.2 6.1A6.4 6.4 0 1 1 3.6 12M4.2 2.8v3.7h3.7"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </figure>
      <dialog className="dt-reading" aria-label="Dear Tomorrow reading desk">
        <div className="desk-bar">
          <div className="logo">Dear Tomorrow.</div>
          <span id="hint">
            <span className="wide">Drag a paper to move it. Click to read.</span>
            <span className="narrow">Drag a paper to move it. Tap to read.</span>
          </span>
          <button id="resetDesk" aria-label="Reset desk" type="button" title="Reset the layout and zoom">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5" />
            </svg>
            <span>Reset desk</span>
          </button>
          <button
            id="replayMotion"
            type="button"
            aria-label="Replay newspaper delivery"
            title="Replay newspaper delivery"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.65"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M4 10a8 8 0 1 1 1 7M4 4v6h6" />
            </svg>
            <span>Replay</span>
          </button>
          <nav aria-label="Edition controls">
            <button id="minus" aria-label="Zoom out">
              −
            </button>
            <button id="fit" aria-label="Reset zoom">
              100%
            </button>
            <button id="plus" aria-label="Zoom in">
              +
            </button>
            <button id="toggle" hidden>
              Read text
            </button>
            <button id="open">All editions</button>
          </nav>
          <button id="closeDesk" type="button" aria-label="Close reading desk" title="Close reading desk">
            ×
          </button>
        </div>
        <div className="desk-scroll" tabIndex={0} role="region" aria-label="Explore the newspapers">
          <div id="frame">
            <section id="desk" aria-label="Newspaper collection">
              <Image id="tea" src="/desk/tea-set.webp" width={200} height={200} alt="" unoptimized />
              <Papers />
            </section>
            <article id="reader" data-story={paper?.id} hidden>
              {paper && <PrintedEdition paper={paper} />}
            </article>
            <article id="text" hidden>
              {paper && <TextEdition paper={paper} />}
            </article>
          </div>
        </div>
        <EditionList />
      </dialog>
    </div>
  );
}
