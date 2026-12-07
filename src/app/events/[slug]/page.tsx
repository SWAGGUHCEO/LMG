import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getEventBySlug } from '@/lib/events-data';
import { EventDropClient } from '@/components/events/EventDropClient';
import { EcosystemFooter } from '@/components/home/EcosystemFooter';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { event } = await getEventBySlug(slug);
  if (!event) {
    return { title: 'Event Drop Not Found' };
  }

  return {
    title: `${event.title} — ${event.city}`,
    description:
      event.subtitle ||
      event.description.slice(0, 155) ||
      `Secure tickets for ${event.title} via Lemon Music Group.`,
    openGraph: {
      title: `${event.title} // Lemon Live Drop`,
      description: `${event.venue_name}, ${event.city} — Official Neo-Arcade QR Tickets.`,
      images: event.cover_image_url ? [event.cover_image_url] : undefined,
    },
  };
}

export default async function EventDropPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { event, isDemo } = await getEventBySlug(slug);

  if (!event) {
    notFound();
  }

  return (
    <>
      <EventDropClient event={event} isDemo={isDemo} />
      <EcosystemFooter />
    </>
  );
}
