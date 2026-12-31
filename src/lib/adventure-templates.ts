import { blankPage, newElement, uid, valleyDesign, type BookPage, type CoverDesign, type MemoryBookDocument } from './memory-books';
import { deskPapers } from './bookmaking';
import { pieces, stationeryItem } from './stationery';

type Leaf = readonly [heading:string, prompt:string, art:typeof pieces[number][0]];
export type AdventureTemplate = {
  occasion:string; title:string; colour:string; fabric:CoverDesign['fabric'];
  art:CoverDesign['illustration']; foil:CoverDesign['lettering']; ribbon:string;
  paper:typeof deskPapers[number]; leaves:readonly Leaf[];
};

export const adventures: AdventureTemplate[] = [
  {
    occasion:'Anniversary', title:'Still Choosing You', colour:'#701f36', fabric:'velvet',
    art:'swans', foil:'gold', ribbon:'#d59430', paper:deskPapers[0],
    leaves:[
      ['The two of us','What do you notice in this photo today?', 'stitched-heart'],
      ['Before we knew','Where were we when it all started?', 'wild-rose'],
      ['The first little sign','When did you catch yourself thinking about me?', 'letter'],
      ['An ordinary day','Which part of our routine would you miss?', 'teacup'],
      ['Our private language','Write down a joke only we understand.', 'valentine'],
      ['This year, together','What did we get through side by side?', 'pressed-olive'],
      ['A promise for next year','What do you want us to make time for?', 'always-yours'],
    ],
  },
  {
    occasion:'Birthday', title:'A Year of You', colour:'#a24532', fabric:'linen',
    art:'cake', foil:'gold', ribbon:'#eee2c8', paper:deskPapers[1],
    leaves:[
      ['On your birthday','What made you laugh that day?', 'ribbon'],
      ['Back then','What were you always getting up to?', 'pressed-daisy'],
      ['A story worth retelling','Tell the birthday story we still bring up at dinner.', 'cinema'],
      ['Your favourite things','What did you love most this year?', 'croissant'],
      ['The joy you bring','When did you make a hard day easier?', 'pressed-cosmos'],
      ['Another trip around the sun','Which moment deserves a toast?', 'melody'],
      ['Make a wish','What do you hope the next year brings?', 'wax-seal'],
    ],
  },
  {
    occasion:'Long distance', title:'Under the Same Moon', colour:'#243555', fabric:'leather',
    art:'moon', foil:'silver', ribbon:'#506898', paper:deskPapers[0],
    leaves:[
      ['From where I am','What can you see from your window?', 'letter'],
      ['Two time zones','What time is it for each of us?', 'alpine'],
      ['After we hung up','What did you wish you had said?', 'moon-tape'],
      ['A place beside me','Where would I sit if I were there?', 'teacup'],
      ['Between visits','Which small ritual keeps us close?', 'stitched-heart'],
      ['The next train','Where will we meet again?', 'railway'],
      ['Until then','Write a note for a night when the distance feels long.', 'always-yours'],
    ],
  },
  {
    occasion:'Travel', title:'Miles from Home', colour:'#244e40', fabric:'leather',
    art:'valley', foil:'gold', ribbon:'#d59430', paper:deskPapers[2],
    leaves:[
      ['The day we left','What did we almost forget to pack?', 'railway'],
      ['First impressions','What did we hear when we arrived?', 'alpine'],
      ['A turn we nearly missed','Where did a wrong turn take us?', 'mountains'],
      ['At the table','What would you order all over again?', 'croissant'],
      ['A postcard home','Describe this place to someone who has never been.', 'postcard'],
      ['One last look','Where did we stop on the way back?', 'pressed-fern'],
      ['What came home with us','What do we do differently since that trip?', 'key'],
    ],
  },
  {
    occasion:'Personal memories', title:'Days I Want to Keep', colour:'#554064', fabric:'linen',
    art:'bouquet', foil:'rose', ribbon:'#828e63', paper:deskPapers[1],
    leaves:[
      ['A moment of my own','What made you stop and take this photo?', 'pressed-lavender'],
      ['Where I grew up','What did home smell like?', 'cottage'],
      ['Something I inherited','Whose words do you hear yourself repeating?', 'books'],
      ['My corner of the world','Where do you go to feel like yourself?', 'lamp'],
      ['What I know now','What would have helped you a year ago?', 'pressed-fern'],
      ['Life lately','Which small pleasure is worth remembering?', 'teacup'],
      ['Dear future me','What do you want to ask yourself in five years?', 'letter'],
    ],
  },
];

// The desk and the template sampler use the same page geometry, in page percentages.
export function guidedLayout(ratio:number,withPhoto:boolean) {
  const top=withPhoto?65:24;
  return {
    photo:{x:12,y:22,width:76,height:38,rotation:0},
    writing:{x:12,y:top,width:76,height:91-top,fontSize:Math.min(4.4,5.3/ratio),lineHeight:1.45},
  };
}

export function templateCover(template:AdventureTemplate):MemoryBookDocument['cover'] {
  const material=template.fabric==='leather'||template.fabric==='linen'?template.fabric:'smooth';
  return {color:template.colour,material,design:{
    ...valleyDesign('',material),fabric:template.fabric,illustration:template.art,
    lettering:template.foil,ribbon:template.ribbon,ink:'#f6e4c3',
    ornament:template.art==='moon'||template.art==='cake'?'stars':'leaves',
  }};
}

// The opener stands alone. Each subsequent chapter pairs a photo with a letter.
export function templatePages(template:AdventureTemplate,ratio:number,stock=template.paper) {
  const chapters:MemoryBookDocument['chapters']=[];
  const pages=template.leaves.map(([heading,prompt,art],i):BookPage=>{
    if (!i || i%2) chapters.push({id:uid(),title:heading,color:template.colour});
    const letter=i>0 && i%2===0;
    const piece=pieces.find(([id])=>id===art)!;
    const w=Math.min(20,16*piece[2]/ratio);
    const h=w*ratio/piece[2];
    const title={...newElement('text','heading-'+uid()),x:letter?27:7,y:4,width:66,height:15,
      text:heading,fontSize:Math.min(5.5,6/ratio,117/heading.length),lineHeight:1.1,
      italic:true,color:template.colour,verticalAlign:'center' as const,align:'center' as const};
    const accent={...newElement('sticker','accent-'+uid()),...stationeryItem(piece,ratio),
      width:w,height:h,x:(letter?15:85)-w/2,y:11.5-h/2,rotation:letter?-8:7};
    return {...blankPage(chapters[chapters.length-1].id),paper:stock.paper,texture:stock.texture,
      deskGuide:{layout:letter?'letter':'photo',prompt},elements:[title,accent]};
  });
  return {chapters,pages};
}
