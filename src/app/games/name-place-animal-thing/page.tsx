import Link from 'next/link';
import { Game } from './game';
import './categories.css';

export const metadata = {
  title: "Name Place Animal Thing — Hadu's Arcade",
  description: 'One letter, a page of categories and a race against the clock. Play solo or with up to seven friends.',
};

export default function CategoriesPage() {
  return <main className="np">
    <Link className="np-back" href="/games">← Hadu&apos;s Arcade</Link>
    <Game/>
  </main>;
}
