import {textureUrl,type Node} from './model';

// SVG image hit regions include their transparent padding. Sample a small
// silhouette on demand so a click through a chair opening can reach the desk.
const silhouettes = new Map<string,Promise<ImageData | undefined>>();
function silhouette(art:string){
  let pending=silhouettes.get(art);
  if(pending)return pending;
  pending=(async()=>{
    const img=new Image();img.src=textureUrl(art);await img.decode();
    const scale=Math.min(1,160/Math.max(img.naturalWidth,img.naturalHeight));
    const surface=document.createElement('canvas');
    surface.width=Math.max(1,Math.round(img.naturalWidth*scale));
    surface.height=Math.max(1,Math.round(img.naturalHeight*scale));
    const ctx=surface.getContext('2d',{willReadFrequently:true});if(!ctx)return;
    ctx.drawImage(img,0,0,surface.width,surface.height);
    return ctx.getImageData(0,0,surface.width,surface.height);
  })().catch(()=>undefined);
  silhouettes.set(art,pending);return pending;
}
export async function pick(nodes:Node[],x:number,y:number){
  for(let i=nodes.length-1;i>=0;i--){
    const n=nodes[i], [left,top,w,h]=n.box;
    if(!n.art||n.opacity===0||['Architecture','Landscape'].includes(n.category))continue;
    const u=(x-left)/w,v=(y-top)/h;
    if(u<0||v<0||u>=1||v>=1)continue;
    const mask=await silhouette(n.art);
    if(!mask||mask.data[4*(Math.floor(v*mask.height)*mask.width+Math.floor(u*mask.width))+3]>48)return n;
  }
}
