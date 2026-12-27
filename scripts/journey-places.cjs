// Node 22. Run with the directory containing the extracted GeoNames
// cities500.txt and admin1CodesASCII.txt. See docs/JOURNEY_LETTERS.md.
const fs = require('node:fs');
const path = require('node:path');
const {gzipSync} = require('node:zlib');
const {foldPlace,placeBucket} = require('../src/lib/journey-places.ts');
const input = process.argv[2];
const output = path.join(__dirname,'../public/journeys/places');
const lines = file => fs.readFileSync(path.join(input,file),'utf8').trimEnd().split(/\r?\n/);
const regions = new Map(lines('admin1CodesASCII.txt').map(line=>line.split('\t')));
const countries = new Intl.DisplayNames(['en'],{type:'region'});
const buckets = new Map();
const counts = new Map();
const top = new Map();
const places = lines('cities500.txt').map(line=>{
  const [,city,ascii,aliases,y,x,,,code,,admin,,,,population,,,zone] = line.split('\t');
  const id = foldPlace(city)+'|'+code;
  counts.set(id,(counts.get(id)??0)+1);
  return {id,city,ascii,aliases,lat:+y,lon:+x,code,admin,population:+population,zone};
}).sort((a,b)=>b.population-a.population);
const zones = new Set(places.map(p=>p.zone));
for (const timeZone of zones) new Intl.DateTimeFormat('en',{timeZone});
let entries=0;
for(const {id,city,ascii,aliases,lat,lon,code,admin,population,zone} of places){
  const country=countries.of(code);
  const region=regions.get(code+'.'+admin)??'';
  const short=[city.length>90 ? aliases.split(',')[0] : city,country].join(', ');
  const full=[city,region,country].join(', ');
  const name=counts.get(id)>1 && region && full.length<=90 ? full : short.length<=90 ? short : city;
  if(!zone || !name || name.length>90 || Math.abs(lat)>90 || Math.abs(lon)>180)throw Error(name);
  const keys=new Map();
  function add(text,rank){
    const key=foldPlace(text).replaceAll(' ','');
    if(key && !keys.has(key) && key.length<=90)keys.set(key,rank);
  }
  add(city,0);
  add(ascii,0);
  for(const alias of aliases.split(','))add(alias,1);
  if((top.get(code)??0)<6){
    add(country,2);
    top.set(code,(top.get(code)??0)+1);
  }
  for(const [key,rank] of keys){
    const bucket=placeBucket(key);
    if(!buckets.has(bucket))buckets.set(bucket,[]);
    buckets.get(bucket).push([key,rank,population,name,country,code,region,admin,zone,lat,lon]);
    entries++;
  }
}
fs.mkdirSync(output,{recursive:true});
let bytes=0, largest=0;
for(const [bucket,rows] of buckets){
  rows.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);
  const data=gzipSync(JSON.stringify(rows),{level:9});
  fs.writeFileSync(path.join(output,bucket+'.gz'),data);
  bytes+=data.length;
  largest=Math.max(largest,data.length);
}
console.log({places:places.length,countries:top.size,buckets:buckets.size,entries,bytes,largest});
