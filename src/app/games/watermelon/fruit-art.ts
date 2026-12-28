// Original little orchard portraits. Each is drawn once at sprite resolution
// and shared between the playfield, the queue and the growth chart.
const palettes=[
  ['#a1b7ff','#6675cd','#414093','#34316d'],
  ['#ff9481','#fa5263','#cf2c4b','#922845'],
  ['#ebf787','#bad954','#70ae46','#508439'],
  ['#e1a0ef','#ad6acd','#8247ae','#653582'],
  ['#ffde75','#ffad3d','#f48020','#bf6220'],
  ['#fff0a5','#ffa997','#f6747b','#cf575d'],
  ['#ff9975','#fa5751','#d33139','#ac3532'],
  ['#ffed80','#e5db50','#b5b944','#868832'],
  ['#eff994','#b6dc80','#70b680','#40825b'],
  ['#b4eb87','#57c68c','#239b74','#16674e'],
];
const leaf='<path d="M0 -38 Q-3 -47 4 -51" fill="none" stroke="#754029" stroke-width="3.8" stroke-linecap="round"/><path d="M1 -43 Q8 -58 24 -51 Q17 -35 1 -43Z" fill="#64ac50" stroke="#42773c" stroke-width="1.8"/><path d="M3 -44l13 -5" stroke="#cae782" stroke-width="1.6"/>';
const lines=(numbers:number[],make:(n:number)=>string)=>numbers.map(make).join('');
const details=[
  '<path d="M-20 -28l6 -11 7 9 12 -4 -4 11 8 7 -13 1 -7 8 -4 -10 -13 -4Z" fill="#4b5098"/><ellipse cx="-10" cy="-23" rx="7" ry="5" fill="#363475"/>',
  '<path d="M-1 -33Q-5 -48 13 -54" fill="none" stroke="#743b31" stroke-width="4"/><path d="M6 -49q-21 -14 -30 0 18 10 30 0Z" fill="#619748"/>',
  lines([-30,-15,0,15,30],x=>'<ellipse cx="'+x+'" cy="'+(-27+x*x/95)+'" rx="2" ry="3" fill="#739e34" opacity=".6"/>'),
  '<path d="M4 -42 Q-8 -32 0 -13 M5 39 Q-2 33 1 27" fill="none" stroke="#643d91" stroke-width="3" opacity=".65"/>',
  '<path d="M0 -34l-10 -4 7 -1 3 -6 4 6 9 -1 -8 5 -3 6Z" fill="#679445"/>'+lines([0,1,2,3,4,5,6,7],n=>'<circle cx="'+(Math.cos(n*9)*32)+'" cy="'+(Math.sin(n*9)*32)+'" r="1.5" fill="#e37e23"/>'),
  '<path d="M-1 -37Q10 -24 5 -10M0 43q7 -6 5 -13" stroke="#ee7573" stroke-width="2.5" fill="none"/>',
  '<path d="M-12 -36 Q-2 -26 13 -35" fill="none" stroke="#cd3731" stroke-width="3"/>',
  '<path d="M-29 27l1 1m-6 -7 1 1m61 4 1 1m-6 5 1 1M-5 -26l1 1M5 -23l1 1" stroke="#98852e" stroke-width="2" stroke-linecap="round"/>',
  '<g stroke="#fcfaa7" stroke-width="1.4" opacity=".64" fill="none">'+lines([-48,-32,-16,0,16,32,48],x=>'<path d="M'+x+' -60l42 120m-42 -120l-42 120"/>')+'</g>',
  '<g fill="#16795b" opacity=".83">'+lines([-1,1],k=>'<g transform="scale('+k+' 1)"><path d="M3 -46Q23 -32 21 -13L16 -19 15 -14Q13 -33 3 -46M19 -42Q55 -12 32 29L34 15 30 20Q42 -8 19 -42M5 46Q10 32 11 24L15 29 21 22Q17 38 5 46"/></g>')+'</g>',
];
const berry='M0 -41C13 -49 38 -36 42 -16C53 21 26 45 0 44C-25 45 -53 20 -42 -16C-37 -37 -12 -49 0 -41Z';
const shapes:Record<number,string>={
  1:berry,5:berry,6:berry,
  7:'M-23 -31Q-17 -44 0 -44Q17 -44 23 -31C27 -18 44 -12 44 11Q43 45 0 44Q-43 45 -44 11C-44 -12 -27 -18 -23 -31Z',
};
function portrait(i:number){
  const [light,base,dark,edge]=palettes[i];
  const outline=shapes[i]??'M0 -44a44 44 0 1 0 .01 0Z';
  const face=i===0?'#211b47':'#572d32';
  const eyes=lines([-1,1],side=>{
    const wink=(i===5&&side===1)||i===3||i===9;
    const x=side*14;
    return '<ellipse cx="'+side*22+'" cy="12" rx="6.4" ry="3.8" fill="#ff7682" opacity=".74"/>'+
      (wink?'<path d="M'+(x-4.5)+' 4q4 -8 9 0" stroke="'+face+'" stroke-width="3.6" stroke-linecap="round" fill="none"/>':
      '<ellipse cx="'+x+'" cy="2" rx="3.7" ry="5.4" fill="'+face+'"/><circle cx="'+(x-1)+'" cy=".1" r="1.25" fill="white"/>');
  });
  const smile=i===4||i===9||i===1?'<path d="M-7 9Q0 11 7 9Q5 20 0 19Q-5 20 -7 9" fill="#772f36" stroke="#56272b" stroke-width="2"/><path d="M-4 16q4 -4 8 0Q0 21 -4 16" fill="#ff8991"/>':
    '<path d="M-5 10q5 7 10 0" stroke="'+face+'" stroke-width="3" fill="none" stroke-linecap="round"/>';
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-56 -56 112 112" width="336" height="336">
  <defs><radialGradient id="f" cx="34%" cy="22%" r="80%"><stop stop-color="${light}"/><stop offset=".59" stop-color="${base}"/><stop offset="1" stop-color="${dark}"/></radialGradient><clipPath id="skin"><path d="${outline}"/></clipPath></defs>
  <path d="${outline}" fill="url(#f)" stroke="${edge}" stroke-width="2.4"/>
  <g clip-path="url(#skin)"><path d="M-47 -4Q-21 63 46 4V48H-48" fill="${edge}" opacity=".14"/></g>
  <g ${i===8?'clip-path="url(#skin)"':''}>${details[i]}</g>
  ${[2,3,4,5,6,7].includes(i)?leaf:''}
  <path d="M-32 -16Q-29 -23 -23 -26" stroke="#fffcea" stroke-width="5.4" opacity=".72" fill="none" stroke-linecap="round"/>
  <circle cx="-34" cy="-8" r="2.2" fill="white" opacity=".73"/>
  <g transform="translate(0 ${i===7?5:1})">${eyes}${smile}</g></svg>`;
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
export const portraits=palettes.map((_,i)=>portrait(i));
