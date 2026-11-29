/* Rebuild optimized room textures from the L1 masters. Run at the repository root. */
const sharp = require('sharp');
const fs = require('node:fs/promises');
const path = require('node:path');
const source = 'art/living-world/l1';
const target = 'public/living-world/l1';
const wood = 'cleared-room.png';
const width = 1670, height = 941;
const svg = content => Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1670" height="941">' + content + '</svg>');
const face = '281,753 433,727 433,784 282,813';

async function sprite(master, name, box, size, removeMatte = false) {
  let input = sharp(path.join(source, master));
  if (box) input = input.extract(box);
  const {data, info} = await input.ensureAlpha().raw().toBuffer({resolveWithObject:true});
  let left = info.width, top = info.height, right = -1, bottom = -1;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    const i = (y * info.width + x) * 4;
    if (removeMatte) {
      // Recover edge coverage from the blue-screen master, then remove blue spill
      // before downsampling. Pink petals and purple lavender retain their red channel.
      const spill = data[i+2] - Math.max(data[i], data[i+1]);
      const coverage = 1 - Math.max(0, Math.min(1, (spill-24)/195));
      if (coverage > 0 && coverage < 1) {
        data[i] = Math.min(255, data[i]/coverage);
        data[i+1] = Math.min(255, data[i+1]/coverage);
        data[i+2] = Math.max(0, Math.min(255, (data[i+2]-255*(1-coverage))/coverage));
      }
      data[i+3] = Math.round(255 * coverage);
    }
    if (data[i+3] < 8) { data[i+3] = 0; continue; }
    left = Math.min(left,x); right = Math.max(right,x); top = Math.min(top,y); bottom = Math.max(bottom,y);
  }
  if (right < left) throw Error('Empty artwork: ' + name);
  await sharp(data,{raw:info}).extract({left,top,width:right-left+1,height:bottom-top+1})
    .resize({width:size,withoutEnlargement:true}).webp({quality:91,alphaQuality:100})
    .toFile(path.join(target,name + '.webp'));
}
async function main() {
  await fs.mkdir(target,{recursive:true});
  const plate = await sharp(path.join(source,wood)).resize(width,height,{fit:'fill'}).png().toBuffer();
  const cavity = svg('<defs><linearGradient id="s" x2=".12" y2="1"><stop stop-color="#29160e"/><stop offset="1" stop-color="#51290e"/></linearGradient></defs><polygon points="'+face+'" fill="url(#s)" stroke="#512910" stroke-width="1"/>');
  await sharp(plate).composite([{input:cavity}]).webp({quality:93}).toFile(path.join(target,'room.webp'));
  const masked = await sharp(plate).ensureAlpha().composite([{input:svg('<polygon points="'+face+'" fill="white" stroke="white" stroke-width="1.5"/>'),blend:'dest-in'}]).png().toBuffer();
  await sharp(masked).extract({left:280,top:725,width:155,height:90}).webp({lossless:true}).toFile(path.join(target,'drawer-front.webp'));
  await sharp(plate).extract({left:858,top:680,width:53,height:48}).webp({quality:94}).toFile(path.join(target,'wood-grain.webp'));
  await sharp(plate).extract({left:879,top:523,width:34,height:36}).webp({quality:94}).toFile(path.join(target,'drawer-linen.webp'));
  await sprite('chair.png','chair',null,760);
  for (const [i,name] of ['tabby','ginger'].entries())
    await sprite('cats.png',name,{left:i*1086,top:0,width:1086,height:724},530);
  for (const [i,name] of ['cosmos','lavender','porcelain','celadon'].entries())
    await sprite('botanical-matte.png',name,{left:(i%2)*768,top:Math.floor(i/2)*512,width:768,height:512},420,true);
}
main().catch(error => {console.error(error);process.exitCode=1});
