const fs=require('node:fs/promises');
const path=require('node:path');
const sharp=require('sharp');
const root='public/living-world/l2', out='docs/living-world/l2/evidence';
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;');
async function plate(name,keys,cols=4,cellW=250,cellH=186){
  const rows=Math.ceil(keys.length/cols),width=cols*cellW,height=rows*cellH;
  const tiles=[];
  for(const [i,k] of keys.entries()){
    const x=(i%cols)*cellW,y=Math.floor(i/cols)*cellH;
    const src=k.startsWith('l1:')?'public/living-world/l1/'+k.slice(3)+'.webp':path.join(root,k+'.webp');
    const art=await sharp(src).resize(cellW-22,cellH-45,{fit:'inside'}).png().toBuffer({resolveWithObject:true});
    tiles.push({input:art.data,left:x+Math.floor((cellW-art.info.width)/2),top:y+8+Math.floor((cellH-40-art.info.height)/2)});
    const label=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+cellW+'" height="27"><text x="10" y="18" font-family="Arial" font-size="15" fill="#392c26">'+esc(k)+'</text></svg>');
    tiles.push({input:label,left:x,top:y+cellH-28});
  }
  await sharp({create:{width,height,channels:3,background:'#eee2d1'}}).composite(tiles).jpeg({quality:91}).toFile(out+'/'+name+'.jpg');
}
(async()=>{
  await fs.mkdir(out,{recursive:true});
  const files=(await fs.readdir(root)).filter(f=>f.endsWith('.webp')).map(f=>f.slice(0,-5)).sort();
  for(let i=0;i<files.length;i+=32)await plate('textures-'+(i/32+1),files.slice(i,i+32),4,188,122);
  await plate('10a-landscape-layers',['sky','cloud-far','cloud-near','ridge-far','snow-peaks','ridge-mid','valley','forest','lake','glints','cherries','near-trees']);
  await plate('13a-vessels-and-stems',['l1:porcelain','l1:celadon','l1:cosmos','l1:lavender','pot','yellow-flowers','jug','white-flowers']);
  await plate('14c-joinery',['chest-rear','chest-front','velvet','chest-lid-open','chest-lid','hinge','lock','drawer-box','drawer-paper','drawer-near-face','cabinet','door-open','cabinet-hinge','gift-body','gift-lining','gift-open-lid']);
})().catch(e=>{console.error(e);process.exitCode=1});
