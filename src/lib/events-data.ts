import { getAgePolicy, normalizeCountryCode } from './compliance';
import { DEMO_EVENTS, DEMO_TICKETS } from './demo-data';
import { createAdminSupabase, createServerSupabase, isServerSupabaseConfigured } from './supabase/server';
import type { EventDrop, GuardianPassRecord, TicketRecord } from './types';

function normalizeEventRow(ev: Partial<EventDrop> & Record<string, unknown>): EventDrop {
  const countryCode = normalizeCountryCode(
    (ev.country_code as string) || (ev.country as string) || 'DE'
  );
  const policy = getAgePolicy(
    countryCode,
    (ev.age_policy_code as string) || null,
    typeof ev.min_age === 'number' ? ev.min_age : 18
  );
  return {
    ...(ev as EventDrop),
    country_code: countryCode,
    age_policy_code: (ev.age_policy_code as string) || policy.code,
    guardian_pass_enabled:
      typeof ev.guardian_pass_enabled === 'boolean'
        ? ev.guardian_pass_enabled
        : policy.allowMinorWithGuardian,
    max_minors_per_adult:
      typeof ev.max_minors_per_adult === 'number' && ev.max_minors_per_adult >= 1
        ? ev.max_minors_per_adult
        : 1,
    curfew_time: (ev.curfew_time as string | null) ?? policy.curfewTime,
    refund_policy_summary: (ev.refund_policy_summary as string | null) ?? null,
    pass_fees_to_buyer:
      typeof ev.pass_fees_to_buyer === 'boolean' ? ev.pass_fees_to_buyer : true,
    min_age: typeof ev.min_age === 'number' ? ev.min_age : policy.minAge,
    ticket_tiers: [...((ev.ticket_tiers as EventDrop['ticket_tiers']) || [])].sort(
      (a, b) => a.sort_order - b.sort_order
    ),
  };
}

function mapGuardianPassRow(
  raw: Record<string, unknown> | null | undefined,
  companionTicket?: { status?: string | null; checked_in_at?: string | null } | null
): GuardianPassRecord | null {
  if (!raw || !raw.id) return null;
  return {
    id: String(raw.id),
    ticket_id: String(raw.ticket_id),
    event_id: String(raw.event_id),
    country_code: normalizeCountryCode(raw.country_code as string),
    minor_full_name: String(raw.minor_full_name),
    minor_dob: String(raw.minor_dob),
    minor_address: String(raw.minor_address),
    parent_full_name: String(raw.parent_full_name),
    parent_phone: String(raw.parent_phone),
    parent_email: (raw.parent_email as string) || null,
    parent_address: String(raw.parent_address),
    parent_confirmation_token: (raw.parent_confirmation_token as string) || null,
    parent_confirmed_at: (raw.parent_confirmed_at as string) || null,
    companion_full_name: String(raw.companion_full_name),
    companion_dob: String(raw.companion_dob),
    companion_email: (raw.companion_email as string) || null,
    companion_ticket_id: (raw.companion_ticket_id as string) || null,
    companion_ticket_code: (raw.companion_ticket_code as string) || null,
    companion_ticket_status:
      (companionTicket?.status as GuardianPassRecord['companion_ticket_status']) || null,
    companion_checked_in_at: (companionTicket?.checked_in_at as string) || null,
    status: (raw.status as GuardianPassRecord['status']) || 'pending_parent',
    created_at: String(raw.created_at),
    updated_at: String(raw.updated_at),
  };
}

function mapTicketRow(
  row: Record<string, unknown>,
  guardianPass?: GuardianPassRecord | null
): TicketRecord {
  const ev = row.events as Record<string, unknown> | null;
  const tier = row.ticket_tiers as Record<string, string> | null;
  const countryCode = normalizeCountryCode(
    (ev?.country_code as string) || (ev?.country as string) || 'DE'
  );
  const policy = getAgePolicy(
    countryCode,
    (ev?.age_policy_code as string) || null,
    typeof ev?.min_age === 'number' ? ev.min_age : 18
  );

  return {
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
    tier_name: tier?.name || 'General Pass',
    event_title: (ev?.title as string) || 'Lemon Event',
    event_date: (ev?.event_date as string) || new Date().toISOString(),
    event_min_age: typeof ev?.min_age === 'number' ? ev.min_age : policy.minAge,
    event_country_code: countryCode,
    event_age_policy_code: (ev?.age_policy_code as string) || policy.code,
    event_curfew_time: (ev?.curfew_time as string | null) ?? policy.curfewTime,
    event_guardian_pass_enabled:
      typeof ev?.guardian_pass_enabled === 'boolean'
        ? ev.guardian_pass_enabled
        : policy.allowMinorWithGuardian,
    event_max_minors_per_adult:
      typeof ev?.max_minors_per_adult === 'number' ? ev.max_minors_per_adult : 1,
    venue_name: (ev?.venue_name as string) || 'TBA',
    city: (ev?.city as string) || 'International',
    guardian_pass: guardianPass ?? null,
  };
}

export async function hydrateGuardianPassesForTickets(
  ticketRows: Record<string, unknown>[]
): Promise<Map<string, GuardianPassRecord>> {
  const result = new Map<string, GuardianPassRecord>();
  const admin = createAdminSupabase();
  if (!admin || ticketRows.length === 0) return result;

  const ticketIds = ticketRows.map((r) => String(r.id));
  const { data: gpRows } = await admin
    .from('guardian_passes')
    .select('*')
    .in('ticket_id', ticketIds);

  if (!gpRows || gpRows.length === 0) return result;

  const companionIds = gpRows
    .map((g) => g.companion_ticket_id as string | null)
    .filter((id): id is string => Boolean(id));

  const companionMap = new Map<string, { status: string; checked_in_at: string | null }>();
  if (companionIds.length > 0) {
    const { data: compRows } = await admin
      .from('tickets')
      .select('id, status, checked_in_at')
      .in('id', companionIds);
    for (const c of compRows || []) {
      companionMap.set(String(c.id), {
        status: String(c.status),
        checked_in_at: (c.checked_in_at as string) || null,
      });
    }
  }

  for (const gp of gpRows as Record<string, unknown>[]) {
    const compId = gp.companion_ticket_id ? String(gp.companion_ticket_id) : null;
    const mapped = mapGuardianPassRow(gp, compId ? companionMap.get(compId) : null);
    if (mapped) {
      result.set(mapped.ticket_id, mapped);
    }
  }

  return result;
}

export async function getPublishedEvents(): Promise<{
  events: EventDrop[];
  isDemo: boolean;
}> {
  if (!isServerSupabaseConfigured()) {
    return { events: DEMO_EVENTS, isDemo: true };
  }

  try {
    const supabase = await createServerSupabase();
    if (!supabase) return { events: [], isDemo: false };

    const { data, error } = await supabase
      .from('events')
      .select('*, ticket_tiers(*)')
      .in('status', ['published', 'sold_out'])
      .order('event_date', { ascending: true });

    if (error) {
      return { events: [], isDemo: false };
    }

    const normalized = ((data as Record<string, unknown>[]) || []).map((ev) =>
      normalizeEventRow(ev)
    );

    return { events: normalized, isDemo: false };
  } catch {
    return { events: [], isDemo: false };
  }
}

export async function getEventBySlug(slug: string): Promise<{
  event: EventDrop | null;
  isDemo: boolean;
}> {
  if (isServerSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabase();
      if (supabase) {
        const { data } = await supabase
          .from('events')
          .select('*, ticket_tiers(*)')
          .eq('slug', slug)
          .single();

        if (data) {
          return {
            event: normalizeEventRow(data as Record<string, unknown>),
            isDemo: false,
          };
        }
      }
    } catch {
      // Fall through only when unconfigured
    }
    return { event: null, isDemo: false };
  }

  const demoMatch = DEMO_EVENTS.find((ev) => ev.slug === slug) || null;
  return { event: demoMatch, isDemo: true };
}

export async function getTicketsByOrderId(orderId: string): Promise<TicketRecord[]> {
  const admin = createAdminSupabase();
  if (!admin) return [];

  const { data } = await admin
    .from('tickets')
    .select(
      '*, events(title, event_date, min_age, venue_name, city, country, country_code, age_policy_code, curfew_time, guardian_pass_enabled, max_minors_per_adult), ticket_tiers(name)'
    )
    .eq('order_id', orderId)
    .order('created_at', { ascending: true });

  const rows = (data as Record<string, unknown>[]) || [];
  const gpMap = await hydrateGuardianPassesForTickets(rows);
  return rows.map((r) => mapTicketRow(r, gpMap.get(String(r.id)) || null));
}

export async function getTicketByCode(code: string): Promise<{
  ticket: TicketRecord | null;
  isDemo: boolean;
}> {
  const admin = createAdminSupabase();
  if (admin) {
    try {
      const { data } = await admin
        .from('tickets')
        .select(
          '*, events(title, event_date, min_age, venue_name, city, country, country_code, age_policy_code, curfew_time, guardian_pass_enabled, max_minors_per_adult), ticket_tiers(name)'
        )
        .eq('ticket_code', code.toUpperCase())
        .single();

      if (data) {
        const row = data as Record<string, unknown>;
        const gpMap = await hydrateGuardianPassesForTickets([row]);
        return {
          ticket: mapTicketRow(row, gpMap.get(String(row.id)) || null),
          isDemo: false,
        };
      }
    } catch {
      // Not found
    }
    if (isServerSupabaseConfigured()) {
      return { ticket: null, isDemo: false };
    }
  }

  const demo = DEMO_TICKETS.find(
    (t) => t.ticket_code.toUpperCase() === code.toUpperCase()
  );
  if (demo) return { ticket: demo, isDemo: true };

  if (code.toUpperCase().startsWith('LMG-')) {
    const fallbackEvent = DEMO_EVENTS[0];
    return {
      ticket: {
        id: `demo-${code}`,
        order_id: 'demo-order',
        event_id: fallbackEvent.id,
        tier_id: fallbackEvent.ticket_tiers[0].id,
        ticket_code: code.toUpperCase(),
        attendee_name: 'VIP Guest',
        attendee_email: 'guest@lemonmusicgroup.com',
        attendee_dob: '2009-05-14',
        is_minor_ticket: true,
        requires_guardian_pass: true,
        status: 'valid',
        checked_in_at: null,
        created_at: new Date().toISOString(),
        tier_name: fallbackEvent.ticket_tiers[0].name,
        event_title: fallbackEvent.title,
        event_date: fallbackEvent.event_date,
        event_min_age: fallbackEvent.min_age,
        event_country_code: fallbackEvent.country_code,
        event_age_policy_code: fallbackEvent.age_policy_code,
        event_curfew_time: fallbackEvent.curfew_time,
        event_guardian_pass_enabled: fallbackEvent.guardian_pass_enabled,
        event_max_minors_per_adult: fallbackEvent.max_minors_per_adult,
        venue_name: fallbackEvent.venue_name,
        city: fallbackEvent.city,
        guardian_pass: null,
      },
      isDemo: true,
    };
  }

  return { ticket: null, isDemo: true };
}
