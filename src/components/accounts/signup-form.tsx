'use client';

import {useEffect,useRef,useState,type ReactNode} from 'react';

export function SignupForm({enabled,children}:{enabled:boolean;children:ReactNode}) {
  const submitted=useRef(false);
  const [pending,setPending]=useState(false);
  useEffect(()=>{
    const restore=(event:PageTransitionEvent)=>{
      if(!event.persisted)return;
      submitted.current=false;
      setPending(false);
    };
    window.addEventListener('pageshow',restore);
    return ()=>window.removeEventListener('pageshow',restore);
  },[]);

  return <form action="/signup/submit" method="post" className="dt-account-form" onSubmit={event=>{
    if(!enabled||submitted.current) {
      event.preventDefault();
      return;
    }
    submitted.current=true;
    setPending(true);
  }}>
    {children}
    <button className="dt-tactile-primary" type="submit" disabled={!enabled||pending} aria-busy={pending}>
      {pending?'Creating account…':'Create account'} <span aria-hidden="true">↗</span>
    </button>
  </form>;
}
