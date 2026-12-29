import { createClient } from '@supabase/supabase-js';
import { supabaseConfig } from '@/lib/accounts/config';
import { isSeat, result, type Seat } from '@/lib/word-party';
import { newRound } from '@/lib/word-together';

export type Invite = {host: boolean; code: string};
export type View = {online: boolean; paired: boolean; round: string; opponent: string[]; left?: boolean};

export function connect({code, host}: Invite, update: (view: View) => void, fail: (error: string) => void) {
  const config = supabaseConfig();
  if (!config) throw new Error('Realtime unavailable');
  const client = createClient(config.url,config.key,{
    auth: {persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'wt-guest'},
  });
  const id = Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
  const channel = client.channel('word-party-v2-' + code, {config:{presence:{key:id},broadcast:{ack:true}}});
  const self: Seat = {host,id,peer:'',round:'',rows:[]};
  const snapshots = new Map<string,Seat>();
  let opponent: string[] = [];
  let online = false;
  let paired = false;
  let closed = false;
  let departed = '';
  let retry: number | undefined;
  let confirmRound: number | undefined;
  let deadline: number | undefined;

  function render() {
    if (!closed) update({online,paired,round:self.round,opponent,left:!!departed && departed === self.peer});
  }

  function close() {
    if (closed) return;
    closed = true;
    window.clearTimeout(deadline);
    window.clearTimeout(retry);
    window.clearTimeout(confirmRound);
    // Explicitly vacate the seat before closing the socket, even on a fast
    // exit immediately after a rematch.
    async function disconnect() {
      if (online) {
        const goodbye = self.peer && channel.send({type:'broadcast',event:'leave',payload:{id}});
        await Promise.allSettled([goodbye,channel.untrack()]);
      }
      await client.removeChannel(channel);
    }
    void disconnect().finally(() => client.realtime.disconnect());
  }

  function reject(message: string) {
    if (closed) return;
    close();
    fail(message);
  }

  // Presence is for membership only. Rapid turns and rematches use broadcasts
  // so they don't repeatedly remove and re-add a seat to the presence list.
  async function publish() {
    window.clearTimeout(retry);
    if (closed || !online) return;
    const status = await channel.send({type:'broadcast',event:'board',payload:{...self}}).catch(() => 'error');
    if (status !== 'ok' && !closed && online) retry = window.setTimeout(publish,1500);
  }

  // A successful broadcast only confirms server receipt. Wait for the other seat
  // to echo the round before considering a start or rematch delivered.
  function checkRound(delay = 2000) {
    window.clearTimeout(confirmRound);
    confirmRound = window.setTimeout(() => {
      if (closed || !online || !paired) return;
      void publish();
      checkRound(Math.min(delay * 2,15000));
    },delay);
  }

  function sync(membership = false) {
    if (!online || closed) return;
    const others = Object.values(channel.presenceState<Seat>()).flat().filter(isSeat)
      .filter(s => s.id !== id && s.id !== departed)
      .map(s => snapshots.get(s.id) ?? s);
    const before = self.peer;
    const previous = self.round;
    let other: Seat | undefined;
    if (host) {
      // Reserve exactly one guest. Once a game begins, never give that seat away.
      other = others.find(s => !s.host && s.id === self.peer);
      if (!other && !self.round) {
        other = others.find(s => !s.host && s.peer === id) ?? others.find(s => !s.host && !s.peer);
        self.peer = other?.id ?? '';
      }
    } else {
      other = others.find(s => s.host && (!self.peer || s.id === self.peer));
      if (other?.peer && other.peer !== id) return reject('This party is full. Try another code.');
      if (other?.peer === id) {
        self.peer = other.id;
        if (other.round && other.round !== self.round) {
          self.round = other.round;
          self.rows = [];
          opponent = [];
        }
      }
    }
    const wasPaired = paired;
    paired = !!other && other.peer === id && self.peer === other.id;
    if (paired && other && other.round === self.round && other.rows.length >= opponent.length) {
      opponent = other.rows;
    }
    if (host && self.round) {
      if (!paired || other?.round === self.round) window.clearTimeout(confirmRound);
      else if (!wasPaired) checkRound();
    }
    if (paired || host) window.clearTimeout(deadline);
    else if (wasPaired && !self.round) {
      deadline = window.setTimeout(() => reject('The host left the party. Ask for a new code.'),10000);
    }
    if (before !== self.peer || previous !== self.round || (membership && others.length)) void publish();
    render();
  }

  deadline = window.setTimeout(() => reject('Couldn’t connect. Check your connection and try again.'),12000);
  channel.on('broadcast',{event:'leave'},({payload}) => {
    if (!self.peer || self.peer !== payload?.id) return;
    if (!host && !self.round) return reject('The host left the party. Ask for a new code.');
    departed = self.peer;
    sync();
  });
  channel.on('broadcast',{event:'board'},({payload}) => {
    if (closed || !isSeat(payload) || payload.host === host || payload.id === id) return;
    if (self.peer && payload.id !== self.peer) return;
    snapshots.set(payload.id,payload);
    sync();
  });
  channel.on('presence',{event:'sync'},() => sync(true)).subscribe(status => {
    if (closed) return;
    online = status === 'SUBSCRIBED';
    if (online) {
      window.clearTimeout(deadline);
      if (!host && !self.round) {
        deadline = window.setTimeout(() => reject('Party not found. Check the code and try again.'),6500);
      }
      void channel.track({...self}).then(status => {
        if (status !== 'ok' && !closed && online) reject('Unable to join. Try again in a moment.');
      });
      sync(true);
    } else {
      paired = false;
      render();
    }
  });

  return {
    close,
    start() {
      if (!host || !paired || !online) return;
      if (self.round && (result(self.rows) === null || result(opponent) === null)) return;
      self.round = newRound(self.round);
      self.rows = [];
      opponent = [];
      render();
      void publish();
      checkRound();
    },
    submit(round: string, rows: string[]) {
      if (round !== self.round || rows.length <= self.rows.length) return;
      self.rows = rows;
      void publish();
    },
  };
}
