export function CategoryCover() {
  return <svg viewBox="0 0 280 224" aria-hidden="true" fill="#183d63">
    <rect width="280" height="224" fill="#f6bd50"/>
    <g transform="rotate(10 154 110)">
      <rect x="69" y="31" width="164" height="165" fill="#bf492f" rx="8"/>
      <rect x="65" y="25" width="164" height="165" fill="#fb6747" rx="8"/>
    </g>
    <g transform="rotate(-9 136 112)">
      <rect x="45" y="29" width="170" height="169" rx="8"/>
      <rect x="45" y="25" width="170" height="168" fill="#fff9de" rx="8"/>
      {[51,79,107,135,163].map(y=><path key={y} d={'M46 '+y+'h168'} stroke="#a8cccb"/>)}
      <path d="M72 25v168" stroke="#ee9279"/>
      {[65,109,153].map(y=><circle key={y} cx="58" cy={y} r="4" fill="#f6bd50"/>)}
      <path d="M87 113 83 65l26 17q21-8 40 0l26-17-5 47c20 51-101 51-83 1"/>
      <path d="M102 109q6-9 12 0m27 0q6-9 12 0m-34 11q8 11 16 0m-8 4v-8m-40-2-15-4m14 12-15 3m96-11 15-4m-14 12 15 3" fill="none" stroke="#fff9de" strokeWidth="3" strokeLinecap="round"/>
      <path d="M121 114h12l-6 6" fill="#fa9275"/>
      <path d="M93 164q24-9 41-1t33-1" stroke="#e55236" strokeWidth="3" fill="none"/>
    </g>
    <g className="dg-letter">
      <g transform="rotate(27 205 109)">
        <rect x="194" y="28" width="22" height="147" rx="5"/>
        <path d="M194 52h22v123h-22Z" fill="#e9583d"/>
        <path d="M197 52h6v123h-6Z" fill="#ff8861"/>
        <path d="M194 175h22l-11 23Z" fill="#ffe4b0"/>
        <path d="M200 188h10l-5 10Z"/>
        <path d="M194 43h22" stroke="#f9ecbd" strokeWidth="8"/>
      </g>
    </g>
    <path d="M27 42 17 31m21 3-3-15m-13 35L8 51m231 116 14-10m-9 21 18-1m-21 12 9 8" stroke="#183d63" strokeWidth="3.5" strokeLinecap="round"/>
  </svg>;
}
