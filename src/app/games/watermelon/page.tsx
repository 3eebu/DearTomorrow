import type { Metadata } from 'next';
import { WatermelonGame } from './watermelon-game';
import './watermelon.css';

export const metadata: Metadata = {
  title: "Watermelon Game — Hadu's Arcade",
  description: 'Drop fruit, match pairs and grow a watermelon. Play solo or take turns together.',
};

type Props = {searchParams: Promise<{mode?: string | string[]}>};

export default async function WatermelonPage({searchParams}: Props) {
  return <WatermelonGame initialTogether={(await searchParams).mode === 'together'}/>;
}
