import { redirect } from 'next/navigation';
import { normalizeCountryCode } from '@/lib/compliance';
import { DEMO_EVENTS, DEMO_TICKETS } from '@/lib/demo-data';
import { hydrateGuardianPassesForTickets } from '@/lib/events-data';
import { createServerSupabase, isServerSupabaseConfigured } from '@/lib/supabase/server';
import type { TicketRecord } from '@/lib/types';
import {
  CheckinScannerClient,
  type ScannerEventOption,
} from '@/components/dashboard/CheckinScannerClient';

export const dynamic = 'force-dynamic';

export default async function DoorScannerPage() {
  if (!isServerSupabaseConfigured()) {
    const demoEvents: ScannerEventOption[] = DEMO_EVENTS.map((e) => ({
      id: e.id,
      title: e.title,
      event_date: e.event_date,
      min_age: e.min_age,
      country_code: e.country_code,
      age_policy_code: e.age_policy_code,
      curfew_time: e.curfew_time,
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
    .select('id, title, event_date, min_age, country_code, age_policy_code, curfew_time')
    .eq('organizer_id', user.id)
    .order('event_date', { ascending: true });

  const events: ScannerEventOption[] = ((eventRows as Record<string, unknown>[]) || []).map(
    (row) => ({
      id: String(row.id),
      title: String(row.title),
      event_date: String(row.event_date),
      min_age: typeof row.min_age === 'number' ? row.min_age : 18,
      country_code: normalizeCountryCode(row.country_code as string),
      age_policy_code: (row.age_policy_code as string) || undefined,
      curfew_time: (row.curfew_time as string | null) ?? null,
    })
  );

  const eventIds = events.map((e) => e.id);
  let tickets: TicketRecord[] = [];

  if (eventIds.length > 0) {
    const { data: rows } = await supabase
      .from('tickets')
      .select('*, ticket_tiers(name)')
      .in('event_id', eventIds)
      .order('created_at', { ascending: false });

    const rawRows = (rows as Record<string, unknown>[]) || [];
    const gpMap = await hydrateGuardianPassesForTickets(rawRows);

    tickets = rawRows.map((row) => ({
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
