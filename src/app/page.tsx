import HomeStudio from '@/components/home-studio';
import { HomeOpening } from '@/components/home-opening/home-opening';
import './home-studio.css';

export default function HomePage() {
  return <HomeStudio><HomeOpening /></HomeStudio>;
}
