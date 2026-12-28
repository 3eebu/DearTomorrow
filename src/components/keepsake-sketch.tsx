import type {SpaceKind} from '@/lib/accounts/identity';

// Shared miniature illustrations for the menu and Studio, in ink and muted washes.
const drawings = {
  games: <g>
    <g transform="rotate(14 31 19)">
      <rect x="20" y="6" width="23" height="24" rx="4" fill="#aa5c5a"/>
      <path fill="#833e45" d="M20 21q1 5 5 5h13q4 0 5-5v5q0 4-5 4H24q-4 0-4-5z"/>
      <path d="M25.5 11h.1m5.8 5.5h.1m5.8 5h.1" stroke="#fff1cf" strokeWidth="3.8"/>
    </g>
    <g transform="rotate(-14 17 29)">
      <rect x="5" y="16" width="25" height="26" rx="5" fill="#f9e6c5"/>
      <path d="M5 33q1 5 5 5h15q4 0 5-5v4q0 5-5 5H10q-5 0-5-5Z" fill="#d6aa7c"/>
      <path d="M11 22h.1m12.5 0h.1M11 32h.1m12.5 0h.1M17.3 27h.1" strokeWidth="3.8"/>
    </g>
  </g>,
  letters: <g transform="rotate(-9 24 24)">
    <path fill="#d5b189" opacity=".45" stroke="none" d="M5 15l39-1-1 25-39-1z"/>
    <path fill="#f7e3bc" d="M4 12q18 1 38-.5L41.5 36Q25 35 4 36Z"/>
    <path fill="#fff1d6" d="M5 35l16-14q2-2 5 0l15 14M4 12l17 15q2 2 5 0l16-15q-19 .8-38 0Z"/>
    <path d="M7 15l11 10m10 0 10-9M7 33h6m-4-2h3" stroke="#b49173" strokeWidth=".9"/>
    <path fill="#a24b4c" d="M18.5 26c-.5-7 10-7 10-.4.4 6.6-9.2 7-10 .4Z"/>
    <path stroke="#f9d5ad" strokeWidth="1.3" d="M21 26q-1-3 2.6-1 3-2 2 .8L23 28Z"/>
  </g>,
  books: <g transform="rotate(9 24 24)">
    <path fill="#805048" d="M10 12 36 7l3 32-25 4q-4 0-4-4Z"/>
    <path fill="#fff0d1" d="m13 35 23-2 .6 5-22 4q-6-.7-1.6-7Z"/>
    <path stroke="#bf9a76" strokeWidth=".9" d="m14 39 19-3"/>
    <path fill="#b36c58" d="M8 11q0-3 4-3L34 4l2 29-24 4q-3 0-3 3Z"/>
    <path fill="#874949" d="m13 8 1.4 28.6-3 .6Q9 38 9 40L8 11q0-2 5-3Z"/>
    <path stroke="#f9d7a0" strokeWidth="1.2" d="m9 14 4-1m-3 19 3-1m5 0q4-11 11-18m-7 12q-6-4-3-7 3 2 3 7Zm0 0q6-6 8-3-1 3-8 3Zm2-4q-4-4-1-7 2 1 1 7Z"/>
    <path fill="#737952" d="m25 38 1 7 2-2 3 1-1-7Z"/>
  </g>,
  trees: <>
    <path fill="#a0a06c" d="M19 29C11 34 2 29 7 22c-4-4 0-10 5-9-1-5 4-7 8-6 4-6 13-3 13 3 6-1 8 4 7 8 6 5 1 12-4 11-3 4-8 2-11-1Z"/>
    <path fill="#ced093" stroke="none" d="M7 22q-3-7 6-8Q12 6 21 8q5-6 10 0l-2 7q-7-2-7 5-4-2-7 3Z"/>
    <path fill="#9e7050" d="M17 42q7-2 5-12l-8-10 9 7 2-14 1 13 9-7-9 11q-2 11 5 12Z"/>
    <path d="M10 43q7-2 10-1m7 0 9 1M14 40l-2-2m3 2v-3m17 3 2-3"/>
    <path stroke="#f7e5b1" strokeWidth="2.3" d="M12 18h1m5-6 1 1m10-3h1m3 6h1m2 9h1m-25 1h1m7-7h1"/>
    <path stroke="#9f5344" d="M11 29v5m6-5v5m-7 0h8"/>
  </>,
  journeys: <>
    <path strokeDasharray="2 3" d="M3 35c17 13 20-9 10-7-9 2 2 20 15 7"/>
    <path fill="#f0cc9c" d="M4 19Q26 13 45 6L33 36 22 26l-6 6-1-9Z"/>
    <path fill="#fff1d8" d="M4 19 45 6 15 23Zm15 5L45 6 33 36Z"/>
    <path fill="#a36154" d="m16 32 3-8 3 2Z"/>
    <path stroke="#bd8960" strokeWidth="1" d="m27 22 12-10m-6 18 3-7"/>
  </>,
};

export function KeepsakeSketch({kind}:{kind:SpaceKind|'games'}) {
  return <svg className="dt-keepsake-sketch" viewBox="0 0 48 48" width="40" height="40"
    fill="none" stroke="#664439" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round"
    aria-hidden="true" focusable="false">{drawings[kind]}</svg>;
}
