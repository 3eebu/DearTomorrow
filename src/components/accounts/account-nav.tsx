'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useEffect,useRef,useState} from 'react';
import {signOut} from '@/lib/accounts/actions';

type User = {id:string;name:string;paired:boolean;deleting:boolean};
export function AccountNav({enabled}:{enabled:boolean}) {
  const [user,setUser]=useState<User|null>(null);
  const pathname=usePathname();
  const menu=useRef<HTMLDetailsElement>(null);
  useEffect(()=>{
    if(!enabled)return;
    let pending:AbortController|undefined;
    function refresh() {
      if(document.hidden)return;
      pending?.abort();
      const request=new AbortController();
      pending=request;
      void fetch('/api/account-session',{cache:'no-store',signal:request.signal}).then(async response=>{
        if(!response.ok)throw new Error('Session unavailable');
        const data=await response.json();
        if(!request.signal.aborted)setUser(data.id?data:null);
      }).catch(()=>{if(!request.signal.aborted)setUser(null);});
    }
    function restore(event:PageTransitionEvent) {
      if(event.persisted)refresh();
    }
    refresh();
    window.addEventListener('pageshow',restore);
    window.addEventListener('focus',refresh);
    document.addEventListener('visibilitychange',refresh);
    return ()=>{pending?.abort();window.removeEventListener('pageshow',restore);window.removeEventListener('focus',refresh);
      document.removeEventListener('visibilitychange',refresh);};
  },[enabled,pathname]);
  useEffect(() => {
    function dismiss(event: PointerEvent) {
      const details = menu.current;
      if (details?.open && event.target instanceof Node && !details.contains(event.target)) details.open = false;
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, []);

  function closeMenu() {
    if (menu.current) menu.current.open = false;
  }

  return <details ref={menu} key={pathname} className="dt-account-menu"
    onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) closeMenu();
    }}
    onKeyDown={event => {
      if (event.key !== 'Escape' || !event.currentTarget.open) return;
      event.preventDefault();
      closeMenu();
      event.currentTarget.querySelector('summary')?.focus();
    }}>
    <summary aria-label="Account">
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <circle cx="12" cy="8" r="3.4" />
        <path d="M5 20v-1a7 7 0 0 1 14 0v1" strokeLinecap="round" />
      </svg>
      <span className="dt-account-menu-label">Account</span>
    </summary>
    <nav className="dt-account-nav" aria-label="Account">
      {user ? <>
        <p className="dt-account-menu-name">{user.name}</p>
        {!user.deleting && <><Link href="/my-space" onNavigate={closeMenu}>My Space</Link>{user.paired && <Link href="/our-space" onNavigate={closeMenu}>Our Space</Link>}</>}
        <Link href="/settings" onNavigate={closeMenu}>Settings</Link>
        {!user.deleting && !user.paired && <Link href="/connect" onNavigate={closeMenu}>Find your person</Link>}
        <form action={signOut}><button>Sign out</button></form>
      </> : <>
        <Link href="/login" onNavigate={closeMenu}>Sign in</Link>
        <Link href="/signup" onNavigate={closeMenu}>Create account</Link>
      </>}
    </nav>
  </details>;
}
