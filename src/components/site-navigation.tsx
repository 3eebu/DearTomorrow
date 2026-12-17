'use client';

import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode} from 'react';
import {duration, inkPath, transferInk, type Capsule} from '@/lib/navigation-motion';
import {spaces} from '@/lib/accounts/identity';
import {StationeryDialog} from './stationery-dialog';

const destinations = Object.values(spaces);

const creationChoices = [
  ['Write a letter', 'Something meaningful, in your own words', '✉', spaces.letters.path],
  ['Make an Adventure Book', 'Give your story its very own cover', '▤', spaces.books.path],
  ['Add a memory', 'Grow a new leaf on your Memory Tree', '♧', spaces.trees.path],
  ['Create a journey', 'Six letters for someone on their way', '↗', spaces.journeys.path],
] as const;

const CreateSomething = createContext(() => {});
export const useCreateSomething = () => useContext(CreateSomething);

export function SiteNavigation({children, account}: {children: ReactNode; account: ReactNode}) {
  const pathname = usePathname();
  const current = destinations.findIndex(({path}) => pathname === path || pathname.startsWith(path + '/'));
  const [section, setSection] = useState(-1);
  const active = pathname === '/' ? section : current >= 0 ? 1 : -1;
  const keepsakes = useId();
  const panel = useId();
  const shapeId = useId();
  const clipId = useId();
  const wrapper = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLElement>(null);
  const nav = useRef<HTMLElement>(null);
  const shape = useRef<SVGPathElement>(null);
  const links = useRef<(HTMLElement | null)[]>([]);
  const trigger = useRef<HTMLButtonElement>(null);
  const previous = useRef(active);
  const displayed = useRef<Capsule | undefined>(undefined);
  const [openOn, setOpenOn] = useState<string | null>(null);
  const [expandedOn, setExpandedOn] = useState<string | null>(null);
  const expanded = expandedOn === pathname;
  const [createOn, setCreateOn] = useState<string | null>(null);
  const open = openOn === pathname;

  useEffect(() => {
    const element = header.current;
    if (pathname !== '/' || !element) return;
    const story = document.getElementById('our-story');
    const collection = document.getElementById('keepsakes');
    let lastFade = -1;
    const update = () => {
      const marker = window.innerHeight * .38;
      setSection(collection && collection.getBoundingClientRect().top <= marker ? 1 :
        story && story.getBoundingClientRect().top <= marker ? 0 : -1);
      const fade = Math.min(1, Math.max(0, window.scrollY / 96));
      if (fade !== lastFade) {
        lastFade = fade;
        element.style.setProperty('--paper-opacity', String(fade * fade * (3 - 2 * fade)));
      }
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, {passive: true});
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update);
      element.style.removeProperty('--paper-opacity');
    };
  }, [pathname]);

  useLayoutEffect(() => {
    const container = nav.current;
    const path = shape.current;
    const fromIndex = previous.current;
    previous.current = active;
    const fromLink = links.current[fromIndex];
    const toLink = links.current[active];
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const desktop = window.matchMedia('(min-width: 1061px)');
    const interrupted = displayed.current;
    if (!container || !path || !fromLink || !toLink || fromIndex === active || motion.matches || !desktop.matches) {
      displayed.current = undefined;
      return;
    }

    const origin = container.getBoundingClientRect();
    function measure(link: HTMLElement): Capsule {
      const rect = link.getBoundingClientRect();
      return {x: rect.left - origin.left + rect.width / 2, y: rect.top - origin.top + rect.height / 2,
        width: rect.width, height: rect.height};
    }

    const from = measure(fromLink);
    const to = measure(toLink);
    let frame = 0;
    let start: number | undefined;
    function stop() {
      cancelAnimationFrame(frame);
      displayed.current = undefined;
      container?.removeAttribute('data-transferring');
    }
    function step(time: number) {
      start ??= time;
      const progress = (time - start) / duration;
      if (progress >= 1) {
        stop();
        return;
      }
      displayed.current = transferInk(from, to, progress, interrupted);
      path?.setAttribute('d', inkPath(displayed.current));
      frame = requestAnimationFrame(step);
    }

    path.setAttribute('d', inkPath(interrupted ?? from));
    container.dataset.transferring = '';
    frame = requestAnimationFrame(step);
    motion.addEventListener('change', stop);
    window.addEventListener('resize', stop);
    return () => {
      cancelAnimationFrame(frame);
      container.removeAttribute('data-transferring');
      motion.removeEventListener('change', stop);
      window.removeEventListener('resize', stop);
    };
  }, [active]);

  function closeMenus() {
    setOpenOn(null);
    setExpandedOn(null);
  }

  useEffect(() => {
    if (!open && !expanded) return;
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !wrapper.current?.contains(event.target)) closeMenus();
    }
    const narrow = window.matchMedia('(max-width: 1060px)');
    document.addEventListener('pointerdown', dismiss);
    narrow.addEventListener('change', closeMenus);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      narrow.removeEventListener('change', closeMenus);
    };
  }, [open, expanded]);

  function closeFromLink() {
    if (open) trigger.current?.focus({preventScroll: true});
    if (expanded) links.current[1]?.focus({preventScroll: true});
    closeMenus();
  }

  function openCreation() {
    closeMenus();
    setCreateOn(pathname);
  }

  const closeCreation = () => setCreateOn(null);

  return <CreateSomething.Provider value={openCreation}>
    {!(process.env.NODE_ENV === 'development' && pathname === '/dev/navigation-motion') && (
      <header ref={header} className="dt-global-header" data-home={pathname === '/' || undefined}>
        <Link className="dt-global-brand" href="/" aria-label="Dear Tomorrow home">Dear <em>Tomorrow.</em></Link>
        <div ref={wrapper} className="dt-site-navigation"
          onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) closeMenus();
          }}
          onKeyDown={event => {
            if ((open || expanded) && event.key === 'Escape') {
              event.preventDefault();
              closeFromLink();
            }
          }}>
          <button ref={trigger} className="dt-site-menu" type="button" aria-expanded={open} aria-controls={panel} aria-label="Menu"
            onClick={() => setOpenOn(open ? null : pathname)}>
            <span className="dt-site-menu-icon" aria-hidden="true" /> <span className="dt-site-menu-text">Menu</span>
          </button>
          <nav ref={nav} id={panel} className="dt-site-links" data-open={open} aria-label="Primary navigation">
            <svg className="dt-site-ink" aria-hidden="true">
              <defs>
                <path id={shapeId} ref={shape} />
                <clipPath id={clipId}><use href={`#${shapeId}`} /></clipPath>
              </defs>
              <use href={`#${shapeId}`} />
            </svg>
            <Link className="dt-site-home" href="/" aria-current={pathname === '/' && active === -1 ? 'page' : undefined} onNavigate={closeFromLink}>Home</Link>
            <Link href="/#our-story" ref={element => { links.current[0] = element; }}
              aria-current={active === 0 ? 'location' : undefined} onNavigate={closeFromLink}>Our Story</Link>
            <button type="button" ref={element => { links.current[1] = element; }}
              className="dt-keepsakes-toggle" data-active={active === 1 || undefined}
              aria-expanded={expanded} aria-controls={keepsakes}
              onClick={() => setExpandedOn(expanded ? null : pathname)}>Keepsakes</button>
            <div id={keepsakes} className="dt-keepsakes-list" data-expanded={expanded}>
              {destinations.map(({name: label, path: href}, index) => (
                <Link key={href} href={href} aria-current={index === current ? 'page' : undefined}
                  onNavigate={closeFromLink}>{label}</Link>
              ))}
            </div>
            <div className="dt-site-ink-labels" style={{clipPath: `url("#${clipId}")`}} aria-hidden="true">
              <span>Our Story</span><span>Keepsakes</span>
            </div>
          </nav>
        </div>
        <div className="dt-global-actions">
          <button className="dt-global-create" type="button" onClick={openCreation} aria-haspopup="dialog" aria-label="Create something">
            <span className="dt-create-text">Create<span className="dt-create-long"> something</span> <span aria-hidden="true">↗</span></span>
            <span className="dt-create-icon" aria-hidden="true">+</span>
          </button>
          {account}
        </div>
      </header>
    )}
    {children}
    {createOn === pathname && <StationeryDialog className="dt-create-sheet" closeLabel="Close window" dismissOnBackdrop
      title={<>What would you like <em>to make?</em></>} onClose={closeCreation}
      eyebrow={<span className="dt-create-overline">THE START OF SOMETHING LOVELY</span>}>
      <p className="dt-dialog-intro">Just start with one small thing. The rest can come later.</p>
      <div className="dt-create-choices">
        {creationChoices.map(([label, description, icon, href]) => (
          <Link key={href} className="dt-relief-card" href={href} onNavigate={closeCreation}>
            <span className="dt-choice-ornament" aria-hidden="true">{icon}</span>
            <span><strong>{label}</strong><small>{description}</small></span><span aria-hidden="true">↗</span>
          </Link>
        ))}
      </div>
      <p className="dt-storage-note">The examples are fictional. Guest keepsakes save in this browser. Clearing browser data can remove them. <Link href="/privacy#storage-and-backups" onNavigate={closeCreation}>Storage and backups</Link></p>
    </StationeryDialog>}
  </CreateSomething.Provider>;
}
