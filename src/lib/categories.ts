export const topics = ['Name','Place','Animal','Thing','Songs','Movies','TV shows','Fruits',
  'Vegetables','Books','Subjects','Celebrities','Musicians','Instruments'];
export const maxPlayers = 8;
export type Rules = {categories: string[]; rounds: number; seconds: number; race: boolean; self: boolean};
export type Player = {id: string; name: string};
export type Sheet = {answers: string[]; points: number[]};
export type Phase = 'lobby' | 'write' | 'collect' | 'review' | 'scores';
export type Match = {
  rules: Rules;
  players: Player[];
  phase: Phase;
  version: number;
  turn: number;
  letters: string;
  deadline: number;
  sheets: Sheet[];
  reviewed: boolean[];
  ready: boolean[];
  totals: number[];
};

export const classic: Rules = {categories:topics.slice(0,4),rounds:5,seconds:60,race:true,self:false};
export function lobby(host: Player, rules: Rules): Match {
  return {rules,players:[host],phase:'lobby',version:0,turn:0,letters:'',deadline:0,sheets:[],reviewed:[],ready:[],totals:[]};
}
export function nextRound(game: Match, now: number, random = Math.random): Match {
  const reset = game.turn === game.rules.rounds;
  const used = reset ? '' : game.letters;
  const pool = Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ').filter(l=>!used.includes(l) && (!reset || l!==game.letters.slice(-1)));
  return {...game,turn:used.length+1,letters:used+pool[Math.floor(random()*pool.length)],
    phase:'write',deadline:now+game.rules.seconds*1000,sheets:[],reviewed:game.players.map(()=>false),ready:game.players.map(()=>false),
    totals:game.players.map((_,i)=>reset ? 0 : game.totals[i] ?? 0)};
}
export function normalize(s: string) {
  return s.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/\s+/g,' ');
}
export function review(game: Match, entries: Map<string,string[]>): Match {
  const letter = game.letters.slice(-1).toLowerCase();
  const rows = game.players.map(p=>game.rules.categories.map((_,i)=>entries.get(p.id)?.[i]?.trim() ?? ''));
  const sheets = rows.map(answers=>({answers,points:answers.map((word,i)=>{
    const key = normalize(word);
    if (!key.startsWith(letter)) return 0;
    return rows.filter(row=>normalize(row[i])===key).length>1 ? 5 : 10;
  })}));
  return {...game,phase:'review',sheets,deadline:0};
}
export function target(game: Match,index: number) {
  return game.rules.self ? index : (index+1)%game.players.length;
}
export function sum(values: number[]) {
  return values.reduce((total,n)=>total+n,0);
}
export function finish(game: Match): Match {
  return {...game,phase:'scores',totals:game.totals.map((n,i)=>n+sum(game.sheets[i].points))};
}

export function strings(items: unknown, count: number, length: number): items is string[] {
  return Array.isArray(items) && items.length===count && items.every(s=>typeof s==='string' && s.length<=length);
}
export function validPoints(items: unknown, answers: string[]): items is number[] {
  return Array.isArray(items) && items.length===answers.length &&
    items.every((n,i)=>n===0 || ((n===5 || n===10) && !!answers[i]));
}
export function isPlayer(p: Partial<Player> | null): p is Player {
  return typeof p?.id==='string' && /^[a-f0-9]{24}$/.test(p.id) &&
    typeof p.name==='string' && !!p.name.trim() && p.name.length<=20;
}
// Validate public room messages before using them as UI state.
export function validMatch(m: Match) {
  const count = m?.players?.length;
  const r = m?.rules;
  const width = r?.categories?.length;
  return Array.isArray(m?.players) && count>0 && count<=maxPlayers && m.players.every(isPlayer)
    && Number.isSafeInteger(m.version) && Number.isFinite(m.deadline)
    && width>=1 && width<=16 && strings(r.categories,width,24)
    && [1,3,5,7,10].includes(r.rounds) && [30,60,90].includes(r.seconds)
    && typeof r.self==='boolean' && typeof r.race==='boolean'
    && Number.isInteger(m.turn) && m.turn>=0 && m.turn<=r.rounds
    && typeof m.letters==='string' && /^[A-Z]*$/.test(m.letters) && m.letters.length===m.turn
    && (m.phase==='lobby' ? m.turn===0 : m.turn>0 && ['write','collect','review','scores'].includes(m.phase)
      && Array.isArray(m.totals) && m.totals.length===count && m.totals.every(Number.isSafeInteger)
      && Array.isArray(m.reviewed) && m.reviewed.length===count && m.reviewed.every(v=>typeof v==='boolean')
      && Array.isArray(m.ready) && m.ready.length===count && m.ready.every(v=>typeof v==='boolean')
      && (m.phase==='write' || m.phase==='collect' ||
        (Array.isArray(m.sheets) && m.sheets.length===count &&
          m.sheets.every(s=>strings(s?.answers,width,48) && validPoints(s.points,s.answers)))));
}
