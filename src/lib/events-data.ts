import { DEMO_EVENTS, DEMO_TICKETS } from './demo-data';
import { createAdminSupabase, createServerSupabase, isServerSupabaseConfigured } from './supabase/server';
import type { EventDrop, TicketRecord } from './types';

function mapTicketRow(row: Record<string, unknown>): TicketRecord {
  const ev = row.events as Record<string, unknown> | null;
  const tier = row.ticket_tiers as Record<string, string> | null;
  return {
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
    tier_name: tier?.name || 'General Pass',
    event_title: (ev?.title as string) || 'Lemon Event',
    event_date: (ev?.event_date as string) || new Date().toISOString(),
    event_min_age: typeof ev?.min_age === 'number' ? ev.min_age : 0,
    venue_name: (ev?.venue_name as string) || 'TBA',
    city: (ev?.city as string) || 'International',
  };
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
      // If schema is not migrated yet, return empty cleanly rather than crashing
      return { events: [], isDemo: false };
    }

    const normalized: EventDrop[] = ((data as EventDrop[]) || []).map((ev) => ({
      ...ev,
      min_age: typeof ev.min_age === 'number' ? ev.min_age : 0,
      ticket_tiers: [...(ev.ticket_tiers || [])].sort((a, b) => a.sort_order - b.sort_order),
    }));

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
          const ev = data as EventDrop;
          return {
            event: {
              ...ev,
              min_age: typeof ev.min_age === 'number' ? ev.min_age : 0,
              ticket_tiers: [...(ev.ticket_tiers || [])].sort(
                (a, b) => a.sort_order - b.sort_order
              ),
            },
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
    .select('*, events(title, event_date, min_age, venue_name, city), ticket_tiers(name)')
    .eq('order_id', orderId)
    .order('created_at', { ascending: true });

  return ((data as Record<string, unknown>[]) || []).map(mapTicketRow);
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
        .select('*, events(title, event_date, min_age, venue_name, city), ticket_tiers(name)')
        .eq('ticket_code', code.toUpperCase())
        .single();

      if (data) {
        return {
          ticket: mapTicketRow(data as Record<string, unknown>),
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
        status: 'valid',
        checked_in_at: null,
        created_at: new Date().toISOString(),
        tier_name: fallbackEvent.ticket_tiers[0].name,
        event_title: fallbackEvent.title,
        event_date: fallbackEvent.event_date,
        venue_name: fallbackEvent.venue_name,
        city: fallbackEvent.city,
      },
      isDemo: true,
    };
  }

  return { ticket: null, isDemo: true };
}
