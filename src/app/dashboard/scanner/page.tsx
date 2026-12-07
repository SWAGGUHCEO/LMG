import { redirect } from 'next/navigation';
import { DEMO_EVENTS, DEMO_TICKETS } from '@/lib/demo-data';
import { createServerSupabase, isServerSupabaseConfigured } from '@/lib/supabase/server';
import type { TicketRecord } from '@/lib/types';
import { CheckinScannerClient, type ScannerEventOption } from '@/components/dashboard/CheckinScannerClient';

export const dynamic = 'force-dynamic';

export default async function DoorScannerPage() {
  if (!isServerSupabaseConfigured()) {
    const demoEvents: ScannerEventOption[] = DEMO_EVENTS.map((e) => ({
      id: e.id,
      title: e.title,
      event_date: e.event_date,
      min_age: e.min_age,
    }));
    return (
      <CheckinScannerClient
        events={demoEvents}
        initialEventId={demoEvents[0]?.id || ''}
        initialTickets={DEMO_TICKETS}
        isDemo
      />
    );
  }

  const supabase = await createServerSupabase();
  if (!supabase) redirect('/auth?next=/dashboard/scanner');

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/auth?next=/dashboard/scanner');

  const { data: eventRows } = await supabase
    .from('events')
    .select('id, title, event_date, min_age')
    .eq('organizer_id', user.id)
    .order('event_date', { ascending: true });

  const events: ScannerEventOption[] = ((eventRows as Record<string, unknown>[]) || []).map((row) => ({
    id: String(row.id),
    title: String(row.title),
    event_date: String(row.event_date),
    min_age: typeof row.min_age === 'number' ? row.min_age : 0,
  }));

  const eventIds = events.map((e) => e.id);
  let tickets: TicketRecord[] = [];

  if (eventIds.length > 0) {
    const { data: rows } = await supabase
      .from('tickets')
      .select('*, ticket_tiers(name)')
      .in('event_id', eventIds)
      .order('created_at', { ascending: false });

    tickets = ((rows as Record<string, unknown>[]) || []).map((row) => ({
      id: String(row.id),
      order_id: String(row.order_id),
      event_id: String(row.event_id),
      tier_id: String(row.tier_id),
      ticket_code: String(row.ticket_code),
      attendee_name: String(row.attendee_name),
      attendee_email: String(row.attendee_email),
      attendee_dob: (row.attendee_dob as string) || null,
      status: row.status as TicketRecord['status'],
      checked_in_at: (row.checked_in_at as string) || null,
      created_at: String(row.created_at),
      tier_name: (row.ticket_tiers as { name?: string } | null)?.name || 'Pass',
    }));
  }

  return (
    <CheckinScannerClient
      events={events}
      initialEventId={events[0]?.id || ''}
      initialTickets={tickets}
      isDemo={false}
    />
  );
}
