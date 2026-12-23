// Offline, seamless relief maps for the Adventure Book. Run with node scripts/binding-grain.cjs.
// Mid-grey is neutral. Raking light on a height field gives the surface its grain
// without generating noise, drawing to a canvas or running filters in the browser.
const sharp = require('sharp');
const path = require('node:path');
const size = 512;
const wrap = (n, period) => ((n % period) + period) % period;
const smooth = t => t*t*(3-2*t);
const mix = (a,b,t) => a+(b-a)*t;
const sq = n => n*n;
let seed = 218;
const samples = Float32Array.from({length:65536}, () => {
  seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
  return seed / 4294967296 - .5;
});
const random = (x,y) => samples[(Math.imul(x,38231)^Math.imul(y,1453)) & 65535];

function noise(x,y,n,m=n) {
  x *= n/size;
  y *= m/size;
  const i=Math.floor(x), j=Math.floor(y);
  const u=wrap(i,n), v=wrap(j,m), a=(u+1)%n, b=(v+1)%m;
  const f=smooth(x-i);
  return mix(mix(random(u,v),random(a,v),f),mix(random(u,b),random(a,b),f),smooth(y-j));
}

// The distance between the two closest pores falls to zero in the crease.
// Warp the grid at three scales so the islands aren't regular polygons.
function hide(x,y) {
  const n=53,m=70;
  const u=(x+noise(x,y,7)*29+noise(x,y,31)*4+noise(x,y,115)*2)*n/size;
  const v=(y+noise(y,x,9)*19+noise(y,x,45)*4+noise(y,x,141)*1.6)*m/size;
  const i=Math.floor(u), j=Math.floor(v);
  let first=8,second=8;
  for(let a=i-1;a<=i+1;a++) for(let b=j-1;b<=j+1;b++){
    const p=wrap(a,n),q=wrap(b,m);
    const d=sq(u-a-.5-random(p,q))+sq(v-b-.5-random(q,p+13));
    if(d<first){second=first;first=d;}
    else if(d<second)second=d;
  }
  const crease=Math.sqrt(second)-Math.sqrt(first);
  return 1-Math.exp(-crease*6)-.35*first;
}
function linen(x,y) {
  const u=x*76/size+noise(y,x,7,83)*.35;
  const v=y*88/size+noise(x,y,9,67)*.32;
  const warp=Math.cos(u*Math.PI),weft=Math.cos(v*Math.PI);
  return .33*(sq(warp)+sq(weft))+.52*warp*weft+
    .32*noise(x,y,220,13)+.35*noise(x,y,9,227);
}

async function material(name,height,strength,grain) {
  const field = Float32Array.from({length:size*size},(_,i)=>height(i%size,Math.floor(i/size)));
  const pixels = Buffer.alloc(field.length);
  for(let i=0;i<field.length;i++){
    const x=i%size,y=Math.floor(i/size);
    const slope=field[y*size+(x+1)%size]-field[y*size+wrap(x-1,size)]+
      field[((y+1)%size)*size+x]-field[wrap(y-1,size)*size+x];
    const value=128+strength*slope+grain*random(x,y)+noise(x,y,14)*16+noise(x,y,5)*19;
    pixels[i]=Math.round(Math.min(255,Math.max(0,value)));
  }
  await sharp(pixels,{raw:{width:size,height:size,channels:1}})
    .webp({quality:84,effort:5}).toFile(path.join(__dirname,'../public/study/'+name+'.webp'));
}

async function build(){
  await material('hide',hide,55,33);
  await material('weave',linen,43,34);
  await material('nap',(x,y)=>noise(x,y,230,77)+.45*noise(x,y,89,14),31,58);
  await material('pulp',(x,y)=>noise(x,y,108)+.5*noise(x,y,30)+.6*noise(x,y,26,229),30,34);
}
build().catch(error=>{console.error(error);process.exitCode=1;});
