import { notFound, redirect } from 'next/navigation';
import { DEMO_EVENTS, DEMO_TICKETS } from '@/lib/demo-data';
import { createServerSupabase, isServerSupabaseConfigured } from '@/lib/supabase/server';
import type { TicketRecord } from '@/lib/types';
import { CheckinScannerClient } from '@/components/dashboard/CheckinScannerClient';

export const dynamic = 'force-dynamic';

export default async function CheckinPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;

  if (!isServerSupabaseConfigured()) {
    const demoEvent = DEMO_EVENTS.find((e) => e.id === eventId) || DEMO_EVENTS[0];
    const demoTickets = DEMO_TICKETS.filter((t) => t.event_id === demoEvent.id);
    return (
      <CheckinScannerClient
        eventId={demoEvent.id}
        eventTitle={demoEvent.title}
        initialTickets={demoTickets.length > 0 ? demoTickets : DEMO_TICKETS}
        isDemo
      />
    );
  }

  const supabase = await createServerSupabase();
  if (!supabase) redirect('/auth');

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/auth');

  const { data: ev } = await supabase
    .from('events')
    .select('id, title, organizer_id')
    .eq('id', eventId)
    .single();

  if (!ev || ev.organizer_id !== user.id) {
    notFound();
  }

  const { data: rows } = await supabase
    .from('tickets')
    .select('*, ticket_tiers(name)')
    .eq('event_id', eventId)
    .order('created_at', { ascending: false });

  const tickets: TicketRecord[] = ((rows as Record<string, unknown>[]) || []).map((row) => ({
    id: String(row.id),
    order_id: String(row.order_id),
    event_id: String(row.event_id),
    tier_id: String(row.tier_id),
    ticket_code: String(row.ticket_code),
    attendee_name: String(row.attendee_name),
    attendee_email: String(row.attendee_email),
    status: row.status as TicketRecord['status'],
    checked_in_at: (row.checked_in_at as string) || null,
    created_at: String(row.created_at),
    tier_name: (row.ticket_tiers as { name?: string } | null)?.name || 'Pass',
  }));

  return (
    <CheckinScannerClient
      eventId={ev.id}
      eventTitle={ev.title}
      initialTickets={tickets}
      isDemo={false}
    />
  );
}
