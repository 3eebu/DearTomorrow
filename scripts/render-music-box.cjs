// Offline porcelain miniature. Bake one 3D turn with fixed window light into a
// 12 by 8 sheet so a book needs no WebGL context or per-frame JS for the dancer.
// From the project root run node scripts/render-music-box.cjs
const sharp = require('sharp');
const width = 144, height = 176, columns = 12, rows = 8, samples = 2;
const w = width*samples, h = height*samples, tau = Math.PI*2;
const rgba = Buffer.alloc(w*h*4);
const depth = new Float32Array(w*h);
const gold = [223,151,56], ivory = [255,247,224], skin = [254,214,177];
const hair = [96,47,23], rose = [216,112,102], silk = [250,183,156];

function render(frame) {
  rgba.fill(0);
  depth.fill(-Infinity);
  const angle = (frame/(columns*rows) - .06)*tau;
  const c = Math.cos(angle), s = Math.sin(angle);
  // Model coordinates in millimetres, up is Y, stage centre at the origin.
  function vertex(x,y,z) {
    const side = c*x+s*z, front = c*z-s*x;
    return [w/2+side*samples, h-(y*.985-front*.173+9)*samples, front*.985+y*.173];
  }
  function triangle(a,b,d,colour) {
    const u=b[0]-a[0], v=b[1]-a[1], q=b[2]-a[2];
    const i=d[0]-a[0], j=d[1]-a[1], k=d[2]-a[2];
    const area=u*j-v*i;
    if (Math.abs(area)<.001) return;
    const nx=(v*k-q*j)*samples/area, ny=(q*i-u*k)*samples/area;
    const inv=1/Math.hypot(nx,ny,1);
    const light=Math.max(0,(-.47*nx-.63*ny+.61)*inv);
    const sheen=Math.pow(Math.max(0,(-.26*nx-.35*ny+.9)*inv),24)*(colour===gold?172:48);
    const intensity=.57+.51*light-.19*(1-inv)**4;
    const rgb=colour.map((ch,t)=>Math.min(255,Math.round(ch*intensity+sheen*(1-t*.18))));
    const right=Math.min(w-1,Math.max(a[0],b[0],d[0])), bottom=Math.min(h-1,Math.max(a[1],b[1],d[1]));
    for(let y=Math.max(0,Math.ceil(Math.min(a[1],b[1],d[1])));y<=bottom;y++) {
      for(let x=Math.max(0,Math.ceil(Math.min(a[0],b[0],d[0])));x<=right;x++) {
        const f=((x-a[0])*j-(y-a[1])*i)/area, g=((y-a[1])*u-(x-a[0])*v)/area;
        if (f<0 || g<0 || f+g>1.00001) continue;
        const z=a[2]+q*f+k*g, p=y*w+x;
        if (z<=depth[p]) continue;
        depth[p]=z;
        rgba[4*p]=rgb[0]; rgba[4*p+1]=rgb[1]; rgba[4*p+2]=rgb[2]; rgba[4*p+3]=255;
      }
    }
  }
  function lathe(profile, colour, detail=24, shape) {
    let last;
    for (const [x,y,z,r,rz=r] of profile) {
      const ring=[];
      for(let n=0;n<=detail;n++) {
        const a=n/detail*tau;
        const [scale,dy]=shape?shape(a,r):[1,0];
        ring.push(vertex(x+Math.sin(a)*r*scale,y+dy,z+Math.cos(a)*rz*scale));
        if(n && last) {
          triangle(last[n-1],last[n],ring[n],colour);
          triangle(last[n-1],ring[n-1],ring[n],colour);
        }
      }
      last=ring;
    }
  }
  function oval(x,y,z,rx,ry,rz,colour) {
    lathe(Array.from({length:17},(_,n)=>{
      const a=Math.PI*n/16;
      return [x,y+ry*Math.cos(a),z,rx*Math.sin(a),rz*Math.sin(a)];
    }),colour,20);
  }
  lathe([[0,-2,0,21],[0,0,0,22],[0,2,0,20],[0,3,0,0]],gold,48);
  lathe([[0,2,0,17],[0,4,0,15],[0,4,0,0]],ivory,48);
  lathe([[0,4,0,2],[0,16,0,3],[2,32,0,4.6],[2,42,0,4],[4,70,0,7]],ivory);
  lathe([[0,3,0,2.5],[0,10,0,3.6],[0,17,0,3.2]],rose);
  lathe([[-4,71,0,7],[-18,57,3,5.8],[-25,48,5,5],[-25,45,5,4.8],[-20,41,6,5],[-7,34,7,3]],ivory);
  oval(-5,32,7,5,3,3,rose);
  lathe([[0,70,0,12],[0,82,0,8],[0,93,0,13],[0,98,0,13],[0,101,0,5]],silk);
  lathe([[0,78,0,10],[0,81,0,9]],gold);
  for(const [y,col] of [[68,silk],[73,ivory]]) {
    const folds=(a,r)=>[1+.037*Math.cos(16*a),2.3*Math.sin(8*a)*r/42];
    lathe([[0,79,0,9],[0,y,0,28],[0,y-8,0,41],[0,y-10,0,42],[0,y-10,0,0]],col,96,folds);
    lathe([[0,y-8,0,41.5],[0,y-10,0,42.5]],gold,96,folds);
  }
  lathe([[0,98,0,5],[1,110,0,4.5]],skin);
  lathe([[-10,94,0,4],[-15,99,0,5],[-24,113,0,4],[-26,121,1,3.6],[-22,136,2,3],[-15,143,3,2.3],[-10,145,4,0]],skin);
  // Bend the outstretched arm along a shallow arc, with rings normal to X.
  for (let x=13; x<=60; x+=.85) {
    const t=(x-13)/47, radius=4.2-2*t;
    oval(x,97-37*t+29*t*t,4*t,radius,radius,radius,skin);
  }
  oval(61,89,4,4,2,2,skin);
  for (const x of [-12,12]) oval(x,97,0,5.5,6,6,ivory);
  oval(2,117,1,13.8,15,13,skin);
  oval(1,122,-4,15,14,14,hair);
  oval(-3,135,-9,9,9,9,hair);
  oval(-2,132,-8,10,3,10,gold);
  for(const x of [-6,0,6]) oval(x,131+Math.cos(x/5)*2,6,2.3,2.5,2.4,gold);
  for (const x of [-3,8]) oval(x,116,13,1.3,1.4,1.2,hair);
  oval(3,110,12.6,1.9,1,1,rose);
  return Buffer.from(rgba);
}

async function bake() {
  const parts=[];
  for (let i=0; i<columns*rows; i++) {
    const input=await sharp(render(i),{raw:{width:w,height:h,channels:4}}).resize(width,height).png().toBuffer();
    parts.push({input,left:i%columns*width,top:Math.floor(i/columns)*height});
  }
  await sharp({create:{width:width*columns,height:height*rows,channels:4,background:'#0000'}})
    .composite(parts).webp({quality:79,effort:5}).toFile('public/study/sound/dancer.webp');
}
bake().catch(error=>{console.error(error);process.exitCode=1;});
