import type { Metadata } from 'next';
import { InformationShell } from '@/components/information-shell';
import { ArcadeLibrary } from './arcade-library';
import { ArcadeLogo } from './arcade-art';
import '../story-pages.css';
import './games.css';

export const metadata: Metadata = {
  title: "Hadu's Arcade — Dear Tomorrow",
  description: 'A place for games you can play solo or together. Explore the leaderboards.',
};

export default function GamesPage() {
  return <InformationShell className="dt-games">
    <div className="dg-page">
      <h1><span className="dg-announcement">Hadu&apos;s Arcade</span><ArcadeLogo/></h1>
      <ArcadeLibrary/>
    </div>
  </InformationShell>;
}
