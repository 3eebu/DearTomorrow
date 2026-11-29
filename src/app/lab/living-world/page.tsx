import {notFound} from 'next/navigation';
import {RoomStudy} from '@/components/living-world/room-study';

export const metadata = {title:'The reading nook · Dear Tomorrow'};

export default function LivingWorldStudy() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return <RoomStudy/>;
}
