import type { BookElement } from './memory-books';

// Each entry defines the illustration, its label, physical aspect and starting page width (%).
export const collections = {
  'The Post Office': [
    ['alpine','Alpine',.87,19], ['wild-rose','Wild rose',.88,19],
    ['letter','Letter',1.46,30], ['wax-seal','Wax seal',.97,18],
    ['postcard','Postcard',1.59,40], ['dated-postmark','Postmark',1.44,24],
  ],
  'Pressed flowers': [
    ['pressed-daisy','daisy',1,30], ['pressed-fern','fern',1,30],
    ['pressed-poppy','poppy',1,30], ['pressed-lavender','lavender',1,30],
    ['pressed-cosmos','cosmos',1,30], ['pressed-olive','olive',1,30],
  ],
  'Paper Drawer': [
    ['railway','Railway',2.53,36], ['cinema','Cinema',2.22,32],
    ['melody','Melody',1.8,35], ['ruled-paper','Notebook',1.44,44],
  ],
  'Washi Tape': [
    ['olive-tape','Olive vine',3.4,32], ['berry-tape','Strawberry',3.68,32],
    ['moon-tape','Midnight',3.78,32],
  ],
  'Little Things': [
    ['ribbon','Silk bow',1,25], ['clip','Heart clip',.92,14],
    ['key','Brass key',.51,13], ['pin','Pearl pin',2.66,25],
  ],
  'From Home': [
    ['teacup','Tea time',1.26,25], ['books','Old books',1.34,26],
    ['cottage','Cottage',1,30], ['mountains','Mountains',1.86,42],
    ['croissant','Croissant',1.54,22], ['lamp','Lamp',.88,21],
  ],
  'Kulfu & Chippu': [
    ['kulfu','Kulfu',.83,22], ['chippu','Chippu',.88,22],
    ['kulfu-nap','Kulfu naps',1.23,26], ['chippu-nap','Chippu naps',1.30,26],
    ['kulfu-play','Kulfu plays',1.02,24], ['chippu-play','Chippu plays',1.01,24],
  ],
  'Love Letters': [
    ['valentine','Valentine',1.36,28], ['stitched-heart','Linen heart',1.11,19],
    ['always-yours','Always yours',3,36], ['love-you','I love you',3,31],
  ],
} as const;

export const pieces = Object.values(collections).flat();
export const stationeryIds = pieces.map(piece=>piece[0]);
export const isStationery = (id?:string) => stationeryIds.some(key=>key===id);

export function stampDate(labels:(string | undefined)[], today=new Date()) {
  // Use local calendar days, never UTC conversions of midnight in the user's timezone.
  for (const value of labels) {
    const iso = value?.trim();
    if (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) && !isNaN(Date.parse(iso)) &&
      new Date(iso).toISOString().slice(0,10)===iso) return iso;
  }
  return [today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
}

export function stationeryItem([sticker,name,aspect,preferred]:typeof pieces[number],ratio:number):Partial<BookElement> {
  const width=Math.min(preferred,38*aspect/ratio);
  const height=width*ratio/aspect;
  const tape=sticker.endsWith('-tape');
  const stamp=sticker==='alpine'||sticker==='wild-rose';
  const postmark=sticker==='dated-postmark';
  return {
    sticker,name,width,height,aspectLocked:!tape,
    x:stamp?95-width:50-width/2,y:stamp?5:50-height/2,
    rotation:stamp?1:postmark?-8:-5,opacity:tape ? .86 : 1,
    color:postmark?'#875636':'#65243b',text:postmark?'Dear Tomorrow':'',
  };
}

// A cancellation belongs across a stamp's edge. Explicit drops keep the user's coordinates.
export function cancelStamp(mark:BookElement, existing:BookElement[]) {
  const stamp=[...existing].reverse().find(el=>!el.hidden && el.kind==='sticker' &&
    (el.sticker==='alpine'||el.sticker==='wild-rose'));
  if(!stamp)return;
  const x=stamp.x-mark.width*.7;
  const y=stamp.y+stamp.height*.72-mark.height/2;
  return {...mark,x:Math.max(2,Math.min(x,98-mark.width)),y:Math.max(2,Math.min(y,98-mark.height))};
}
