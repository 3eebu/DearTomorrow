// Lettering in a 58-unit cap height. Reuse the two repeated letterforms so
// the mark has the same spacing and silhouettes on every platform.
const a = 'M24 38C24 33 24 28 21 28C17 28 17 37 9 37C-4 37 0 17 24 17Q44 17 44 33V45C44 50 49 47 49 51C49 59 29 63 26 55Q25 53 23 55C11 65 0 58 0 49C0 38 13 38 24 38ZM24 43C17 42 16 53 21 53Q25 53 24 43Z';
const d = 'M27 19V13C27 9 22 11 22 7C22 3 38 -1 44 -1Q48 -1 48 4V45C48 48 53 46 53 51C53 55 38 59 32 59C27 59 30 53 27 53C16 66 0 57 0 39C0 24 11 13 24 19Q27 21 27 19ZM27 38C27 19 19 22 19 37C19 55 27 58 27 38Z';

export function ArcadeLogo() {
  return <svg viewBox="0 0 716 108" fill="currentColor" aria-hidden="true">
    <g transform="translate(44 68) scale(.88)">
      <path className="dg-cord" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round"
        pathLength="1" d="M-5 -18C-11 -36 10 -33 22 -44C26 -48 38 -56 34 -63C31 -69 24 -67 21 -60C16 -67 7 -66 7 -59C7 -52 23 -42 31 -41Q47 -38 58 -52"/>
      <g transform="rotate(-13)">
        <path d="M-35 -9C-31 -24 -12 -25 -6 -19H6C12 -25 31 -24 35 -9L43 18C46 36 30 40 19 24L12 16H-12L-19 24C-30 40 -46 36 -43 18Z"/>
        <g fill="var(--arcade-paper)">
          <path d="M-26 -4H-20V-10H-14V-4H-8V2H-14V8H-20V2H-26Z"/>
          <circle cx="15" cy="3" r="4.2"/><circle cx="25" cy="-5" r="4.2"/>
        </g>
      </g>
    </g>
    <g transform="translate(116 37) skewX(-8) scale(.975 1)" fillRule="evenodd">
      <path d="M6 13C6 9 0 10 0 6C0 -2 34 -2 34 6C34 10 28 9 28 13V21Q28 24 31 24H38Q41 24 41 21V13C41 9 35 10 35 6C35 -2 69 -2 69 6C69 10 63 9 63 13V46C63 50 69 49 69 53C69 61 35 61 35 53C35 49 41 50 41 46V36Q41 33 38 33H31Q28 33 28 36V46C28 50 34 49 34 53C34 61 0 61 0 53C0 49 6 50 6 46Z"/>
      <path transform="translate(70)" d={a}/>
      <path transform="translate(118)" d={d}/>
      <path transform="translate(172)" d="M4 31C4 27 0 28 0 24Q0 19 19 17Q24 17 24 21V44C24 51 30 50 30 44V31C30 27 26 28 26 24Q26 19 45 17Q50 17 50 21V45C50 49 54 47 54 51C54 56 40 59 34 59C30 59 32 52 29 54C18 64 4 60 4 46Z"/>
      <path transform="translate(225)" d="M9 19C-6 16 0 -1 11 0C28 1 19 25 5 31Q-2 33 0 28Q10 20 9 19Z"/>
      <path transform="translate(244)" d="M35 18C39 18 45 31 38 32C32 33 29 22 24 26C19 32 42 32 42 45C42 56 29 62 13 58Q2 60 1 48C0 41 6 42 9 46C17 55 23 51 19 47C17 45 1 43 1 30C1 19 17 15 28 18Q31 19 35 18Z"/>
      <path transform="translate(303)" d="M5 48L24 9C30 -4 44 -4 50 9L66 46C68 50 72 50 72 53C72 61 36 61 36 53C36 49 43 50 39 44Q38 42 34 42H23C18 42 16 49 21 50C37 60 0 63 0 54Q0 51 5 48ZM25 33H35L30 21Z"/>
      <path transform="translate(376)" d="M5 32C5 27 0 29 0 25C0 21 14 17 20 17C26 17 22 27 26 22C34 11 48 18 44 30C42 37 33 39 29 34Q25 30 25 36V45C25 50 31 48 31 53C31 61 0 61 0 54C0 49 5 50 5 46Z"/>
      <path transform="translate(421)" d="M42 29C42 38 30 39 27 31C22 20 16 32 24 41C32 50 42 37 42 46C42 57 18 66 6 53C-7 40 2 17 24 17Q42 17 42 29Z"/>
      <path transform="translate(465)" d={a}/>
      <path transform="translate(514)" d={d}/>
      <path transform="translate(567)" d="M21 42C26 52 43 40 43 46C43 58 18 66 6 53C-9 37 6 12 30 18C42 21 48 40 39 40H22Q20 40 21 42ZM18 32Q18 34 25 33C29 22 18 21 18 32Z"/>
    </g>
  </svg>;
}

export function Trophy() {
  return <svg viewBox="-13 -13 26 26" width="22" height="22" aria-hidden="true" fill="none"
    stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8">
    <path d="M-7 -9H7V-3Q7 5 0 5Q-7 5 -7 -3ZM0 5V10M-5 10H5M7 -6H11Q11 1 6 1M-7 -6H-11Q-11 1 -6 1"/>
  </svg>;
}

export function WordCover() {
  return <svg viewBox="0 0 280 224" aria-hidden="true">
    <path fill="#f2b2b1" d="M0 0h280v224H0Z"/>
    <g transform="rotate(-16 100 105)">
      <rect x="46" y="34" width="108" height="139" rx="9" fill="#932526"/>
      <rect x="46" y="30" width="108" height="139" rx="9" fill="#bd3034"/>
      <path fill="#fff8df" fillRule="evenodd" d="M60 132v-9h8l24-60h18l24 60h7v9h-36v-9h8l-4-11H86l-4 11h9v9ZM90 101h15l-8-21Z"/>
    </g>
    <g className="dg-letter">
      <g transform="rotate(13 179 121)">
        <rect x="125" y="54" width="108" height="139" rx="9" fill="#542341"/>
        <rect x="125" y="50" width="108" height="139" rx="9" fill="#fff8df"/>
        <path fill="#293d78" d="M146 85h66v10l-42 49h29l3-14h10v25h-67v-10l43-49h-28l-3 14h-11Z"/>
        <path fill="#bd3034" d="M140 74c-20-14-3-17 0-10 3-7 20-4 0 10Zm78 105c-20-14-3-17 0-10 3-7 20-4 0 10Z"/>
      </g>
    </g>
    <path stroke="#bd3034" strokeWidth="4" strokeLinecap="round" d="m189 31 5-12m10 20 12-11m3 21 13-3"/>
  </svg>;
}

export function WatermelonCover() {
  return <svg viewBox="0 0 280 224" fill="#155746">
    <path fill="#c9db83" d="M0 0H280V224H0Z"/>
    <g className="dg-slice">
      <g transform="rotate(-23 140 110)">
        <path d="M29 73A111 111 0 0 0 251 73Z"/>
        <path fill="#fff8df" d="M43 73A97 97 0 0 0 237 73Z"/>
        <path fill="#f65039" d="M51 73A89 89 0 0 0 229 73Z"/>
        {[68,34].map((radius,row) => <g key={radius} transform="translate(140 73)">
          {(row ? [-60,-20,20,60] : [-75,-50,-25,0,25,50,75]).map(angle =>
            <path key={angle} transform={`rotate(${angle}) translate(0 ${radius})`} d="M0 -7Q-8 5 0 5Q8 5 0 -7Z"/>)}
        </g>)}
      </g>
    </g>
    <path stroke="#155746" strokeLinecap="round" strokeWidth="4" d="M54 51l-6 -10M72 45l2 -16M90 49l7 -8"/>
    <path transform="translate(218 175) rotate(32)" d="M0 -10Q-11 7 0 7Q11 7 0 -10Z"/>
    <path transform="translate(236 153) rotate(55)" d="M0 -10Q-11 7 0 7Q11 7 0 -10Z"/>
  </svg>;
}
