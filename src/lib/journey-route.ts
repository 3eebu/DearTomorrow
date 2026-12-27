import type { JourneyPoint } from './journey-letters';

type XY = { x: number; y: number };
const width = 720;
const height = 332;

export function journeyRoute(from: JourneyPoint | null, to: JourneyPoint | null) {
  const lonDelta = from && to ? ((to.lon - from.lon + 540) % 360) - 180 : 0;
  const latDelta = from && to ? to.lat - from.lat : 0;
  const geographic = !!(from && to && Math.abs(lonDelta) + Math.abs(latDelta) > .02);
  const zoom = geographic ? Math.min(480 / Math.max(7,Math.abs(lonDelta)), 126 / Math.max(2,Math.abs(latDelta))) : 2.72;
  const midLon = geographic && from ? from.lon + lonDelta/2 : 20;
  const midLat = geographic && from ? from.lat + latDelta/2 : 19;
  const mapX = width/2 - (midLon+180)*zoom;
  const mapY = 188 - (90-midLat)*zoom;
  const a = geographic ? { x: 360-lonDelta*zoom/2, y: 188+latDelta*zoom/2 } : { x: 104,y: 216 };
  const b = geographic ? { x: 360+lonDelta*zoom/2, y: 188-latDelta*zoom/2 } : { x: 616,y: 175 };
  const vertical = Math.abs(a.x-b.x) < 90;
  const c = vertical
    ? {x: (a.x+b.x)/2+170, y: (a.y+b.y)/2-64}
    : {x: (a.x+b.x)/2, y: Math.min(a.y,b.y)-Math.min(145,90+Math.abs(a.x-b.x)*.105)};
  const path = `M ${a.x} ${a.y} Q ${c.x} ${c.y} ${b.x} ${b.y}`;
  function point(t: number): XY {
    const remaining = 1-t;
    return {x:remaining**2*a.x+2*remaining*t*c.x+t**2*b.x, y:remaining**2*a.y+2*remaining*t*c.y+t**2*b.y};
  }
  const segments = 80;
  const distances = [0];
  for (let n=1;n<=segments;n++) {
    const last=point((n-1)/segments), next=point(n/segments);
    distances.push(distances[n-1]+Math.hypot(next.x-last.x,next.y-last.y));
  }
  function at(progress: number) {
    const goal = Math.max(0,Math.min(1,progress))*distances[segments];
    const right = distances.findIndex(length => length >= goal);
    const t = right <= 0 ? 0 : (right-1+(goal-distances[right-1])/(distances[right]-distances[right-1]))/segments;
    const {x,y} = point(t);
    const heading = Math.atan2((1-t)*(c.y-a.y)+t*(b.y-c.y), (1-t)*(c.x-a.x)+t*(b.x-c.x)) * 180 / Math.PI;
    return {x,y,heading};
  }
  const steep=Math.abs(a.x-b.x)<225;
  return { width,height, path, at, a,b, steep, geographic, mapX,mapY,scale:zoom/2, span:distances[segments] };
}

// Work in CSS pixels so even six openings at the same location have distinct
// touch targets. Keep each real position for its leader line on the map.
export function placeRoutePins(route:ReturnType<typeof journeyRoute>, fractions:number[], width:number) {
  const scale=width/route.width;
  const height=Math.max(216,route.height*scale);
  const inset=(height-route.height*scale)/2;
  const pins: (XY & {anchor:XY;index:number})[]=[];
  const direction=route.b.x>=route.a.x?1:-1;
  const step=46;
  // Reserve space for the painted plane beside compact north/south routes.
  const right=width-(route.steep?Math.min(108,width*.35):23);
  // Reserve arrival before placing the penultimate letter on a short leg.
  const order=Array.from(fractions.keys());
  if(order.length>1)order.unshift(order.pop()!);
  for (const i of order) {
    const fraction=fractions[i];
    const point=route.at(fraction);
    const anchor={x:point.x*scale,y:point.y*scale+inset};
    // Keep the takeoff pin on the airport and put the preflight letter just outside it.
    const before=i===0 && fractions[1]===fraction;
    const desired=anchor.x-(before?step*direction:0);
    const candidates:XY[]=[];
    const xs=[Math.min(right,Math.max(23,desired)),23,right,...pins.flatMap(p=>[p.x-step,p.x+step])];
    const ys=[anchor.y,height-23,23,...pins.flatMap(p=>[p.y+step,p.y-step])];
    for(const y of ys) {
      for(const x of xs) {
        if(x<23||x>right||y<23||y>height-23)continue;
        if(pins.every(p=>Math.abs(p.x-x)>=45||Math.abs(p.y-y)>=45))candidates.push({x,y});
      }
    }
    const cost=({x,y}:XY)=>Math.hypot(x-desired,y-anchor.y)+(y<anchor.y?32:0);
    const best=candidates.sort((a,b)=>cost(a)-cost(b))[0]??anchor;
    pins.push({...best,anchor,index:i});
  }
  const planeLeft=route.steep?(Math.max(...pins.map(pin=>pin.x))+21)/scale:0;
  return {height,planeLeft,pins:pins.sort((a,b)=>a.index-b.index)};
}

// Shortest surface distance on a sphere, independent of the illustrated curve.
export function journeyDistance(from: JourneyPoint | null, to: JourneyPoint | null) {
  if (!from || !to) return null;
  const rad = Math.PI / 180;
  const a = Math.sin((to.lat - from.lat) * rad / 2) ** 2 +
    Math.cos(from.lat * rad) * Math.cos(to.lat * rad) * Math.sin((to.lon - from.lon) * rad / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(Math.min(1, a))));
}
