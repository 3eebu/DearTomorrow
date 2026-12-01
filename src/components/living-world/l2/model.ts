import textures from './textures.json';

export type Rect = [number,number,number,number];
export type Category = 'Architecture'|'Landscape'|'Furniture'|'Storage'|'Textiles'|'Plants'|'Decorations'|'Study books'|'Pets'|'Lighting';
export type Node = {
  id:string; name:string; category:Category; box:Rect; art?:string; parent?:string; surface?:string; cast?:boolean;
  effect?:string; shade?:number; clip?:'aperture'|'floor'; group?:boolean; tag?:string;
  opacity?:number; title?:string; manifest?:string;
  joint?:{kind:'hinge'|'slide'|'lift';from:[number,number];to:[number,number]};
};
export type Row = 'upper'|'middle'|'lower';
type Stack = 'lower stack'|'cornice';
export type Place = Row|Stack;
export type Volume = {id:string;title:string;binding:string;pages:number;height:number;row:Place;order:number};
const names=['Summer Light','The Alpine Path','First Bloom','Wild Thyme','Moon Garden','Homeward','Snow Line','Marigolds','Blue Hour','Linden','The Little Lake','Daybreak','Pressed Roses','September','Paper Birds','Our Orchard','Midsummer','Golden Hour','After Rain','The Blue Gate','Meadow Song','Dusk','Olive Branch','Star Atlas'];
const bindings=['celestial','claret','linen','olive','plum','calf','alpine','ochre','teal'];
const upright:Volume[]=names.map((title,i)=>({id:'volume-'+(i+1),title,binding:bindings[i%9],
  pages:48+(i*29)%150,height:92+(i*17)%32,row:i<12?'upper':i<21?'middle':'lower',order:i}));
export const rows:Row[]=['upper','middle','lower'];
export const places:Place[]=[...rows,'lower stack','cornice'];
const flatBindings:Record<string,string>={claret:'red',olive:'green',ochre:'ochre',celestial:'navy'};
const stacks:Volume[]=['Rose Almanac','A Walk in Thyme','The Honey House','After Midnight','Small Constellations','Sunwoven','Red Clover'].map((title,i)=>({
  id:i<4?'shelf-journal-'+i:'crown-book-'+(i-4),title,
  binding:['claret','olive','ochre','celestial','celestial','ochre','claret'][i],
  pages:48+(i*17)%95,height:i<4?105-i*4:148-(i-4)*7,row:i<4?'lower stack':'cornice',order:i,
}));
export const volumes:Volume[]=[...upright,...stacks];
export type Options={vase:'porcelain'|'celadon';flowers:'cosmos'|'lavender';openFurniture:string[];chest:boolean;gift:boolean;
  books:Volume[];pulled:string|null};
export const initial:Options={vase:'porcelain',flowers:'cosmos',openFurniture:[],chest:false,gift:false,books:volumes,pulled:null};
export const categories:Category[]=['Architecture','Landscape','Furniture','Storage','Textiles','Plants','Decorations','Study books','Pets','Lighting'];
export const world:Rect=[0,0,1670,941];
export const shelfBaseline:Record<Row,number>={upper:373,middle:511,lower:638};
export const bookWidth=(book:Volume)=>(book.row==='middle'?26:21)+book.pages*.092;
export function bookPositions(books:Volume[],row:Row) {
  let x=1183;
  return books.filter(b=>b.row===row).sort((a,b)=>a.order-b.order).map(book=>{
    const position=x;x+=bookWidth(book)+2;return {book,x:position};
  });
}
const stackDepth=(b:Volume)=>9+b.pages*.06;
export function moveVolume(books:Volume[],id:string,row:Place):Volume[] {
  const book=books.find(b=>b.id===id);
  if(!book||book.row===row)return books;
  const target=books.filter(b=>b.row===row);
  if(row==='lower stack'||row==='cornice'){
    if(target.reduce((h,b)=>h+stackDepth(b),stackDepth(book))>(row==='cornice'?60:83))return books;
  }else{
    const width=target.reduce((sum,b)=>sum+bookWidth(b)+2,bookWidth({...book,row}));
    if(width>(row==='lower'?125:450))return books;
  }
  return books.map(b=>b.id===id?{...b,row,order:Math.max(0,...target.map(b=>b.order))+1}:b);
}
export function collect(options:Options):Node[]{
  const scene:Node[]=[];
  function node(id:string,name:string,category:Category,box:Rect,extra:Partial<Node>={}) {
    scene.push({id,name,category,box,...extra});
  }
  function paint(id:string,name:string,category:Category,box:Rect,art=id,parent?:string,extra:Partial<Node>={}) {
    node(id,name,category,box,{art,parent,...extra});
  }
  function group(id:string,name:string,category:Category,box:Rect,parent?:string){
    node(id,name,category,box,{group:true,parent});
  }
  function stack(place:Stack,parent:string,x:number,baseline:number){
    let y=baseline;
    const shelf=options.books.filter(b=>b.row===place).sort((a,b)=>a.order-b.order);
    for(const [i,book] of shelf.entries()){
      const depth=stackDepth(book),pull=options.pulled===book.id?8:0;
      const art=flatBindings[book.binding]?'flat-'+flatBindings[book.binding]:'horizontal-'+book.binding;
      paint(book.id,book.title,'Study books',[x+(i%2)*5+pull,y-depth+pull*.45,book.height,depth],art,parent,{
        tag:'volume',title:book.title,shade:.2,surface:place==='cornice'?parent:'surface-lower',
        manifest:place==='cornice'?'crown-book-stack':'shelf-journal-stack'});
      y-=depth-1;
    }
  }
  function landscape(id:string,name:string,box:Rect,art=id,extra:Partial<Node>={}){
    paint(id,name,'Landscape',box,art,'outside',{clip:'aperture',...extra});
  }
  group('outside','Beyond the window','Landscape',[80,22,790,555]);
  landscape('sky','Evening sky',[55,-8,835,460]);
  node('moon-stars','Moon and stars study','Landscape',[260,80,326,108],{parent:'outside',clip:'aperture',effect:'moon'});
  node('sun','Setting sun','Lighting',[160,213,253,192],{parent:'outside',effect:'sun',clip:'aperture'});
  landscape('clouds-far','High cirrus',[80,44,736,201],'cloud-far',{opacity:.53});
  landscape('clouds-near','Sunlit cloud bank',[34,135,755,173],'cloud-near',{opacity:.88});
  landscape('mountains-far','Distant ridgeline',[70,301,800,121],'ridge-far',{opacity:.75});
  landscape('snow-peaks','Snow peaks',[73,244,796,171],'alpine-cinematic');
  landscape('mountains-mid','Middle ridges',[70,363,798,129],'ridge-mid',{opacity:.87});
  landscape('forest','Distant pines',[78,420,790,98]);
  landscape('valley','Valley floor',[71,402,803,173]);
  landscape('water','Alpine lake',[359,462,165,102],'lake');
  landscape('reflection-water','Lake reflections',[387,495,89,44],'glints',{opacity:.43});
  node('mist','Valley atmosphere','Landscape',[87,360,753,151],{parent:'outside',effect:'mist',clip:'aperture'});
  landscape('window-plants','Near woodland',[71,490,823,96],'near-trees');
  landscape('blossom-trees','Flowering trees',[571,433,285,153],'cherries');
  node('underplaster','Plaster ground','Architecture',world,{effect:'plaster',parent:'walls'});
  paint('walls','Plaster walls','Architecture',world,'shell-walls');
  const parts:Record<string,string>={'ceiling':'Timber ceiling','beam-arch':'Curved ceiling rib','beam-right':'Right structural brace','post-left':'Left column','post-window':'Window column','arch-frame':'Arched surround','sill':'Window ledge','baseboard':'Skirting','floor':'Floorboards'};
  for(const [id,name] of Object.entries(parts))paint(id,name,'Architecture',textures.registration[id as keyof typeof textures.registration] as Rect,'shell-'+id);
  paint('post-right','Right wall column','Architecture',[1639,121,62,674],'shell-post-window');
  node('window-recess','Inner jamb reveal','Architecture',[98,30,733,532],{effect:'jamb'});
  node('glass-panes','Window glass','Architecture',[98,37,731,529],{effect:'glass',clip:'aperture',opacity:.36});
  node('mullions','Window divisions','Architecture',[98,37,731,529],{effect:'mullions',clip:'aperture'});
  paint('casement-hardware','Casement latch','Architecture',[770,386,34,18],'latch');
  paint('floor-rug','Floral floor rug','Textiles',[683,792,1025,236],'persian-rug',undefined,{shade:.16});
  group('bench','Window bench','Furniture',[651,565,496,214]);
  paint('bench-base','Paneled bench base','Furniture',[651,565,496,214],'bench','bench',{shade:.42,cast:true});
  paint('bench-seat','Bench cushion','Textiles',[658,553,478,96],'bench-cushion','bench');
  paint('bench-throw','Rose bench throw','Textiles',[865,565,195,194],'throw-fabric','bench',{surface:'bench-seat'});
  paint('throw-fringe','Bench throw fringe','Textiles',[865,565,195,194],'throw-fringe','bench-throw');
  paint('pillow-blue','Midnight cushion','Textiles',[925,472,117,119],'pillow-blue','bench',{shade:.16});
  paint('pillow-floral','Embroidered cushion','Textiles',[840,493,132,100],'pillow-floral','bench',{shade:.20});
  paint('pillow-gold','Ochre cushion','Textiles',[1030,492,93,93],'pillow-gold','bench',{shade:.17});
  paint('tabby','Window cat','Pets',[887,551,143,60],'l1:tabby','bench',{surface:'bench-seat',shade:.55});
  paint('curtain','Ivory curtain','Textiles',[704,-27,249,547],'curtain-cinematic');
  paint('curtain-tie','Rope tieback','Textiles',[857,273,73,103],'tie-cord','curtain');
  paint('tie-tassel','Tieback tassel','Textiles',[857,273,73,103],'tie-tassel','curtain-tie');
  paint('botanical-print','Botanical plate','Decorations',[1014,272,56,86],'print','botanical-frame');
  paint('botanical-frame','Hanging frame','Decorations',[999,232,86,142],'wall-frame',undefined,{surface:'walls',shade:.55});
  paint('photo-left','Mountain print','Decorations',[1005,387,57,66],'photo-a',undefined,{surface:'walls',shade:.46});
  paint('photo-right','Flower print','Decorations',[1060,401,52,63],'photo-b',undefined,{surface:'walls',shade:.51});
  group('shelf','Open bookcase','Furniture',[1136,197,517,459]);
  const casing:Rect=[1148,218,505,446];
  paint('shelf-backing','Interior plank backing','Furniture',casing,'case-backing','shelf');
  paint('shelf-case','Bookcase stiles and inner sides','Furniture',casing,'case-frame','shelf');
  paint('shelf-crown','Display cornice','Furniture',[1130,193,537,43],'cornice','shelf');
  for(const row of rows){
    const y=shelfBaseline[row],bounds:Rect=[1165,y-15,469,25];
    group('board-'+row,row+' shelf','Furniture',bounds,'shelf');
    node('board-shadow-'+row,row+' shelf shadow','Lighting',[1171,y+3,456,19],{effect:'shelf-shadow',parent:'board-'+row});
    paint('surface-'+row,row+' shelf surface','Furniture',bounds,'shelf-surface','board-'+row);
    for(const {book,x} of bookPositions(options.books,row)){
      const pull=options.pulled===book.id?9:0;
      paint(book.id,book.title,'Study books',[x+pull,y-book.height+4+pull,bookWidth(book),book.height],
        'binding-'+book.binding,'board-'+row,{title:book.title,surface:'surface-'+row,shade:.37,tag:'volume',manifest:'shelf-books-'+row});
    }
    if(row==='lower'){
      group('gift-box','Floral gift box','Storage',[1314,555,111,84],'board-lower');
      paint('gift-body','Gift box base','Storage',[1313,576,115,61],'gift-rear','gift-box',{shade:.28});
      paint('gift-lining','Tissue lining','Storage',[1320,578,99,23],'gift-lining','gift-body');
      node('gift-space','Gift storage space','Storage',[1328,581,81,12],{effect:'socket',parent:'gift-body'});
      paint('gift-front','Gift box front wall','Storage',[1313,576,115,61],'gift-front','gift-body');
      paint('gift-lid','Gift box lid','Storage',options.gift?[1320,511,104,74]:[1311,563,119,39],options.gift?'gift-open-lid':'gift-lid','gift-box',{joint:{kind:'lift',from:[1370,577],to:[1372,522]}});
      paint('gift-ribbon','Gift ribbon','Decorations',[1323,options.gift?515:547,92,43],'gift-ribbon','gift-lid',{surface:'gift-lid'});
      stack('lower stack','board-lower',1437,639);
      paint('shelf-vase','Floral jug','Decorations',[1571,569,73,74],'jug','board-lower',{shade:.23});
      paint('shelf-flowers','Ivory stems','Plants',[1537,482,133,104],'white-flowers','shelf-vase');
    }
    paint('edge-'+row,row+' shelf front lip','Furniture',bounds,'shelf-edge','board-'+row);
  }
  for(const [i,side] of ['left','center','right'].entries()){
    const x=1149+i*167,id='cabinet-'+side;
    const open=options.openFurniture.includes(id);
    group(id,side+' lower cabinet','Storage',[x,649,171,145]);
    paint(id+'-body',side+' cabinet interior','Storage',[x,648,170,145],'cabinet',id,{shade:.16});
    for(const [n,y] of [673,742].entries())paint(id+'-hinge-'+n,side+' door hinge '+(n+1),'Storage',[x+6,y,11,14],'cabinet-hinge',id);
    paint(id+'-door',side+' cabinet door','Storage',[x+7,658,open?63:157,124],open?'door-open':'door',id,{joint:{kind:'hinge',from:[x+10,673],to:[x+10,750]}});
    paint(id+'-knob',side+' brass knob','Storage',[x+(open?15:118),706,15,20],'knob',id+'-door',{surface:id+'-door'});
  }
  paint('cat-rug','Sheepskin rug','Textiles',[1161,763,380,90],'fluffy-rug',undefined,{shade:.25});
  paint('ginger','Hearth cat','Pets',[1260,742,184,83],'l1:ginger',undefined,{surface:'cat-rug',shade:.60});
  paint('shelf-landscape-print','Framed alpine print','Decorations',[1460,115,104,58],'landscape-print','shelf-picture-frame');
  paint('shelf-picture-frame','Gilt landscape frame','Decorations',[1442,82,149,108],'wide-frame','shelf-crown',{surface:'walls',shade:.36});
  stack('cornice','shelf-crown',1405,200);
  paint('shelf-lantern','Brass lantern','Decorations',[1206,81,84,132],'lantern','shelf-crown',{shade:.2});
  paint('lantern-flame','Lantern flame','Lighting',[1239,146,17,38],'flame','shelf-lantern');
  node('lantern-light','Lantern illumination','Lighting',[1172,76,165,161],{effect:'glow',parent:'lantern-flame',opacity:.67});
  paint('dome-sprig','Copper sprig','Decorations',[1323,140,55,64],'lit-sprig','glass-dome');
  paint('glass-dome','Glass dome','Decorations',[1302,109,93,107],'dome','shelf-crown',{shade:.24});
  paint('shelf-ivy','Bookcase ivy','Plants',[1109,197,135,283],'shelf-ivy','shelf-crown');
  paint('right-ivy','Right ivy','Plants',[1534,-26,161,241],'right-ivy');
  group('chest','Keepsake chest','Storage',[997,684,165,130]);
  paint('chest-body','Carved chest body','Storage',[996,731,169,81],'chest-rear','chest',{shade:.31,cast:true});
  paint('chest-lining','Velvet lining','Storage',[1013,737,133,26],'velvet','chest-body');
  node('chest-space','Storage volume','Storage',[1017,736,122,21],{effect:'socket',parent:'chest-body'});
  paint('chest-front','Chest front wall','Storage',[996,731,169,81],'chest-front','chest-body');
  const lidBox:Rect=options.chest?[1008,666,150,88]:[994,695,174,65];
  paint('chest-lid','Hinged chest lid','Storage',lidBox,options.chest?'chest-lid-open':'chest-lid','chest',{joint:{kind:'hinge',from:[1028,739],to:[1127,739]}});
  for(const [i,x] of [1027,1122].entries())paint('chest-hinge-'+i,'Brass hinge '+(i+1),'Storage',[x,options.chest?738:746,15,11],'hinge','chest');
  paint('chest-lock','Chest escutcheon','Storage',[1058,756,27,20],'lock','chest-body');
  group('desk','Writing desk','Furniture',[29,580,812,470]);
  const deskBox:Rect=[29,580,812,470];
  paint('desk-carcass','Pedestal and desk legs','Furniture',deskBox,'desk-body','desk');
  paint('desk-top','Empty wooden tabletop','Furniture',deskBox,'desk-top','desk');
  const drawers:[string,Rect][]=[['center',[417,652,381,106]],['bottom',[235,890,163,89]],['middle',[235,804,163,91]],['top',[235,718,163,92]]];
  for(const [which,box] of drawers){
    const [x,y,w,h]=box,id='drawer-'+which;
    group(id,which+' drawer','Storage',box,'desk');
    const travel=options.openFurniture.includes(id)?1:0;
    const dx=travel*52,dy=travel*27;
    const tray:Rect=[x+3,y+4,w+dx,h+dy-4];
    paint(id+'-tray',which+' drawer box','Storage',tray,'drawer-rear',id,{opacity:travel});
    paint(id+'-lining',which+' drawer lining','Storage',tray,'drawer-paper',id,{opacity:travel});
    if(which==='top')paint('study-note','Folded study note','Decorations',[x+w*.39,y+h*.39,44,12],'envelope',id,{opacity:travel});
    paint(id+'-front',which+' drawer face','Storage',travel?tray:box,travel?'drawer-near-face':'drawer-face',id,{joint:{kind:'slide',from:[x,y],to:[x+52,y+27]}});
    const pullX=travel?tray[0]+tray[2]*.55:x+w*.41;
    const pullY=travel?tray[1]+tray[3]*.6:y+h*.35;
    paint(id+'-pull',which+' drawer pull','Storage',[pullX,pullY,which==='center'?60:43,20],which==='center'?'bail':'cup-pull',id+'-front',{surface:id+'-front'});
  }
  paint('desk-lamp','Reading lamp','Decorations',[96,341,242,320],'lamp','desk',{shade:.22});
  node('lamp-light','Lamplight on the desk','Lighting',[198,413,190,145],{effect:'glow',parent:'desk-lamp',opacity:.26});
  paint('desk-picture','Sepia landscape','Decorations',[245,550,62,76],'sepia','desk-frame');
  paint('desk-frame','Standing picture frame','Decorations',[228,524,99,113],'desk-frame','desk',{shade:.22});
  paint('desk-bell','Brass bell','Decorations',[201,560,34,81],'bell','desk',{shade:.22});
  paint('saucer','Porcelain saucer','Decorations',[322,617,116,28],'saucer','desk',{shade:.23});
  paint('teacup','Floral teacup','Decorations',[340,577,94,57],'teacup','desk',{surface:'saucer'});
  paint('tea-surface','Amber tea','Decorations',[345,582,62,11],'tea','teacup');
  node('steam','Tea steam','Lighting',[353,527,42,55],{effect:'steam',parent:'teacup',opacity:.4});
  paint('inkwell','Ink bottle','Decorations',[509,568,46,43],'inkwell','desk',{shade:.2});
  paint('desk-quill','Feather quill','Decorations',[528,482,65,94],'quill','inkwell');
  paint('brass-finial','Brass finial','Decorations',[581,545,32,62],'finial','desk',{shade:.2});
  paint('field-guide','Botanical notebook','Decorations',[397,590,307,93],'field-guide','desk',{shade:.24});
  paint('book-ribbon','Silk page marker','Decorations',[590,650,20,54],'ribbon','field-guide');
  paint('closed-journal','Leather journal','Decorations',[191,631,151,64],'journal','desk',{shade:.21});
  paint('delivery-envelope','Illustrated envelope','Decorations',[351,650,96,38],'envelope','desk',{shade:.18});
  paint('votive-glass','Pierced votive','Decorations',[622,515,71,93],'votive','desk',{shade:.2});
  paint('candlestick-dish','Candle saucer','Decorations',[681,589,77,23],'saucer','desk',{shade:.15});
  paint('candle','Ivory candle','Decorations',[697,556,43,48],'candle','desk',{surface:'candlestick-dish'});
  paint('candle-flame','Candle flame','Lighting',[708,527,16,34],'flame','candle');
  node('candle-light','Candle illumination','Lighting',[655,508,125,116],{effect:'glow',parent:'candle-flame',opacity:.29});
  paint('sill-pot','Terracotta planter','Decorations',[769,541,82,66],'pot',undefined,{surface:'sill',shade:.34});
  paint('sill-flowers','Meadow posy','Plants',[744,485,125,71],'yellow-flowers','sill-pot');
  const tall=options.vase==='celadon';
  paint('desk-vase','Desk vase','Decorations',tall?[104,581,65,98]:[79,587,114,92],'l1:'+options.vase,'desk',{shade:.3});
  paint('desk-bouquet','Desk bouquet','Plants',[45,tall?466:473,181,122],'l1:'+options.flowers,'desk-vase');
  group('chair','Writing chair','Furniture',[476,592,385,530]);
  paint('chair-frame','Heart-back chair','Furniture',[475,591,384,530],'bare-chair','chair',{shade:.15});
  paint('chair-seat','Rose seat cushion','Textiles',[483,793,250,96],'chair-cushion','chair');
  paint('chair-shawl','Embroidered shawl','Textiles',[566,609,185,358],'shawl-hd-fabric','chair');
  paint('shawl-fringe','Shawl tassels','Textiles',[566,609,185,358],'shawl-hd-fringe','chair-shawl');
  paint('left-climber','Window climber','Plants',[-25,-16,495,574],'climber');
  paint('crown-vines','Crown garland','Plants',[-28,-35,1010,130],'slender-vine');
  paint('garland-flowers','Garland blossoms','Plants',[-8,-42,979,143],'small-blossoms','crown-vines');
  paint('wisteria','Hanging wisteria','Plants',[27,-10,244,303],'wisteria','left-climber');
  paint('foreground-flowers','Foreground blossoms','Plants',[-77,648,429,356],'foreground-cinematic');
  node('window-shadow','Window light and shadow','Lighting',world,{effect:'window'});
  node('room-shade','Ambient room shade','Lighting',world,{effect:'ambient'});
  return scene;
}

export function belongs(node:Node,root:string,byId:Map<string,Node>):boolean {
  let current:Node|undefined=node;
  while(current){if(current.id===root)return true;current=current.parent?byId.get(current.parent):undefined;}
  return false;
}
export function visible(node:Node,hidden:Set<string>,byId:Map<string,Node>):boolean{
  let current:Node|undefined=node;
  while(current){
    if(hidden.has(current.id)||hidden.has(current.category))return false;
    current=current.parent?byId.get(current.parent):undefined;
  }
  return true;
}
// One source pixel per CSS pixel at DPR 1. Inspection stops at authored detail.
export function paintedScale(n:Node|undefined){
  if(!n?.art||!Object.hasOwn(textures.sizes,n.art))return undefined;
  const [w,h]=textures.sizes[n.art as keyof typeof textures.sizes];
  return Math.min(w/n.box[2],h/n.box[3]);
}
export const textureUrl=(name:string)=>name.startsWith('l1:')?'/living-world/l1/'+name.slice(3)+'.webp':'/living-world/l2/'+name+'.webp';
