export type Place = {name:string;lat:number;lon:number;zone:string};

// Used by both the data generator and the client. Keep vowel marks in Indic
// scripts, and accept accents, punctuation and spacing variations in Latin.
export function foldPlace(value:string) {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f]/gu,'')
    .normalize('NFC').replace(/ß/g,'ss').replace(/ø/g,'o').replace(/ł/g,'l')
    .replace(/['’ʻ.]/gu,'').replace(/[^\p{L}\p{N}\p{M}]+/gu,' ').trim();
}

// A two-character prefix only requests one static file. Single-character
// CJK names have their own buckets so typing a second character still works.
export function placeBucket(key:string) {
  const chars=Array.from(key.replaceAll(' ',''));
  return ((chars[0].codePointAt(0)!*31+(chars[1]?.codePointAt(0)??0))%96).toString(16);
}

export type PlaceRow = [
  key:string, rank:number, population:number, name:string, country:string, code:string,
  region:string, regionCode:string, zone:string, lat:number, lon:number
];

const shortcuts:Record<string,string[]> = {GB:['uk','britain'],US:['usa','america'],AE:['uae']};
function matchesArea(row:PlaceRow, qualifier:string) {
  const [, , , , country,code,region,regionCode]=row;
  const areas=[country,code,region,regionCode,...(shortcuts[code]??[])].map(foldPlace);
  return qualifier.split(' ').every(word=>areas.some(area=>area.split(' ').some(part=>part.startsWith(word))));
}

// Each bucket is sorted by folded spelling. Search the contiguous prefix
// range, then rank exact spellings, common names and aliases by population.
export function findPlaces(rows:PlaceRow[], query:string):Place[] {
  const q=foldPlace(query);
  if(!q)return [];
  const matches=new Map<string,{place:Place;score:number}>();
  const words=q.split(' ');
  for(let end=words.length;end>0;end--){
    const prefix=words.slice(0,end).join('');
    const single=Array.from(prefix).length===1;
    if(end<words.length && single)break;
    const qualifier=words.slice(end).join(' ');
    let lo=0, hi=rows.length;
    while(lo<hi){
      const mid=(lo+hi)>>>1;
      if(rows[mid][0]<prefix)lo=mid+1;
      else hi=mid;
    }
    for(let i=lo;i<rows.length && rows[i][0].startsWith(prefix);i++){
      const row=rows[i];
      const [key,rank,population,name,,,,,zone,lat,lon]=row;
      if(single && key!==prefix)continue;
      if(qualifier && !matchesArea(row,qualifier))continue;
      // Three-letter aliases often double as airport codes. Favour a
      // populous city over such a code while the user is still typing.
      const exact=key===prefix;
      const tier=rank===0 ? (exact?0:2) : rank===2 ? (exact?1:5) :
        exact ? (key.length<=3?2:1) : 4;
      const score=tier*1e9-population;
      const id=lat+','+lon;
      if((matches.get(id)?.score??Infinity)>score)matches.set(id,{place:{name,lat,lon,zone},score});
    }
    if(matches.size)break;
  }
  return [...matches.values()].sort((a,b)=>a.score-b.score).slice(0,6).map(item=>item.place);
}
