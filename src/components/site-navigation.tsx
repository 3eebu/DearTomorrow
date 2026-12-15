'use client';

import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode} from 'react';
import {duration, inkPath, transferInk, type Capsule} from '@/lib/navigation-motion';
import {StationeryDialog} from './stationery-dialog';

const destinations = [
  ['Our story', '/about'],
  ['How it works', '/how-it-works'],
  ['Memory Books', '/memory-books'],
  ['Memory Tree', '/memory-tree'],
  ['Letters', '/letters'],
  ['Journey Letters', '/journey-letters'],
] as const;

const creationChoices = [
  ['Write a letter', 'Something meaningful, in your own words', '✉', '/letters'],
  ['Create a journey', 'Six letters for someone on their way', '↗', '/journey-letters'],
  ['Make a Memory Book', 'Give your story its very own cover', '▤', '/memory-books'],
  ['Add a memory', 'Let a new leaf grow on your tree', '♧', '/memory-tree'],
] as const;

const CreateSomething = createContext(() => {});
export const useCreateSomething = () => useContext(CreateSomething);

export function SiteNavigation({children, account}: {children: ReactNode; account: ReactNode}) {
  const pathname = usePathname();
  const active = destinations.findIndex(([, href]) => pathname === href || pathname.startsWith(href + '/'));
  const panel = useId();
  const shapeId = useId();
  const clipId = useId();
  const wrapper = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLElement>(null);
  const nav = useRef<HTMLElement>(null);
  const shape = useRef<SVGPathElement>(null);
  const links = useRef<(HTMLAnchorElement | null)[]>([]);
  const trigger = useRef<HTMLButtonElement>(null);
  const previous = useRef(active);
  const displayed = useRef<Capsule | undefined>(undefined);
  const [openOn, setOpenOn] = useState<string | null>(null);
  const [createOn, setCreateOn] = useState<string | null>(null);
  const open = openOn === pathname;

  useEffect(() => {
    const element = header.current;
    if (pathname !== '/' || !element) return;
    const update = () => element.toggleAttribute('data-scrolled', window.scrollY > 12);
    update();
    window.addEventListener('scroll', update, {passive: true});
    return () => {
      window.removeEventListener('scroll', update);
      element.removeAttribute('data-scrolled');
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
    function measure(link: HTMLAnchorElement): Capsule {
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

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !wrapper.current?.contains(event.target)) setOpenOn(null);
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);

  function closeFromLink() {
    if (open) trigger.current?.focus({preventScroll: true});
    setOpenOn(null);
  }

  function openCreation() {
    setOpenOn(null);
    setCreateOn(pathname);
  }

  const closeCreation = () => setCreateOn(null);

  return <CreateSomething.Provider value={openCreation}>
    {!(process.env.NODE_ENV === 'development' && pathname === '/dev/navigation-motion') && (
      <header ref={header} className="dt-global-header" data-home={pathname === '/' || undefined}>
        <Link className="dt-global-brand" href="/" aria-label="Dear Tomorrow home">Dear <em>Tomorrow.</em></Link>
        <div ref={wrapper} className="dt-site-navigation"
          onBlur={event => {
            if (open && !event.currentTarget.contains(event.relatedTarget)) setOpenOn(null);
          }}
          onKeyDown={event => {
            if (open && event.key === 'Escape') {
              event.preventDefault();
              setOpenOn(null);
              trigger.current?.focus();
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
            <Link className="dt-site-home" href="/" aria-current={pathname === '/' ? 'page' : undefined} onNavigate={closeFromLink}>Home</Link>
            {destinations.map(([label, href], index) => (
              <Link key={href} href={href} ref={element => { links.current[index] = element; }}
                aria-current={index === active ? 'page' : undefined} onNavigate={closeFromLink}>{label}</Link>
            ))}
            <div className="dt-site-ink-labels" style={{clipPath: `url("#${clipId}")`}} aria-hidden="true">
              {destinations.map(([label, href]) => <span key={href}>{label}</span>)}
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
      <p className="dt-storage-note">The examples are fictional. Guest keepsakes save in this browser. Clearing browser data can remove them. <Link href="/how-it-works#storage-and-backups" onNavigate={closeCreation}>Storage and backups</Link></p>
    </StationeryDialog>}
  </CreateSomething.Provider>;
}
