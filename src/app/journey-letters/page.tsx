import type { Metadata } from 'next';
import { InformationShell } from '@/components/information-shell';
import JourneyWorkspace from '@/components/journey-letters/journey-workspace';
import '../story-pages.css';
import {workspaceScope} from '@/lib/accounts/server';
import {CloudBoundary} from '@/components/accounts/cloud-boundary';
import {sourceIdPattern} from '@/lib/accounts/documents';

export const metadata: Metadata = {
  title: 'Journeys — Dear Tomorrow',
  description: 'Six little letters for the distance between goodbye and hello. Write and seal a journey in Dear Tomorrow.',
};

export default async function JourneyLettersPage({searchParams}:{searchParams:Promise<{space?:string;journey?:string}>}) {
  const {space,journey}=await searchParams;
  const scope=await workspaceScope('journeys',space);
  const initialJourney=scope&&typeof journey==='string'&&sourceIdPattern.test(journey)?journey:undefined;
  return <InformationShell><CloudBoundary key={scope?.owner??'guest'} scope={scope}>
    <JourneyWorkspace key={initialJourney} scope={scope} initialJourney={initialJourney}/>
  </CloudBoundary></InformationShell>;
}
