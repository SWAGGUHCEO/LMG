import { DEMO_EVENTS, DEMO_TICKETS } from './demo-data';
import { createAdminSupabase, createServerSupabase, isServerSupabaseConfigured } from './supabase/server';
import type { EventDrop, TicketRecord } from './types';

export async function getPublishedEvents(): Promise<{
  events: EventDrop[];
  isDemo: boolean;
}> {
  if (!isServerSupabaseConfigured()) {
    return { events: DEMO_EVENTS, isDemo: true };
  }

  try {
    const supabase = await createServerSupabase();
    if (!supabase) return { events: DEMO_EVENTS, isDemo: true };

    const { data, error } = await supabase
      .from('events')
      .select('*, ticket_tiers(*)')
      .in('status', ['published', 'sold_out'])
      .order('event_date', { ascending: true });

    if (error || !data || data.length === 0) {
      return { events: DEMO_EVENTS, isDemo: true };
    }

    const normalized: EventDrop[] = (data as EventDrop[]).map((ev) => ({
      ...ev,
      ticket_tiers: [...(ev.ticket_tiers || [])].sort((a, b) => a.sort_order - b.sort_order),
    }));

    return { events: normalized, isDemo: false };
  } catch {
    return { events: DEMO_EVENTS, isDemo: true };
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
              ticket_tiers: [...(ev.ticket_tiers || [])].sort(
                (a, b) => a.sort_order - b.sort_order
              ),
            },
            isDemo: false,
          };
        }
      }
    } catch {
      // Fall through to demo lookup
    }
  }

  const demoMatch = DEMO_EVENTS.find((ev) => ev.slug === slug) || null;
  return { event: demoMatch, isDemo: true };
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
        .select('*, events(title, event_date, venue_name, city), ticket_tiers(name)')
        .eq('ticket_code', code.toUpperCase())
        .single();

      if (data) {
        const row = data as Record<string, unknown>;
        const ev = row.events as Record<string, string> | null;
        const tier = row.ticket_tiers as Record<string, string> | null;
        return {
          ticket: {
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
            tier_name: tier?.name || 'General Pass',
            event_title: ev?.title || 'Lemon Event Drop',
            event_date: ev?.event_date || new Date().toISOString(),
            venue_name: ev?.venue_name || 'TBA',
            city: ev?.city || 'Global',
          },
          isDemo: false,
        };
      }
    } catch {
      // Fall back to demo ticket lookup
    }
  }

  const demo = DEMO_TICKETS.find(
    (t) => t.ticket_code.toUpperCase() === code.toUpperCase()
  );
  if (demo) return { ticket: demo, isDemo: true };

  // Support dynamically generated demo checkout ticket codes (LMG-...)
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
