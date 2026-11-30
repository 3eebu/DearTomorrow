import {notFound} from 'next/navigation';
import {Atelier} from '@/components/living-world/l2/atelier';

export const metadata={title:'Sunset reading nook · Dear Tomorrow'};
export default function Reconstruction(){
  if(process.env.NODE_ENV!=='development')notFound();
  return <Atelier/>;
}
