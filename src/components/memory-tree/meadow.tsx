import { memo, type CSSProperties } from 'react';

// The meadow shares the branches' ten-second gust. Each tuft pivots at
// its own roots, with the flower heads trailing the lighter grass tips.
function grassMotion(delay:number,turn:number):CSSProperties {
  return {'--mt-gust':delay+'s','--mt-turn':turn+'deg'} as CSSProperties;
}

function Daisy({coral}:{coral:boolean}){
  return <g transform="scale(1 .8)">
    {Array.from({length:11},(_,i)=><g key={i} transform={'rotate('+(i*360/11)+') scale(1 '+(1-.06*(i%3))+')'}>
      <path d="M0 1Q-6-14-2-17Q3-20 3-13L1 1" fill={coral?'#e88443':'#fff3cb'} stroke={coral?'#ab502e':'#c69555'} strokeWidth=".7"/>
      <path d="M0-3L-1-15L1-6" fill={coral?'#ffbb60':'#ecbf75'}/>
    </g>)}
    <circle r="5.7" fill="#995127"/>
    <circle cy="-1" r="4.8" fill="#e5a233" stroke="#f9c85a" strokeDasharray="1 2" strokeWidth="2"/>
    <path d="M-3-2L2-4M-1 0L3-1" stroke="#ffe99a" strokeWidth="1.4"/>
  </g>;
}

export const MeadowEdge=memo(function MeadowEdge({right=false}:{right?:boolean}){
  const delay=right?-4.7:-9.6;
  const turn=right?-1:1;
  // Animate the outer boxes so the browser can reuse the painted petals.
  return <div className="mt-meadow-edge" aria-hidden="true">
    <svg viewBox="0 0 200 176" className="mt-stems" style={grassMotion(delay,turn*4)}>
      <g transform="translate(25 182)">
        <path fill="#696633" d="M4 0Q-18-59-14-128Q-9-54 10 0M6 0Q28-69 93-96Q40-71 12 0M2 0Q-5-96 34-137Q1-81 8 0"/>
        <path d="M4 0Q13-112 63-143" stroke="#826529" strokeWidth="2.8" fill="none"/>
        <path d="M5 0Q14-112 64-143" stroke="#f9d479" strokeWidth="1.3" fill="none"/>
        <g transform="translate(48 -130) rotate(49)">
          {Array.from({length:7},(_,i)=><path key={i} transform={'translate(0 '+(-i*5)+') scale('+(i%2?-1:1)+' 1)'}
            d="M0 0Q-6-4-3-14L-3-21Q2-7 0 0" fill={i%2?'#df9f38':'#ffdc80'} stroke="#af772c" strokeWidth=".5"/>)}
        </g>
      </g>
    </svg>
    <svg viewBox="0 0 200 176" className="mt-stems" style={grassMotion(delay+.36,turn*2.9)}>
      <g transform={right?'translate(69 180)':'translate(48 181)'}>
        <path fill="#61602d" d="M0 0Q24-27 32-76Q27-30 5 0M19-29Q21-59 7-62Q6-46 19-29M24-39Q40-59 56-54Q41-42 24-39"/>
        <path d="M1 0Q20-22 31-74M19-29L10-56M24-39L51-53" fill="none" stroke="#baa052" strokeWidth="1.2"/>
        <g transform={right?'translate(32 -76) rotate(21)':'translate(32 -76) rotate(-13)'}><Daisy coral={right}/></g>
      </g>
    </svg>
    <svg viewBox="0 0 200 176" className="mt-stems" style={grassMotion(delay+.6,turn*4.4)}>
      <g transform="translate(90 183)">
        <path fill="#776f30" d="M0 0Q35-60 98-66Q36-53 6 0M11 0Q43-39 79-39Q49-38 18 0M-10 0Q-1-27 27-48Q5-25-4 0"/>
        <path fill="#c8a449" d="M0 0Q38-60 94-65Q39-57 0 0M14 0Q42-35 74-38Q46-33 14 0"/>
      </g>
    </svg>
  </div>;
});
