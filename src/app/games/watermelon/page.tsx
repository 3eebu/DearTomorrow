import type { Metadata } from 'next';
import { WatermelonGame } from './watermelon-game';
import './watermelon.css';

export const metadata: Metadata = {
  title: "Watermelon Game — Hadu's Arcade",
  description: 'Drop fruit in the orchard basket, match pairs and grow a watermelon. Play solo or take turns together.',
};

export default function WatermelonPage() {
  return <WatermelonGame/>;
}
