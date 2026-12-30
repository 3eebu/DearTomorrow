'use client';

import Link from 'next/link';
import { useState } from 'react';
import { games, type Game } from '@/lib/games';
import { Trophy, WatermelonCover, WordCover } from './arcade-art';
import { Leaderboards } from './leaderboards';
import { CategoryCover } from './name-place-animal-thing/cover';

type Mode = Game['modes'][number] | '';

function GameCard({ game, mode }: { game: Game; mode: Mode }) {
  const melon = game.id === 'watermelon';
  const label = melon ? (mode === 'Together' ? 'Take turns' : mode || 'Solo or take turns')
    : game.id === 'wordle-together' ? 'Two players' : mode === 'Solo' ? 'Solo practice' : mode === 'Together' ? '2–8 players' : 'Solo or 2–8 players';
  return <li>
    <Link href={melon && mode === 'Together' ? game.href + '?mode=together' : game.href}>
      <span className="dg-cover" aria-hidden="true">
        {melon ? <WatermelonCover/> : game.id === 'wordle-together' ? <WordCover/> : <CategoryCover/>}
      </span>
      <strong>{game.name}</strong>
      <small>{label}</small>
      <svg className="dg-arrow" aria-hidden="true" viewBox="0 0 36 36" fill="none">
        <path d="M11 18h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </Link>
  </li>;
}

export function ArcadeLibrary() {
  const [boards, setBoards] = useState(false);
  const [mode, setMode] = useState<Mode>('');
  const filtered = games.filter(game => !mode || game.modes.includes(mode));

  return <div className={games.length <= 2 ? 'dg-compact' : undefined}>
    <div className="dg-toolbar" role="group" aria-label="Arcade">
      <button type="button" aria-pressed={!boards} aria-controls="library" onClick={() => setBoards(false)}>Games</button>
      <button type="button" aria-pressed={boards} aria-controls="rankings" onClick={() => setBoards(true)}>
        <Trophy/> Leaderboards
      </button>
      {!boards && <label className="dg-filter">
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
          <path d="M2 8h20M2 16h20" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/>
          <circle cx="9" cy="8" r="3"/><circle cx="16" cy="16" r="3"/>
        </svg>
        <select aria-label="Play mode" value={mode} onChange={event => setMode(event.target.value as Mode)}>
          <option value="">All modes</option>
          <option>Solo</option>
          <option>Together</option>
        </select>
      </label>}
    </div>
    <div id="library" hidden={boards}>
      {filtered.length ? <ul className="dg-library" aria-label="Game library">
        {filtered.map(game => <GameCard key={game.id} game={game} mode={mode}/>)}
      </ul> : <p role="status">No games available for this mode yet.</p>}
    </div>
    <div id="rankings" hidden={!boards}><Leaderboards/></div>
  </div>;
}
