import type { Metadata } from 'next';
import Link from 'next/link';
import { Match } from './match';
import './word.css';

export const metadata: Metadata = {
  title: "Wordle Together — Hadu's Arcade",
  description: 'Two players, one shared five-letter word. Pass the device or join a live party with a code.',
};

export default function WordPage() {
  return <main className="wt">
    <Link className="wt-back" href="/games">← Hadu&apos;s Arcade</Link>
    <Match/>
  </main>;
}
