import type { CSSProperties } from 'react';
import type { BookShelfEntry } from '@/lib/book-shelf';
import {heirloom} from '@/lib/memory-books';

export type Rect = [number, number, number, number];
export function place([x,y,w,h]:Rect): CSSProperties {
  return {left: x/1672*100+'%', top:y/941*100+'%', width:w/1672*100+'%', height:h/941*100+'%'};
}

// Coordinates in the shared day, dawn and night paintings. Keep storage IDs
// independent of presentation order so furniture can move without losing contents.
export const furniture: {id:string; name:string; box:Rect; hinge?:'left'|'right'}[] = [
  {id:'left1',name:'Top left drawer',box:[58,618,176,52]},
  {id:'left2',name:'Middle left drawer',box:[58,673,176,56]},
  {id:'left3',name:'Bottom left drawer',box:[58,733,176,65]},
  {id:'centre',name:'Writing drawer',box:[247,618,330,49]},
  {id:'right1',name:'Top right drawer',box:[594,618,178,52]},
  {id:'right2',name:'Middle right drawer',box:[594,673,178,56]},
  {id:'right3',name:'Bottom right drawer',box:[594,733,178,65]},
  {id:'seat',name:'Window seat drawer',box:[798,771,375,42]},
  {id:'cupboard1',name:'Left cabinet',box:[1206,516,211,270],hinge:'left'},
  {id:'cupboard2',name:'Right cabinet',box:[1420,516,201,270],hinge:'right'},
];
export const spaces = [{id:'shelf',name:'Bookshelf'}, ...furniture];
export const desk = {id:'desk',name:'Writing desk'};
// This sample always opens the showcase. Keep it out of the user's saved books.
export const sample:BookShelfEntry = {
  id:'study:example',title:heirloom.title,subtitle:'An example Adventure Book',
  createdAt:'',updatedAt:'',archived:false,widthMm:heirloom.widthMm,heightMm:heirloom.heightMm,
  cover:{color:heirloom.color,material:'linen'},pageCount:18,chapterCount:3,
};
export const spines = ['rose','sun','north','moon'];
export type Memento = {id:string; where:string; text:string; photo?:string};
// Only these finishes belong to a room look. Personal photos stay in place
// when trying a preset or restoring the original palette.
export const linen = {
  Ivory:'#ffffff', Sage:'#9bbda1', Rose:'#e7999c', Lake:'#83acc8', Honey:'#f5bb68',
} as const;
export const trims = ['Bare','Fireflies','Celestial','Olive'] as const;
export type Finishes = {
  fabric:keyof typeof linen;
  trim:typeof trims[number];
  pot:number;
  blanket:number;
  cushion:number;
};
export type Decoration = Finishes & {prints:string[]};
export type StudyState = Decoration & {
  simple:boolean;
  hideCats?:boolean;
  lamp:boolean;
  aim:number;
  windows:boolean[];
  curtains:number[];
  locations:Record<string,string>;
  bindings:Record<string,number>;
  spineTitles:Record<string,string>;
  items:Memento[];
  photo:string;
  tea:boolean;
  paused:boolean;
  featured:string;
  lastBook?:string;
  lastShelved?:string;
};
export const original:Finishes={fabric:'Ivory',trim:'Bare',pot:0,blanket:0,cushion:0};
export const initial:StudyState = {
  simple:false,lamp:true,aim:35,windows:[false,false,false],curtains:[0,0],
  locations:{},bindings:{},spineTitles:{},items:[],photo:'',tea:true,paused:false,featured:sample.id,
  ...original,prints:[],
};
export type UpdateRoom = (changes:Partial<StudyState>)=>boolean|void;

export function bookPlace(room: StudyState,id:string) {
  if(room.featured===id)return desk;
  return spaces.find(s=>s.id===room.locations[id]) ?? spaces[0];
}

// One desk slot. Return its previous occupant to the shelf in the same save.
export function moveBook(room:StudyState,id:string,where:string) {
  const locations={...room.locations};
  let featured=room.featured;
  let lastShelved=room.lastShelved;
  if(where===desk.id){
    if(featured){locations[featured]='shelf';lastShelved=featured;}
    delete locations[id];
    featured=id;
  }else{
    if(featured===id)featured='';
    locations[id]=where;
    if(where==='shelf')lastShelved=id;
  }
  return {locations,featured,lastShelved};
}

export function readStudy(key:string):StudyState {
  const raw=localStorage.getItem(key);
  if(!raw)return initial;
  const saved=JSON.parse(raw);
  if(!saved || !Array.isArray(saved.windows) || saved.windows.length!==3 ||
    !Array.isArray(saved.curtains) || saved.curtains.length!==2 ||
    !Array.isArray(saved.items) || !saved.locations || !saved.bindings ||
    saved.items.some((item:Memento)=>!item || typeof item.text!=='string')) throw new Error('Invalid study');
  // Older rooms pinned a second copy over the drawer or shelf location.
  const room={...initial,...saved};
  if(!Object.hasOwn(linen,room.fabric))room.fabric=original.fabric;
  if(!trims.includes(room.trim))room.trim=original.trim;
  room.prints=Array.isArray(saved.prints) ? saved.prints.filter((src:unknown)=>
    typeof src==='string' && /^data:image\/(webp|png|jpeg);base64,[a-zA-Z0-9+/]+=*$/.test(src)).slice(0,3) : [];
  if(room.featured){
    delete room.locations[room.featured];
    if(room.featured!==sample.id)room.locations[sample.id]??='shelf';
  }
  else if(!room.locations[sample.id])room.featured=sample.id;
  return room;
}

export type Coordinates = {lat:number; lon:number};
export const clamp=(x:number)=>Math.max(0,Math.min(1,x));

// Approximate solar elevation using the fractional year and equation of time.
// Without location, use the device clock with a 6am / 6pm horizon.
function elevation(d:Date, {lat,lon}:Coordinates) {
  const rad=Math.PI/180;
  const utc=d.getUTCHours()*60+d.getUTCMinutes();
  const days=(d.getTime()-Date.UTC(d.getUTCFullYear(),0,1))/86400000;
  const g=2*Math.PI*(days-.5)/365.2422;
  const correction=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g));
  const dec=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g);
  const hour=(utc/4+correction/4+lon-180)*rad;
  return {noon:Math.acos(Math.cos(hour))/rad/15,
    angle:Math.asin(Math.sin(lat*rad)*Math.sin(dec)+Math.cos(lat*rad)*Math.cos(dec)*Math.cos(hour))/rad,
    morning:Math.sin(hour)<0};
}

export function sunlight(d:Date,coords?:Coordinates) {
  const time=d.getHours()+d.getMinutes()/60;
  const {noon,angle,morning}=coords ? elevation(d,coords) : {
    noon:Math.abs(time-12), angle:(6-Math.abs(time-12))*10, morning:time<12,
  };
  const night=clamp((-angle-1)/10);
  const dawn=clamp((15-angle)/14);
  const midday=clamp(1-noon/3)*(1-dawn);
  const phase=night>.6?'Night':dawn>.4?(morning?'Dawn':'Dusk'):midday>.65?'Noon':morning?'Morning':'Afternoon';
  // Use the same solar noon as the sky. Ease the cast across the room from
  // one side of the windows to the other, even with a custom local horizon.
  const direction=(morning?1:-1)*Math.sin(clamp(noon/6)*Math.PI/2);
  return {night,dawn,midday,phase,direction};
}
