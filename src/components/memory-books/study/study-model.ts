import type { CSSProperties } from 'react';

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
export const spines = ['rose','sun','north','moon'];
export type Memento = {id:string; where:string; text:string; photo?:string};
export type StudyState = {
  simple:boolean;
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
  pot:number;
  blanket:number;
  cushion:number;
  paused:boolean;
  featured:string;
};
export const initial:StudyState = {
  simple:false,lamp:true,aim:35,windows:[false,false,false],curtains:[0,0],
  locations:{},bindings:{},spineTitles:{},items:[],photo:'',tea:true,pot:0,blanket:0,cushion:0,paused:false,featured:'',
};
export type UpdateRoom = (changes:Partial<StudyState>)=>void;

export function bookPlace(room: StudyState,id:string) {
  return spaces.find(s=>s.id===room.locations[id]) ?? spaces[0];
}

export function readStudy(key:string):StudyState {
  const raw=localStorage.getItem(key);
  if(!raw)return initial;
  const saved=JSON.parse(raw);
  if(!saved || !Array.isArray(saved.windows) || saved.windows.length!==3 ||
    !Array.isArray(saved.curtains) || saved.curtains.length!==2 ||
    !Array.isArray(saved.items) || !saved.locations || !saved.bindings ||
    saved.items.some((item:Memento)=>!item || typeof item.text!=='string')) throw new Error('Invalid study');
  return {...initial,...saved};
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
  return {night,dawn,midday,phase};
}
