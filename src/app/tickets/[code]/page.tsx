import { notFound } from 'next/navigation';
import { getEventBySlug, getTicketByCode } from '@/lib/events-data';
import { generateQrDataUrl } from '@/lib/qrcode';
import { createAdminSupabase } from '@/lib/supabase/server';
import { TicketPassView } from '@/components/tickets/TicketPassView';

export const dynamic = 'force-dynamic';

export default async function TicketPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ session_id?: string; name?: string; tier?: string; event?: string }>;
}) {
  const { code } = await params;
  const query = await searchParams;

  let resolvedCode = code;

  // Support Stripe Checkout success_url redirecting to /tickets/confirmed?session_id=cs_...
  if (code === 'confirmed' && query.session_id) {
    const admin = createAdminSupabase();
    if (admin) {
      const { data: order } = await admin
        .from('orders')
        .select('id')
        .eq('stripe_checkout_session_id', query.session_id)
        .single();

      if (order) {
        const { data: ticketRow } = await admin
          .from('tickets')
          .select('ticket_code')
          .eq('order_id', order.id)
          .limit(1)
          .single();

        if (ticketRow?.ticket_code) {
          resolvedCode = ticketRow.ticket_code;
        }
      }
    }
  }

  const { ticket, isDemo } = await getTicketByCode(resolvedCode);
  if (!ticket) {
    notFound();
  }

  // Enrich dynamically generated demo passes with query details when in preview mode
  let displayTicket = ticket;
  if (isDemo && (query.name || query.tier || query.event)) {
    const matchedEvent = query.event ? (await getEventBySlug(query.event)).event : null;
    displayTicket = {
      ...ticket,
      attendee_name: query.name || ticket.attendee_name,
      tier_name: query.tier || ticket.tier_name,
      event_title: matchedEvent?.title || ticket.event_title,
      event_date: matchedEvent?.event_date || ticket.event_date,
      venue_name: matchedEvent?.venue_name || ticket.venue_name,
      city: matchedEvent?.city || ticket.city,
    };
  }

  const qrDataUrl = await generateQrDataUrl(displayTicket.ticket_code);

  return <TicketPassView ticket={displayTicket} qrDataUrl={qrDataUrl} isDemo={isDemo} />;
}
