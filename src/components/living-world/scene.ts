export const world = {width:1670, height:941};
export type ObjectId = 'chair' | 'vase' | 'flowers' | 'drawer' | 'tabby' | 'ginger';
type Anchor = readonly [number, number];
type Node = {
  parent?: string;
  origin: Anchor;
  label?: string;
  focus?: Anchor;
  zoom?: number;
};

// Child origins, focus points and drawn geometry use reference pixels in local space.
const nodes: Record<string,Node> = {
  desk: {origin:[45,548]},
  vase: {parent:'desk', origin:[84,130], label:'Desk vase', focus:[0,-53], zoom:2.05},
  flowers: {parent:'vase', origin:[0,-81], label:'Flowers', focus:[0,-51], zoom:2.15},
  drawer: {parent:'desk', origin:[235,177], label:'Keepsake drawer', focus:[105,73], zoom:2.45},
  chair: {origin:[486,595], label:'Writing chair', focus:[175,153], zoom:1.65},
  bench: {origin:[751,547]},
  tabby: {parent:'bench', origin:[206,64], label:'Window cat', focus:[0,-22], zoom:2.45},
  rug: {origin:[1173,751]},
  ginger: {parent:'rug', origin:[178,46], label:'Hearth cat', focus:[0,-33], zoom:2.45},
};

export const objects: ObjectId[] = ['chair','vase','flowers','drawer','tabby','ginger'];
export function label(id: ObjectId) { return nodes[id].label!; }
export function local(id: string) {
  const [x,y] = nodes[id].origin;
  return 'translate('+x+' '+y+')';
}
function position(id: string): Anchor {
  const node = nodes[id];
  const [px,py] = node.parent ? position(node.parent) : [0,0];
  return [px+node.origin[0],py+node.origin[1]];
}
export function camera(id: ObjectId | null, narrow: boolean) {
  if (!id) return 'translate(0px, 0px) scale(1)';
  const node=nodes[id], z=node.zoom! * (narrow ? 1.26 : 1);
  const [x,y]=position(id), [fx,fy]=node.focus!;
  const axis = (pos:number,size:number) => Math.min(0,Math.max(size*(1-z),size/2-pos*z));
  return 'translate('+axis(x+fx,world.width)+'px, '+axis(y+fy,world.height)+'px) scale('+z+')';
}
export const variants = {vase:['porcelain','celadon'], flowers:['cosmos','lavender']} as const;
export type Vase = typeof variants.vase[number];
export type Flowers = typeof variants.flowers[number];
export const textures = '/living-world/l1/';
