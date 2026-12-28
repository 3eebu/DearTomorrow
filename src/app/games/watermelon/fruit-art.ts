import {fruits} from '@/lib/watermelon';

// All features stay inside the contact circle. The same drawing rolls in the
// playfield and appears upright in the queue, fruit key and evolution wheel.
function ink(colour:string,d:string,width=2.3){
  return `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
}
function paint(colour:string,d:string){
  return `<path d="${d}" fill="${colour}"/>`;
}
function dot(x:number,y:number,r:number,c:string){
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
}
function pair(x:number,y:number,r:number,c:string){
  return dot(-x,y,r,c)+dot(x,y,r,c);
}
const gloss=`<ellipse cx="34" cy="-16" rx="6.1" ry="8.1" transform="rotate(-31 34 -16)" fill="white"/>`+
  ink('#fff','M39 -3Q41 2 39 10',5.1);
const seeds=[[-21,-19],[-7,-22],[7,-22],[21,-19],[-29,-5],[-14,-7],[0,-4],[15,-7],[28,-5]];
const lattice=[-60,-30,0,30,60].map(y=>ink('#ffef2e',`M-60 ${y-38}L60 ${y+38}M-60 ${y+38}L60 ${y-38}`,3.4)).join('');
const net=[-46,-24,0,24,46].map(x=>ink('#d8ff09',`M${x-14} -49Q${x+27} 0 ${x-12} 52 M-52 ${x-8}Q0 ${x+23} 53 ${x-8}`,3.7)).join('');
const spiral='m0 0 c2 5 -5 6 -6 1 c-2 -10 15 -10 13 2';
const stripes=[-1,1].map(sign=>`<g transform="scale(${sign} 1)">`+
  paint('#009811','M6 -50L12 -42 10 -38 18 -29 16 -21 21 -13 18 1 23 16 17 25 19 30 10 49H26Q36 23 32 8L34 -4 28 -14 30 -24 21 -33 24 -44Z')+
  paint('#008b14','M28 -44L36 -24 34 -21 41 -3 38 9 40 16 30 43 52 31V-37Z')+'</g>').join('');

type Skin={core:string; shade:string; rim:string; art:string; shine?:string};
const skins:Record<(typeof fruits)[number]['name'],Skin>={
  Cherry:{
    core:'#e54d83',shade:'#f12554',rim:'#da002e',
    art:paint('#51f77a','M5 -30C-4 -35 -11 -22 -4 -14Q9 -10 6 -18L2 -21 6 -23Z')+
      pair(22,12,4.4,'#392d41')+pair(21,10,1.45,'#fff')+
      ink('#492438','M-4 20q4 8 8 0',2.7)+ink('#fec2c7','M-26 21l-2 4M-20 21l-2 4M21 21l-2 4M27 21l-2 4'),
    shine:ink('#fff','M-37 -13Q-41 -6 -40 1',4.8)+dot(-39,10,2.7,'white'),
  },
  Strawberry:{
    core:'#ff8686',shade:'#f36768',rim:'#ef4f4e',
    art:paint('#25ec62','M-29 -34Q0 -51 29 -34Q14 -35 5 -38Q9 -33 16 -32Q5 -30 0 -36Q-6 -30 -18 -32Q-9 -34 -6 -38Z')+
      seeds.map(([x,y])=>ink('#db212b',`M${x} ${y}v3.5`,2)).join('')+
      ink('#b40915','M-27 13q5 -9 12 -2M15 11q7 -7 12 2M2 17q-7 3 -1 6q-6 5 1 8M-28 22l-2 3m7 -3l-2 3M23 22l-2 3m7 -3l-2 3',2.5),
  },
  Grape:{
    core:'#e078fb',shade:'#d96bfc',rim:'#c439ff',
    art:paint('#13d400','M-10 -29Q-4 -46 13 -46Q5 -39 -10 -29')+
      ink('#c741e5','M-24 -1h3M21 -1h3',4.6)+ink('#67009f','M-21 9q3 -1 6 0M15 9q4 -1 6 0M0 20C-6 19 -6 35 0 35S6 20 0 20Z',2.5),
    shine:gloss.replace('M39 -3Q41 2 39 10','M40 -2l.2 2'),
  },
  Pear:{
    core:'#ffad42',shade:'#ffb553',rim:'#e7a900',
    art:paint('#d68011','M-12 -17Q-13 -37 -2 -43L-5 -31Q0 -40 9 -39L-3 -27Q4 -33 19 -30Q14 -25 -4 -24Z')+
      ink('#9e4e00','M-23 4q4 9 9 1M14 5q5 8 9 -1M-7 20q7 -8 14 0',2.5),
  },
  Orange:{
    core:'#e78b53',shade:'#f38327',rim:'#ff6a28',
    art:paint('#f68013','M-45 13Q-3 57 45 5Q41 42 0 48Q-37 44 -45 13Z')+
      ink('#00840b','M-5 -30Q-1 -37 -3 -44M-2 -37Q5 -47 20 -34',3.8)+
      paint('#15c300','M7 -41Q21 -40 27 -28Q18 -30 7 -41Z')+
      pair(21,8,4.5,'#bb4004')+dot(-22,7,1.4,'#ffb77d')+dot(20,7,1.4,'#ffb77d')+
      ink('#b94103','M-7 22q6 -8 14 0')+ink('#f6a76b','M-37 18q5 9 12 13',5)+dot(-38,-7,2.6,'#f5a86d'),
  },
  Apple:{
    core:'#ff7d81',shade:'#ff4748',rim:'#fb1719',
    art:paint('#ed3e40','M-19 -43Q-1 -20 16 -44Z')+
      ink('#740c00','M-14 -45q2 7 13 9l1 3m-2 -4q6 -4 17 -4',3.8)+
      paint('#12ca00','M-1 -37Q10 -40 17 -26Q11 -27 -1 -37Z')+
      pair(23,7,4.35,'#910606')+ink('#8d0706','M-7 15h14a5 5 0 0 1 0 10H-7a5 5 0 0 1 0 -10M-4 15v10M4 15v10M-12 20h24',2.25),
  },
  Lemon:{
    core:'#f6e668',shade:'#edda4d',rim:'#cfb401',
    art:paint('#e5ae01','M3 -47Q-8 -42 -2 -24L2 -39L7 -46Z')+
      [[-33,-19],[-28,-9],[-37,-8],[-29,0],[-38,4],[-32,13],[-34,19],[-24,20]].map(([x,y])=>dot(x,y,1.8,'#eac442')).join('')+
      pair(15,10,3.9,'#896e08')+ink('#896e08','M-22 7q5 0 8 4M9 7q4 0 7 4M-4 25q4 -8 8 0',2.1),
  },
  Peach:{
    core:'#f17ce7',shade:'#f764d1',rim:'#f526de',
    art:paint('#fff1fd33','M-45 -10Q-7 28 45 -9Q37 33 -3 32Q-38 31 -45 -10Z')+
      paint('#1fc800','M-2 -46Q13 -46 21 -29Q13 -32 -2 -46Z')+
      ink('#b4095b','M-16 8l6 -2 -6 -3M16 8l-6 -2 6 -3M-11 16l15 -1q-3 15 -8 1M-23 15l1 1m4 -1l1 1M17 15l1 1m4 -1l1 1',1.95),
  },
  Pineapple:{
    core:'#f4e30a',shade:'#ffdc0d',rim:'#ffbf00',
    art:lattice+paint('#00c02b','M-16 -39Q-16 -47 -8 -46Q-4 -50 2 -47Q13 -49 15 -40Q4 -43 -16 -39Z')+
      paint('#009d25','M-15 -39Q-12 -45 -6 -42Q5 -46 15 -39L9 -40L10 -35Q1 -38 -9 -35L-8 -39Z')+
      ink('#a96100','M-18 5q4 6 10 0M8 5q6 6 10 0M-3 19q3 -2 6 0',2.3),
  },
  Melon:{
    core:'#ceff56',shade:'#9dfe34',rim:'#69f000',
    art:`<g transform="rotate(-24)">${net}</g>`+
      ink('#008e0a','M-6 -45q5 8 16 11M4 -27q5 -8 16 -8',4.3)+dot(22,-34,3.2,'#008e0a')+
      ink('#2a7700','M-20 6'+spiral+'M18 6'+spiral+'M-3 18q3 -.8 6 0',2.1),
  },
  Watermelon:{
    core:'#7bda00',shade:'#5ec506',rim:'#00a614',
    art:stripes+ink('#183f02','M-21 2l4 4 -4 3M21 2l-4 4 4 3M-8 12q4 7 8 0q4 7 8 0',2.5)+
      ink('#d1fa61','M-24 14l-2 3m7 -3l-2 3M21 14l-2 3m7 -3l-2 3',1.6),
  },
};

export const portraits=fruits.map(({name})=>{
  const skin=skins[name];
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="768" height="768" viewBox="-50 -50 100 100">
    <defs>
      <radialGradient id="colour" cx="51%" cy="48%" r="52%">
        <stop stop-color="${skin.core}"/><stop offset=".42" stop-color="${skin.core}"/>
        <stop offset=".88" stop-color="${skin.shade}"/><stop offset="1" stop-color="${skin.rim}"/>
      </radialGradient>
      <clipPath id="edge"><circle r="46.5"/></clipPath>
    </defs>
    <circle r="48.25" fill="url(#colour)" stroke="${skin.rim}" stroke-width="3.5"/>
    <g clip-path="url(#edge)">${skin.art}${skin.shine??gloss}</g>
  </svg>`;
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
});
