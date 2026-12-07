import { getPublishedEvents } from '@/lib/events-data';
import { HomeClientShell } from '@/components/home/HomeClientShell';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { events, isDemo } = await getPublishedEvents();
  return <HomeClientShell events={events} isDemo={isDemo} />;
}
