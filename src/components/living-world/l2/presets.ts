import {belongs,categories,type Node} from './model';

export const presets=['Assembled room','Empty architecture','Furniture only','Without chair','Empty bookshelf','Bare desktop','Bare bench','Without cats','Mountain layers','Without curtains','Without rugs','Vases and flowers','Storage parts'] as const;
export type Preset=typeof presets[number];
export function omissions(preset:Preset,nodes:Node[],lookup:Map<string,Node>):Set<string>{
  switch(preset){
    case 'Empty architecture':return new Set(categories.filter(c=>c!=='Architecture'));
    case 'Furniture only':return new Set(['Decorations','Study books','Pets','Textiles','Plants','Lighting','gift-box','chest']);
    case 'Without chair':return new Set(['chair']);
    case 'Empty bookshelf':return new Set(['Study books','gift-box','shelf-ivy','shelf-vase','shelf-lantern','glass-dome','shelf-picture-frame']);
    case 'Bare desktop':return new Set(nodes.filter(n=>belongs(n,'desk',lookup)&&!['Furniture','Storage'].includes(n.category)).map(n=>n.id));
    case 'Bare bench':return new Set(nodes.filter(n=>belongs(n,'bench',lookup)&&n.id!=='bench'&&n.id!=='bench-base').map(n=>n.id));
    case 'Without cats':return new Set(['Pets']);
    case 'Mountain layers':return new Set(categories.filter(c=>c!=='Landscape'&&c!=='Lighting').map(String).concat(['lamp-light','window-shadow','lantern-light','candle-light','steam','room-shade']));
    case 'Without curtains':return new Set(['curtain']);
    case 'Without rugs':return new Set(['floor-rug','cat-rug']);
    default:return new Set();
  }
}
