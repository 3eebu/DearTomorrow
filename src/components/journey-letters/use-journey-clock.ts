'use client';

import { useEffect, useState } from 'react';

export function useJourneyClock(enabled=true) {
  const [now,setNow] = useState<number|null>(null);
  useEffect(() => {
    if(!enabled)return;
    let timer = 0;
    function sync() {
      window.clearInterval(timer);
      if (document.hidden) return;
      setNow(Date.now());
      timer = window.setInterval(() => setNow(Date.now()),1000);
    }
    function restore(event:PageTransitionEvent) {
      if(event.persisted)sync();
    }
    sync();
    window.addEventListener('pageshow',restore);
    document.addEventListener('visibilitychange',sync);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('pageshow',restore);
      document.removeEventListener('visibilitychange',sync);
    };
  },[enabled]);
  return now;
}
