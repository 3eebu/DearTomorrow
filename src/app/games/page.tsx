import type { Metadata } from 'next';
import Link from 'next/link';
import { InformationShell } from '@/components/information-shell';
import { KeepsakeSketch } from '@/components/keepsake-sketch';
import { games } from '@/lib/games';
import { Leaderboards } from './leaderboards';
import { portraits } from './watermelon/fruit-art';
import '../story-pages.css';
import './games.css';

export const metadata: Metadata = {
  title: "Hadu's Arcade — Dear Tomorrow",
  description: 'A place for games you can play solo or together. Explore the leaderboards.',
};

export default function GamesPage() {
  return <InformationShell className="dt-games">
    <div className="dg-page">
      <section aria-labelledby="games-title" className="dg-library">
        <div>
          <h1 id="games-title">Hadu&apos;s Arcade</h1>
          <p>For a quiet moment alone or a little friendly competition together.</p>
        </div>
        <KeepsakeSketch kind="games"/>
        {games.length ? <ul aria-label="Game library">
          {games.map(game => <li key={game.id}>
            <Link href={game.href}>
              {game.id==='watermelon' && <span aria-hidden="true" className="dg-fruit"
                style={{backgroundImage:'url("'+portraits.at(-1)+'")'}}/>}
              <span><strong>{game.name}</strong><small>{game.modes.join(' · ')}</small></span>
              <span className="dg-play">Play <span aria-hidden="true">→</span></span>
            </Link>
          </li>)}
        </ul> : <p className="dg-soon">The first game is coming soon.</p>}
      </section>
      <Leaderboards/>
    </div>
  </InformationShell>;
}
