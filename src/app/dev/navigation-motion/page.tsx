import {notFound} from 'next/navigation';
import {NavigationMotionStudy} from './study';

export const dynamic = 'force-dynamic';
export const metadata = {title: 'Navigation motion study — Dear Tomorrow'};

export default function Page() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return <NavigationMotionStudy />;
}
