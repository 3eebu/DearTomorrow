const marks = {
  photo:'M3 6h5l1.5-2h5L16 6h5v13H3ZM16.2 12.5a4.2 4.2 0 1 1-8.4 0 4.2 4.2 0 1 1 8.4 0Z',
  down:'M5 9l7 7 7-7',
  tree:'M11 20v-7L8 10m3 6 5-5m-8 9h8M5 15a4 4 0 0 1-1-7 4 4 0 0 1 4-4 4.6 4.6 0 0 1 8 0 4 4 0 0 1 4 5 3.7 3.7 0 0 1-4 6',
  timeline:'M6 2v3m0 4v6m0 4v3M4 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0m0 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0M12 6h9m-9 4h5m-5 6h8m-8 4h5',
  calendar:'M4 5h16q1 0 1 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 1-2ZM7 3v4m10-4v4M3 10h18M7.5 14h1m3 0h1m3 0h1m-9 3h1m3 0h1',
  landscape:'M3 5h18v14H3ZM3 16l6-6 4 4 3-3 5 5M15 8h1',
  search:'M17 10.5a6.9 6.9 0 1 1-13.8 0 6.9 6.9 0 1 1 13.8 0ZM15.2 15.3 21 21',
  plus:'M5 12h14M12 5v14',
  close:'M6 6l12 12M18 6 6 18',
  back:'M20 12H4m6-6-6 6 6 6',
  more:'M4 12h.1m7.9 0h.1m7.9 0h.1',
  zoom:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6M7 10h6m-3-3v6',
  pause:'M8 5v14m8-14v14',
  play:'M7 4.5v15L19 12Z',
  expand:'M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5',
  shrink:'M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6',
  heart:'M12 20C10 18 2 13 2 8.6 2 3 9 2 12 7c3-5 10-4 10 1.6C22 13 14 18 12 20Z',
  star:'M12 2c.8 6.5 2.3 8.8 9 10-6.7 1-8.2 3.2-9 10-.8-6.8-2.3-9-9-10 6.7-1.2 8.2-3.5 9-10Z',
  next:'M9 5l7 7-7 7',
  previous:'M15 5l-7 7 7 7',
  leaf:'M3 21Q12 15 17 8M6 18C2 4 15 6 21 3c-.4 10-4 18-15 15ZM11 14l.5-4M12 13l4 .5',
};

export function TreeIcon({name,size=18}:{name:keyof typeof marks;size?:number}) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth={name==='more'?3.1:1.65} strokeLinecap="round" strokeLinejoin="round">
    <path d={marks[name]}/>
  </svg>;
}

// A pressed twig, repeated on the title and the journal page.
export function Sprig(){
  return <svg className="mt-sprig" viewBox="0 0 54 59" aria-hidden="true" fill="none">
    <g fill="#737840">
      <path d="M22 38Q3 39 4 17Q18 19 22 38Z"/>
      <path d="M26 31Q14 9 34 2Q36 17 26 31Z" fill="#8b8949"/>
      <path d="M24 34Q34 16 51 20Q45 36 24 34Z" fill="#56633a"/>
      <path d="M16 46Q27 33 42 43Q27 52 16 46Z" fill="#9b8d45"/>
    </g>
    <path stroke="#705231" strokeLinecap="round" strokeWidth="1.45" d="M7 56Q24 41 27 25M20 39l-4-9m7 5 8-5M15 47l8-4"/>
    <path stroke="#fff1bf" strokeWidth=".9" d="M26 29Q25 20 32 6M7 21l13 15m6-3q9-6 21-11M19 45q9-3 19-2"/>
  </svg>;
}
