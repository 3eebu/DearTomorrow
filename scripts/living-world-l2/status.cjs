// Append L2 evidence to the existing manifest while preserving its six L1 fields.
const fs=require('node:fs');
const path=require('node:path');
const load=require('./read-model.cjs');
const {collect,initial,rows,belongs,textureUrl}=load('./model');
const art=require('../../src/components/living-world/l2/textures.json').sizes;
const scene=collect(initial),lookup=new Map(scene.map(n=>[n.id,n]));
const tested=JSON.parse(fs.readFileSync('docs/living-world/l2/evidence/desktop.json')).remove;
if(tested.registered!==scene.length)throw Error('Capture a matching removal run first.');
const aliases={
  'room':[], 'desk-center-drawer':['drawer-center'],
  'desk-pulls':scene.filter(n=>n.id.startsWith('drawer-')&&n.id.endsWith('-pull')).map(n=>n.id),
  'shelf-rails':rows.flatMap(r=>['surface-'+r,'edge-'+r]),
  'cabinet-pulls':scene.filter(n=>n.id.endsWith('-knob')).map(n=>n.id)
};
const manifest='docs/living-world/asset-manifest.tsv';
const lines=fs.readFileSync(manifest,'utf8').trimEnd().split(/\r?\n/).map(l=>l.split('\t').slice(0,6));
const headings=['L2 scene IDs','artwork','alpha','registration','isolated removal','visual evidence','interaction','motion'];
const sizes = Object.fromEntries(Object.entries(art).map(([id,[w,h,b]])=>[id,{w,h,b}]));
const rendered = scene.filter(n=>n.art);
const out=lines.map(([id,...old],i)=>{
  if(!i)return [id,...old,...headings].join('\t');
  if(id==='room')return [id,...old,'world','compiled from catalog','n/a','1670 x 941 world','container','02-assembled.jpg','studio; full room','camera'].join('\t');
  const ids=aliases[id]??scene.filter(n=>n.id===id||n.manifest===id).map(n=>n.id);
  if(!ids.length)throw Error('Unmapped original entry '+id);
  const nodes=ids.map(k=>lookup.get(k));
  const subjects=scene.filter(n=>nodes.some(p=>n===p||p.group&&belongs(n,p.id,lookup))&&!n.group);
  const textures=subjects.filter(n=>n.art);
  const optics=subjects.every(n=>n.effect);
  const material=optics?'optical / geometric pass':textures.every(n=>n.art.startsWith('l1:'))?'L1 painted master':'L2 painted master';
  const alpha=optics?'geometry':id==='sky'?'opaque sky':'matted or registered cutout';
  const detached=nodes.every(n=>tested.results[n.name]?.length);
  if(!detached)throw Error('Missing removal evidence '+id);
  const pose=/^(drawer-|desk-center-drawer|cabinet-|gift-|chair|curtain|bench-|shelf-books|tabby$|ginger$)/.test(id);
  const active=/^(drawer-|desk-center-drawer|cabinet-|gift-box|shelf-books)/.test(id);
  const interaction=active?'inspect; fixture placement or storage pose':(id==='desk-vase'||id==='desk-bouquet'?'inspect; swap variant':'inspect; hide');
  const motion=id.startsWith('shelf-books')?'pull transform':id.startsWith('drawer-')||id==='desk-center-drawer'?'open / closed endpoints':id.startsWith('cabinet-')||id==='gift-box'?'painted pose pair':pose?'separate transform; no rig':'separate pass; motion untested';
  const evidence=id==='moon-stars'?'moon-detail.jpg':id.includes('drawer')||id==='desk-pulls'?'14a-open-drawer.jpg':id.startsWith('cabinet')?'14b-open-cabinet.jpg':id==='shelf'||id.startsWith('shelf-rail')||id==='shelf-case'?'06-empty-shelf.jpg':id==='study-note'?'14a-open-drawer.jpg':subjects.some(n=>n.category==='Landscape')?'10-outdoors.jpg':subjects.every(n=>n.category==='Architecture')?'03-empty-architecture.jpg':'02-assembled.jpg';
  return [id,...old,ids.join(', '),material,alpha,'registered','tested in desktop Studio',evidence,interaction,motion].join('\t');
});
fs.writeFileSync(manifest,out.join('\n')+'\n');
const base=1440/1670;
const zoomExamples=['shelf-backing','desk-top','drawer-top-front','volume-1','chest-lid','chair-shawl','botanical-print'].map(id=>{
  const n=lookup.get(id),t=sizes[n.art];
  return {id,source:[t.w,t.h],box:n.box.slice(2),nativeScaleRelativeToDesktop:+(Math.min(t.w/n.box[2],t.h/n.box[3])/base).toFixed(2)};
});
const stats={originalManifest:lines.length-1,registered:scene.length,paintedInstances:rendered.length,
  logicalGroups:scene.filter(n=>n.group).length,opticalAndGuidePasses:scene.filter(n=>n.effect).length,
  nonpaintingStorageSockets:scene.filter(n=>n.effect==='socket').length,
  locallyPaintedMasters:fs.readdirSync('art/living-world/l2').filter(f=>f.endsWith('.png')).length,
  catalogTextures:Object.keys(art).length,catalogBytes:Object.values(art).reduce((a,v)=>a+v[2],0),
  defaultDistinctPaintedSources:new Set(rendered.map(n=>textureUrl(n.art))).size,
  zoomExamples, evidence:'Browser object removal and restoration sampled in desktop.json; registration includes logical groups and storage guides.'};
fs.writeFileSync(path.join('docs/living-world/l2/evidence','catalog.json'),JSON.stringify(stats,null,2)+'\n');
