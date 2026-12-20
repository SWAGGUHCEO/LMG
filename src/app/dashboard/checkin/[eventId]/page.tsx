import { notFound, redirect } from 'next/navigation';
import { normalizeCountryCode } from '@/lib/compliance';
import { DEMO_EVENTS, DEMO_TICKETS } from '@/lib/demo-data';
import { hydrateGuardianPassesForTickets } from '@/lib/events-data';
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
        events={[
          {
            id: demoEvent.id,
            title: demoEvent.title,
            event_date: demoEvent.event_date,
            min_age: demoEvent.min_age,
            country_code: demoEvent.country_code,
            age_policy_code: demoEvent.age_policy_code,
            curfew_time: demoEvent.curfew_time,
          },
        ]}
        initialEventId={demoEvent.id}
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
  if (!user) redirect(`/auth?next=/dashboard/checkin/${eventId}`);

  const { data: ev } = await supabase
    .from('events')
    .select(
      'id, title, organizer_id, event_date, min_age, country_code, age_policy_code, curfew_time'
    )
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

  const rawRows = (rows as Record<string, unknown>[]) || [];
  const gpMap = await hydrateGuardianPassesForTickets(rawRows);

  const tickets: TicketRecord[] = rawRows.map((row) => ({
    id: String(row.id),
    order_id: String(row.order_id),
    event_id: String(row.event_id),
    tier_id: String(row.tier_id),
    ticket_code: String(row.ticket_code),
    attendee_name: String(row.attendee_name),
    attendee_email: String(row.attendee_email),
    attendee_dob: (row.attendee_dob as string) || null,
    is_minor_ticket: Boolean(row.is_minor_ticket),
    requires_guardian_pass: Boolean(row.requires_guardian_pass),
    status: row.status as TicketRecord['status'],
    checked_in_at: (row.checked_in_at as string) || null,
    created_at: String(row.created_at),
    tier_name: (row.ticket_tiers as { name?: string } | null)?.name || 'Pass',
    guardian_pass: gpMap.get(String(row.id)) || null,
  }));

  return (
    <CheckinScannerClient
      events={[
        {
          id: ev.id,
          title: ev.title,
          event_date: ev.event_date,
          min_age: typeof ev.min_age === 'number' ? ev.min_age : 18,
          country_code: normalizeCountryCode(ev.country_code),
          age_policy_code: ev.age_policy_code || undefined,
          curfew_time: ev.curfew_time || null,
        },
      ]}
      initialEventId={ev.id}
      initialTickets={tickets}
      isDemo={false}
    />
  );
}
