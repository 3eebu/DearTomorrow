// Only released games belong here. The library and the leaderboard picker
// share this catalogue. A game supplies points in a common scoring unit.
export type Game = {
  id: string;
  name: string;
  href: `/games/${string}`;
  modes: readonly ('Solo' | 'Together')[];
};
export const games: readonly Game[] = [
  {id:'watermelon', name:'Watermelon Game', href:'/games/watermelon', modes:['Solo','Together']},
  {id:'wordle-together', name:'Wordle Together', href:'/games/wordle-together', modes:['Together']},
  {id:'name-place-animal-thing', name:'Name Place Animal Thing', href:'/games/name-place-animal-thing', modes:['Solo','Together']},
];

export type Category = 'Worldwide' | 'Regional' | 'Couples';
export type BoardGame = Pick<Game, 'id' | 'name'>;

// Use arcade aliases only. A team is eligible when both players opt into
// the same active connection. Never send private profile data to the page.
export type Player = { alias: string; region: string; team?: string };
export type Score = { alias: string; game: string; points: number };
export type Results = {
  games: readonly BoardGame[];
  players: readonly Player[];
  scores: readonly Score[];
};
export type Selection = { game: string | null; category: Category; region: string };
export type RankedEntry = { names: string[]; points: number; rank: number };

export function leaderboard(data: Results, selection: Selection): RankedEntry[] {
  const included = new Set(data.games.filter(g => selection.game === null || g.id === selection.game).map(g => g.id));
  const players = new Map(data.players.map(player => [player.alias, player]));
  const best = new Map<string, Map<string, number>>();
  for (const {alias, game, points} of data.scores) {
    if (!players.has(alias) || !included.has(game) || !Number.isSafeInteger(points) || points <= 0) continue;
    const scores = best.get(alias) ?? new Map<string, number>();
    scores.set(game, Math.max(points, scores.get(game) ?? 0));
    best.set(alias, scores);
  }

  const totals = new Map<string, number>();
  for (const [alias, scores] of best) {
    totals.set(alias, Array.from(scores.values()).reduce((sum, points) => sum + points, 0));
  }
  const rows: RankedEntry[] = [];
  if (selection.category === 'Couples') {
    const pairs = new Map<string, string[]>();
    for (const {team, alias} of players.values()) {
      if (team) pairs.set(team, [...(pairs.get(team) ?? []), alias]);
    }
    for (const names of pairs.values()) {
      if (names.length !== 2 || !names.every(name => totals.has(name))) continue;
      rows.push({names: names.sort(), points: totals.get(names[0])! + totals.get(names[1])!, rank: 0});
    }
  } else {
    for (const [alias, points] of totals) {
      if (selection.category === 'Regional' && players.get(alias)?.region !== selection.region) continue;
      rows.push({names: [alias], points, rank: 0});
    }
  }
  rows.sort((a,b) => b.points - a.points || a.names[0].localeCompare(b.names[0], 'en'));
  rows.forEach((row,i) => {
    row.rank = i && row.points === rows[i-1].points ? rows[i-1].rank : i + 1;
  });
  return rows;
}
