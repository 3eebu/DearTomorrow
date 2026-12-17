'use client';

import Link from 'next/link';
import { spaces } from '@/lib/accounts/identity';
import { useCreateSomething } from './site-navigation';
import { useEffect } from 'react';
import type { ReactNode } from 'react';

type WorkspacePage = 'home' | 'memory-tree' | 'letters';

function useReveals() {
  useEffect(() => {
    const elements = document.querySelectorAll<HTMLElement>('[data-reveal]');
    if (typeof IntersectionObserver === 'undefined') {
      elements.forEach(el => el.classList.add('dt-visible'));
      return;
    }
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('dt-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    elements.forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);
}

function JourneyLetters() {
  return <section id="journey-letters" className="dt-journey-section dt-section" aria-labelledby="journey-heading">
    <div className="dt-journey-intro" data-reveal>
      <span className="dt-overline">LETTERS FOR THE JOURNEY</span>
      <h2 id="journey-heading">A little closer,<br /><em>with every mile.</em></h2>
      <p>Six little letters for the distance between goodbye and hello.</p>
      <Link href={spaces.journeys.path} className="dt-button">Explore {spaces.journeys.name} <span aria-hidden="true">↗</span></Link>
    </div>
    <div className="dt-journey-route" data-reveal>
      <div className="dt-route-city"><strong>LAHORE</strong><span>Where the journey begins</span></div>
      <div className="dt-route-path" aria-hidden="true"><span className="dt-route-track"/><span className="dt-route-plane">✈</span></div>
      <div className="dt-route-city dt-route-end"><strong>LONDON</strong><span>One moment closer</span></div>
    </div>
  </section>;
}

export default function HomeStudio({ page = 'home', children, tree, letters, cloud = false }: { page?: WorkspacePage; children?: ReactNode; tree?: ReactNode; letters?: ReactNode; cloud?: boolean }) {
  useReveals();
  const isHome = page === 'home';
  const openCreation = useCreateSomething();
  return <div className="dt-app" id="home">
    <a className="dt-skip" href="#dt-main">Skip to the story</a>
    {!isHome && <div className="dt-prototype-banner">{cloud ? 'DEAR TOMORROW · PRIVATE IN MY SPACE' : 'DEAR TOMORROW · GUEST KEEPSAKES SAVE IN THIS BROWSER'}</div>}
    <main id="dt-main">
      {isHome && children}

      {isHome && <section id="keepsakes" tabIndex={-1} className="dt-rooms-section dt-section" aria-labelledby="rooms-heading">
        <div className="dt-rooms-top" data-reveal><h2 id="rooms-heading">Who are you <em>thinking of?</em></h2></div>
        <div className="dt-room-links" data-reveal>
          {([
            [spaces.letters, 'Write something for them to open later.', 'weekend-drawer'],
            [spaces.books, 'Put your words and photographs together.', 'afternoon-books'],
            [spaces.trees, 'Add a leaf for each day you want to remember.', 'special-blossoms'],
            [spaces.journeys, 'Leave six letters along the way home.', 'sunday-cottage'],
          ] as const).map(([{name, path: href}, description, drawing]) => <Link href={href} className="dt-room-link" key={href}>
            <span className="dt-room-sketch" style={{backgroundImage: `url(/desk/${drawing}.webp)`}} aria-hidden="true" />
            <strong>{name}</strong><span className="dt-room-description">{description}</span><span className="dt-room-arrow" aria-hidden="true">↗</span>
          </Link>)}
        </div>
      </section>}

      {page === 'letters' && <>{letters}<JourneyLetters /></>}

      {page === 'memory-tree' && tree}

      {isHome && <section className="dt-closing" data-reveal aria-labelledby="closing-heading">
        <h2 id="closing-heading">Some words are worth waiting for.<br /><em>Yours are worth writing.</em></h2>
        <button className="dt-button dt-button-cream" type="button" onClick={openCreation}>Create something <span aria-hidden="true">↗</span></button>
      </section>}
    </main>
    <footer className="dt-footer">
      <div><Link href="/" className="dt-wordmark">Dear <em>Tomorrow.</em></Link><span>Some words are worth waiting for.</span></div>
      <nav aria-label="Footer navigation"><Link href="/#our-story">Our Story</Link><Link href="/#keepsakes">Keepsakes</Link><Link href="/privacy#storage-and-backups">Storage and backups</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Service information</Link></nav>
      <small>© 2026 Dear Tomorrow · An interactive preview, not a live service</small>
    </footer>
    {isHome && <nav className="dt-bottom-nav" aria-label="Quick mobile navigation">
      <Link href="/"><span aria-hidden="true">⌂</span>Home</Link>
      <Link href={spaces.books.path} aria-label={spaces.books.name}><span aria-hidden="true">▤</span>Book</Link>
      <button type="button" className="dt-bottom-create" onClick={openCreation}><span aria-hidden="true">＋</span>Create</button>
      <Link href={spaces.trees.path} aria-label={spaces.trees.name}><span aria-hidden="true">♧</span>Tree</Link>
      <Link href="/letters"><span aria-hidden="true">✉</span>Letters</Link>
    </nav>}


  </div>;
}
