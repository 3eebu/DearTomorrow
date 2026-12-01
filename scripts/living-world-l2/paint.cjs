// Convert lossless art masters into registered, matted runtime textures.
const sharp = require('sharp');
const fs = require('node:fs/promises');
const path = require('node:path');
const src = 'art/living-world/l2';
const out = 'public/living-world/l2';
const sizes = {};
const bitmap = file => sharp(path.join(src,file+'.png'));
const clamp = (x,a,b) => Math.max(a,Math.min(b,x));

async function save(name,input) {
  const b = await input.webp({quality:92,alphaQuality:100,effort:5}).toBuffer({resolveWithObject:true});
  await fs.writeFile(path.join(out,name+'.webp'),b.data);
  sizes[name] = [b.info.width,b.info.height,b.data.length];
}
async function key(input,channel,despill=false) {
  const {data,info}=await input.ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const a=(channel+1)%3,b=(channel+2)%3;
  for(let i=0;i<data.length;i+=4){
    const difference=data[i+channel]-Math.max(data[i+a],data[i+b]);
    const coverage=1-clamp((difference-20)/187,0,1);
    if(coverage>0 && coverage<1){
      data[i+channel]=clamp((data[i+channel]-255*(1-coverage))/coverage,0,255);
      data[i+a]=clamp(data[i+a]/coverage,0,255);
      data[i+b]=clamp(data[i+b]/coverage,0,255);
    }
    if(despill&&coverage>0) {
      // These warm painted subjects cannot contain the saturated screen hue.
      // Neutralize screen reflections on opaque edges as well as partial pixels.
      const limit=channel===1?(data[i+a]+data[i+b])*.5:Math.min(data[i+a],data[i+b])+12;
      data[i+channel]=Math.min(data[i+channel],limit);
    }
    data[i+3]=coverage<.035?0:Math.round(255*coverage);
  }
  return sharp(data,{raw:info}).png().toBuffer();
}
function matteSvg(w,h,d) {
  return Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><path d="'+d+'" fill="white"/></svg>');
}
async function piece(buf,name,mask,operation='dest-in'){
  const {width,height}=await sharp(buf).metadata();
  const applied=await sharp(buf).ensureAlpha().composite([{input:matteSvg(width,height,mask),blend:operation}]).png().toBuffer();
  await save(name,sharp(applied));
}
async function cut(master,names,cols,rows,{cutsX,cutsY,overrides={},green=false}={}) {
  const {width,height}=await bitmap(master).metadata();
  const xs=cutsX??Array.from({length:cols+1},(_,i)=>i/cols);
  const ys=cutsY??Array.from({length:rows+1},(_,i)=>i/rows);
  for(let i=0;i<names.length;i++){
    const name=names[i]; if(!name)continue;
    const row=Math.floor(i/cols),col=i%cols;
    const [x,y,r,b]=overrides[name]??[xs[col],ys[row],xs[col+1],ys[row+1]];
    const left=Math.round(x*width)+2,top=Math.round(y*height)+2;
    const crop={left,top,width:Math.round(r*width)-left-2,height:Math.round(b*height)-top-2};
    const keyed=await key(bitmap(master).extract(crop),green?1:2,['cloud-far','cloud-near','foreground'].includes(name));
    const trimmed=await sharp(keyed).trim({background:'#00000000',threshold:12}).png().toBuffer();
    await save(name,sharp(trimmed));
  }
}

async function architecturalLayers(){
  const plate=await key(bitmap('shell'),2);
  const keyed=await sharp(plate).raw().toBuffer({resolveWithObject:true});
  const upper=[],lower=[];
  for(let x=0;x<keyed.info.width;x+=3){
    let top=-1,bottom=-1;
    for(let y=0;y<610;y++){
      if(keyed.data[4*(y*keyed.info.width+x)+3]<128){if(top<0)top=y;bottom=y;}
    }
    if(top>=0){upper.push([x,top]);lower.push([x,bottom]);}
  }
  aperture='M'+[...upper,...lower.reverse()].map(p=>p.join(' ')).join('L')+'Z';
  // Partition the actual pixels of the clean shell, back to front. Render each
  // region once. Extend the hidden plaster behind the timbers from its own wall.
  const regions=[
    ['sill','M26 213 L331 204 L338 216 L329 223 L26 236Z'],
    ['post-left','M0 0 L22 0 28 62 20 86 38 85 41 100 30 110 30 290 36 292 35 311 7 320 0 316Z'],
    ['post-window','M316 102L345 94 348 266 351 268 349 280 327 284 323 279 324 229 325 120Z'],
    ['arch-frame','M15 95 Q32 18 104 0 L246 0 Q307 24 337 96 L346 114 318 129 Q307 43 228 22 Q100 -16 46 91 L37 123 28 117Z'],
    ['beam-arch','M341 0L375 0 Q400 25 414 66 Q417 32 451 0 L485 0 Q441 38 429 85 L420 95 405 92Q390 42 341 0Z'],
    ['beam-right','M611 0H639V69Q630 39 611 16Z'],
    ['ceiling','M0 0H640V21L438 50 420 87 396 54 340 70 329 108 226 0 112 0 23 87 0 85Z'],
    ['baseboard','M0 292L329 267 344 267 640 291V308L342 279 0 319Z'],
    ['floor','M0 312L337 276 640 301V361H0Z']
  ];
  let residual=plate;
  for(const [name,d] of regions){
    const mask=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1670" height="941" viewBox="0 0 640 361" preserveAspectRatio="none"><path d="'+d+'" fill="white"/></svg>');
    const layer=await sharp(residual).composite([{input:mask,blend:'dest-in'}]).png().toBuffer();
    const {data,info}=await sharp(layer).trim({background:'#00000000',threshold:1}).png().toBuffer({resolveWithObject:true});
    await save('shell-'+name,sharp(data));
    registration[name]=[-info.trimOffsetLeft,-info.trimOffsetTop,info.width,info.height];
    residual=await sharp(residual).composite([{input:mask,blend:'dest-out'}]).png().toBuffer();
  }
  await save('shell-walls',sharp(residual));
  await save('plaster',bitmap('shell').extract({left:1010,top:260,width:560,height:410}).resize(550,400));
  await save('window-wood',bitmap('shell').extract({left:16,top:328,width:35,height:230}));
}
const registration={};
let aperture='';
async function build(){
  await fs.mkdir(out,{recursive:true});
  await architecturalLayers();
  await save('sky',bitmap('sky').resize(1280));
  await cut('outside',['ridge-far','snow-peaks','ridge-mid',null],1,4,{green:true});
  await cut('valley',['valley','forest'],1,2,{cutsY:[0,.56,1],green:true});
  await cut('weather',['cloud-far','cloud-near','lake','glints','cherries','near-trees'],2,3,{green:true,cutsY:[0,.30,.628,1]});
  await cut('furniture',[null,'bench','bare-chair','drawer-box'],2,2);
  await cut('casework',[null,'lower-case','shelf-slab','door'],2,2,{cutsY:[0,.616,1]});
  await cut('deskHero',['desk'],1,1);
  await cut('shelfHero',['case'],1,1);
  await cut('textiles',['curtain','tie','throw','pillow-floral','pillow-blue','pillow-gold','bench-cushion','chair-cushion','shawl'],3,3,{cutsY:[0,.334,.634,1]});
  await cut('rugs',['persian-rug','fluffy-rug'],1,2,{cutsY:[0,.548,1]});
  await cut('joinery',['door-open','door-reverse','cabinet-hinge','gift-lining','gift-open-lid','drawer-inside','marbled-paper','cover-claret','cover-indigo'],3,3,{cutsY:[0,.333,.641,1]});
  await cut('storage',['chest-body','chest-lid','chest-lid-open','hinge','lock','velvet','gift-body','gift-lid','gift-ribbon'],3,3,{cutsY:[0,.348,.655,1]});
  await cut('finishing',['flat-navy','flat-red','flat-ochre','flat-green','small-blossoms','slender-vine','tassels',null],2,4,{cutsY:[0,.259,.489,.702,1]});
  await cut('books',['celestial','claret','linen','olive','plum','calf','alpine','ochre','teal'].map(n=>'binding-'+n),3,3);
  for(const binding of ['linen','plum','calf','alpine','teal']){
    await save('horizontal-'+binding,sharp(path.join(out,'binding-'+binding+'.webp')).rotate(90));
  }
  await cut('dressings',['lamp','desk-frame','sepia','teacup','saucer','tea','bell','inkwell','quill'],3,3,{cutsY:[0,.342,.647,1]});
  await cut('decor',['field-guide','journal','envelope','votive','candle','flame','lantern','dome','lit-sprig'],3,3,{cutsY:[0,.332,.628,1],overrides:{'field-guide':[0,0,.347,.332],'journal':[.375,0,.636,.331]}});
  await cut('botanics',['garland','climber','wisteria','pink-garland','shelf-ivy','right-ivy','yellow-flowers','white-flowers','foreground'],3,3);
  await cut('small',['wall-frame','print','wide-frame','landscape-print','photo-a','photo-b','pot','jug','ribbon'],3,3,{cutsY:[0,.351,.642,1],overrides:{'landscape-print':[0,.351,.404,.642],'photo-a':[.418,.351,.671,.642]}});
  await cut('hardware',['drawer-face','cup-pull','knob','bail','cabinet','latch','cornice','lined-tray','finial'],3,3,{cutsY:[0,.31,.669,1],overrides:{'drawer-face':[0,0,.345,.31],'cornice':[0,.669,.345,1],'cup-pull':[.42,0,.65,.31],'lined-tray':[.365,.669,.662,1]}});
  // Keep separate high-resolution textures and identical local registration for
  // parts whose boundaries touch. Empty gaps in these textures are transparent.
  async function split(name,inside,outside,shape){
    const buf=await sharp(path.join(out,name+'.webp')).png().toBuffer();
    const {width:w,height:h}=await sharp(buf).metadata();
    const d='M'+shape.map(([x,y])=>[Math.round(x*w),Math.round(y*h)].join(' ')).join(' L')+'Z';
    await piece(buf,inside,d);await piece(buf,outside,d,'dest-out');
  }
  await split('case','case-backing','case-frame',[[.056,.065],[.946,.065],[.946,.878],[.056,.878]]);
  await split('desk','desk-top','desk-body',[[0,0],[1,0],[1,.15],[.20,.334],[0,.207]]);
  await split('shelf-slab','shelf-surface','shelf-edge',[[0,0],[1,0],[1,.69],[0,.74]]);
  // These masters have native alpha. Keep the actual authored detail at close-up scale.
  for(const [name,width] of [['shawl-cinematic',820],['alpine-cinematic',1640],['foreground-cinematic',680],['curtain-cinematic',740]]){
    const trimmed=await bitmap(name).trim({background:'#00000000',threshold:16}).png().toBuffer();
    await save(name,sharp(trimmed).resize({width,withoutEnlargement:true}));
  }
  await split('shawl-cinematic','shawl-hd-fringe','shawl-hd-fabric',
    [[0,.616],[.455,.836],[.806,.598],[.806,.433],[.97,.383],[1,.375],[1,1],[0,1]]);
  await split('tie','tie-tassel','tie-cord',[[.74,.38],[1,.38],[1,1],[.74,1]]);
  await split('throw','throw-fringe','throw-fabric',[[.37,.59],[.685,.86],[1,.53],[1,1],[.37,1]]);
  await split('shawl','shawl-fringe','shawl-fabric',[[0,.61],[.43,.875],[.795,.662],[.795,.4],[1,.4],[1,1],[0,1]]);
  await split('drawer-box','drawer-near-face','drawer-rear',[[.203,.568],[.986,.227],[1,.256],[1,1],[.203,1]]);
  // Project the lining onto the same four floor corners as the empty joinery.
  const drawer=sizes['drawer-box'],w=drawer[0],h=drawer[1];
  const paper=await sharp(path.join(out,'marbled-paper.webp')).resize(420,180,{fit:'fill'}).png().toBuffer();
  const projected=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><image href="data:image/png;base64,'+paper.toString('base64')+'" width="1" height="1" preserveAspectRatio="none" transform="matrix('+[w*.62,-h*.216,w*.095,h*.096,w*.109,h*.449].join(' ')+')"/></svg>');
  await save('drawer-paper',sharp(projected));
  // Match the projection of the front wall to its original body. Contents go
  // between the rear and front passes without leaking through the near wall.
  await split('chest-body','chest-front','chest-rear',[[0,.45],[.77,.52],[1,.12],[1,1],[0,1]]);
  await split('gift-body','gift-front','gift-rear',[[0,.44],[.78,.55],[1,.15],[1,1],[0,1]]);
  // Stencil a response map from local value, bounded by painted coverage.
  for(const name of ['desk-top','case-backing','door','chest-body','gift-body']){
    const {data,info}=await sharp(path.join(out,name+'.webp')).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    for(let i=0;i<data.length;i+=4){const l=(data[i]*.3+data[i+1]*.59+data[i+2]*.11)/255;data[i+3]=Math.round(data[i+3]*l*l*.55);data[i]=255;data[i+1]=211;data[i+2]=141;}
    await save(name+'-response',sharp(data,{raw:info}));
  }
  const dataFolder='src/components/living-world/l2';
  await fs.mkdir(dataFolder,{recursive:true});
  await fs.writeFile(path.join(dataFolder,'textures.json'),JSON.stringify({aperture,registration,sizes},null,2)+'\n');
}
build().catch(error=>{console.error(error);process.exitCode=1});
