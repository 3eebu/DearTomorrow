import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabaseConfig } from '@/lib/accounts/config';
import { finish, isPlayer, lobby, maxPlayers, nextRound, review, strings, target, validMatch, validPoints,
  type Match, type Player, type Rules } from '@/lib/categories';

export type Ticket = {me: Player; host: boolean; solo: boolean; code: string; rules: Rules};
export type View = {game: Match; online: string[]; connected: boolean; locked: boolean};

export function createRoom(ticket: Ticket, show: (state: View)=>void, fail: (message: string)=>void) {
  const {me,host,solo,code,rules} = ticket;
  let game = lobby(me,rules);
  let channel: RealtimeChannel | undefined;
  let closed = false;
  let connected = solo;
  let owner = host ? me.id : '';
  let online = solo ? [me.id] : [] as string[];
  let draft: string[] = [];
  let locked = false;
  let pending: number[] | null = null;
  let cutoff = 0;
  let lastSync = 0;
  let lastTry = 0;
  const entries = new Map<string,string[]>();
  const started = Date.now();
  const render = () => {
    if (!closed && (host || game.players[0]?.id===owner)) show({game,online,connected,locked});
  };

  function send(event: string, data: object) {
    if (!closed && connected && channel) {
      void channel.send({type:'broadcast',event,payload:{...data,from:me.id}}).catch(()=>{});
    }
  }
  function announce() {
    lastSync = Date.now();
    send('state',{game,remaining:Math.max(0,game.deadline-Date.now())});
  }
  function change(next: Match) {
    game = {...next,version:game.version+1};
    announce();
    render();
  }
  function receiveAnswers(id:string, answers:string[]) {
    if (!host || !['write','collect'].includes(game.phase) || entries.has(id) ||
        !game.players.some(p=>p.id===id) || !strings(answers,rules.categories.length,48)) return;
    entries.set(id,answers);
    if (entries.size===game.players.length) change(review(game,entries));
    else if (game.phase==='write' && rules.race) stop();
  }
  function submit() {
    if (game.phase!=='write' && game.phase!=='collect') return;
    locked=true;
    lastTry=Date.now();
    if (host) receiveAnswers(me.id,draft);
    else send('answers',{turn:game.turn,letters:game.letters,answers:draft});
    render();
  }
  function stop() {
    if (game.phase!=='write') return;
    cutoff = Date.now()+4500;
    change({...game,phase:'collect'});
    submit();
  }
  function mark(id:string, points:number[]) {
    const i = game.players.findIndex(p=>p.id===id);
    if (!host || game.phase!=='review' || i<0 || game.reviewed[i]) return;
    const j = target(game,i);
    if (!validPoints(points,game.sheets[j].answers)) return;
    const sheets = game.sheets.map((s,k)=>k===j ? {...s,points} : s);
    const reviewed = game.reviewed.map((v,k)=>v || k===i);
    const next = {...game,sheets,reviewed};
    change(reviewed.every(Boolean) ? finish(next) : next);
  }
  function score(points:number[]) {
    if (host) mark(me.id,points);
    else {
      pending=points;
      lastTry=Date.now();
      send('points',{turn:game.turn,letters:game.letters,points});
    }
  }

  function start(id:string) {
    if (!host || !connected || (game.phase!=='lobby' && game.phase!=='scores')) return;
    if (!solo && (game.players.length<2 || !game.players.every(p=>online.includes(p.id)))) return;
    if (game.phase==='scores') {
      const ready=game.players.map((p,i)=>game.ready[i] || p.id===id);
      if (!ready.every(Boolean)) return change({...game,ready});
    } else if (id!==me.id) return;
    draft=rules.categories.map(()=>'');
    entries.clear();
    locked=false;
    change(nextRound(game,Date.now()));
  }

  function receiveState(payload: {game:Match; remaining:number; from:string}) {
    if (host || closed || !payload || !validMatch(payload.game) || !Number.isFinite(payload.remaining)) return;
    const next = payload.game;
    if (payload.from!==next.players[0].id || (owner && owner!==payload.from)) return;
    const i = next.players.findIndex(p=>p.id===me.id);
    if (i<0) {
      if (next.phase!=='lobby') fail('This game has already started. Ask for a new room.');
      else if (next.players.length>=maxPlayers) fail('This room is full.');
      return;
    }
    if (owner && next.version<=game.version) return;
    owner=payload.from;
    if (next.letters!==game.letters || next.turn!==game.turn) {
      draft=next.rules.categories.map(()=>'');
      locked=false;
      pending=null;
    }
    if (next.reviewed?.[i] || next.phase!=='review') pending=null;
    game={...next,deadline:Date.now()+Math.min(next.rules.seconds*1000,Math.max(0,payload.remaining))};
    if (game.phase==='collect') submit();
    render();
  }

  function membership() {
    if (!channel || closed) return;
    const seats=Object.values(channel.presenceState<Player>()).flat().filter(isPlayer);
    online=seats.map(p=>p.id);
    if (host && game.phase==='lobby') {
      const players=[me,...game.players.slice(1).filter(p=>online.includes(p.id))];
      for (const p of seats) {
        if (players.length<maxPlayers && !players.some(a=>a.id===p.id)) players.push({id:p.id,name:p.name});
      }
      change({...game,players});
    } else {
      if (host) announce();
      else send('hello',{});
      render();
    }
  }

  async function connect() {
    const config=supabaseConfig();
    if (!config) throw new Error();
    const {createClient}=await import('@supabase/supabase-js');
    if (closed) return;
    const client=createClient(config.url,config.key,{auth:{
      persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'categories-guest',
    }});
    channel=client.channel('categories-v1-'+code,{config:{presence:{key:me.id},broadcast:{ack:true}}});
    const room=channel;
    room.on('presence',{event:'sync'},membership)
      .on('broadcast',{event:'state'},({payload})=>receiveState(payload))
      .on('broadcast',{event:'hello'},()=>{ if (host) announce(); })
      .on('broadcast',{event:'ready'},({payload:p})=>{
        if (game.phase==='scores' && p?.letters===game.letters) start(p.from);
      })
      .on('broadcast',{event:'answers'},({payload:p})=>{
        if (p?.letters===game.letters && p.turn===game.turn) receiveAnswers(p.from,p.answers);
      })
      .on('broadcast',{event:'points'},({payload:p})=>{
        if (p?.letters===game.letters && p.turn===game.turn) mark(p.from,p.points);
      })
      .on('broadcast',{event:'end'},({payload})=>{
        if (!host && owner && owner===payload?.from) fail('The host closed this room.');
      })
      .subscribe(status=>{
        if (closed) return;
        connected=status==='SUBSCRIBED';
        if (connected) void room.track({...me}).then(status=>{
          if (status!=='ok' && !closed) fail('Couldn’t join the room. Please try again.');
        });
        else online=[];
        render();
      });
    dispose=async()=>{
      if (connected) {
        if (host) await room.send({type:'broadcast',event:'end',payload:{from:me.id}});
        await room.untrack();
      }
      await client.removeChannel(room);
      client.realtime.disconnect();
    };
  }

  let dispose=async()=>{};
  if (solo) render();
  else void connect().catch(()=>{if(!closed) fail('Online play is unavailable. You can still practise solo.');});
  const interval=window.setInterval(()=>{
    const now=Date.now();
    if ((!owner || (!connected && !game.version)) && now-started>13000) {
      fail('Room unavailable. Check your connection and the code.');return;
    }
    if (host && !solo && now-lastSync>6000) announce();
    if (game.phase==='write' && now>=game.deadline) {
      if (host) stop();
      else if (!locked) submit();
    }
    if (host && game.phase==='collect' && now>=cutoff) change(review(game,entries));
    if (!host && now-lastTry>1300) {
      if (locked && game.phase==='collect') submit();
      if (pending && game.phase==='review') score(pending);
    }
  },200);
  return {
    start() {
      if (host) start(me.id);
      else send('ready',{letters:game.letters});
    },
    reopen() {
      if (!host || solo || game.phase==='lobby') return;
      const players=game.players.filter(p=>p.id===me.id || online.includes(p.id));
      change({...lobby(me,rules),players});
    },
    edit(values:string[]) {
      if (game.phase==='write' && !locked && Date.now()<game.deadline) draft=values;
    },
    submit,score,
    finishReview(){
      if (host && game.phase==='review' && game.reviewed[0]) change(finish(game));
    },
    close(){
      closed=true;
      window.clearInterval(interval);
      void dispose().catch(()=>{});
    },
  };
}
