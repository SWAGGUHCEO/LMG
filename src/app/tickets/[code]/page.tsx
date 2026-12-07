import { notFound } from 'next/navigation';
import { isEmailConfigured } from '@/lib/email';
import { getEventBySlug, getTicketByCode, getTicketsByOrderId } from '@/lib/events-data';
import { fulfillCheckoutSession } from '@/lib/fulfillment';
import { generateQrDataUrl } from '@/lib/qrcode';
import { getStripe } from '@/lib/stripe';
import { createAdminSupabase } from '@/lib/supabase/server';
import type { TicketRecord } from '@/lib/types';
import { getWalletCapabilities } from '@/lib/wallet';
import { TicketPassView } from '@/components/tickets/TicketPassView';

export const dynamic = 'force-dynamic';

export default async function TicketPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{
    session_id?: string;
    order_id?: string;
    name?: string;
    tier?: string;
    event?: string;
  }>;
}) {
  const { code } = await params;
  const query = await searchParams;

  let orderTickets: TicketRecord[] = [];
  let isDemo = false;

  // Handle direct post-payment redirect from Stripe Checkout (/tickets/confirmed?session_id=cs_...)
  if (code === 'confirmed' && query.session_id) {
    const admin = createAdminSupabase();
    const stripe = getStripe();

    if (admin) {
      let orderId: string | null = null;

      const { data: existingOrder } = await admin
        .from('orders')
        .select('id, status')
        .eq('stripe_checkout_session_id', query.session_id)
        .single();

      if (existingOrder?.status === 'paid') {
        orderId = existingOrder.id;
      } else if (stripe) {
        // Verify Stripe Checkout Session directly on server so buyer never hits webhook lag
        try {
          const session = await stripe.checkout.sessions.retrieve(query.session_id);
          if (session.payment_status === 'paid') {
            const fulfilled = await fulfillCheckoutSession(session);
            orderId = fulfilled.orderId;
          }
        } catch {
          // Ignore invalid session_id
        }
      }

      if (orderId) {
        orderTickets = await getTicketsByOrderId(orderId);
      }
    }
  }

  if (orderTickets.length === 0) {
    const result = await getTicketByCode(code);
    if (!result.ticket) {
      notFound();
    }
    isDemo = result.isDemo;

    let displayTicket = result.ticket;
    if (isDemo && (query.name || query.tier || query.event)) {
      const matchedEvent = query.event ? (await getEventBySlug(query.event)).event : null;
      displayTicket = {
        ...result.ticket,
        attendee_name: query.name || result.ticket.attendee_name,
        tier_name: query.tier || result.ticket.tier_name,
        event_title: matchedEvent?.title || result.ticket.event_title,
        event_date: matchedEvent?.event_date || result.ticket.event_date,
        venue_name: matchedEvent?.venue_name || result.ticket.venue_name,
        city: matchedEvent?.city || result.ticket.city,
      };
    }

    if (!isDemo && query.order_id && result.ticket.order_id === query.order_id) {
      const siblingTickets = await getTicketsByOrderId(result.ticket.order_id);
      orderTickets = siblingTickets.length > 0 ? siblingTickets : [displayTicket];
    } else {
      orderTickets = [displayTicket];
    }
  }

  const passes = await Promise.all(
    orderTickets.map(async (ticket) => ({
      ticket,
      qrDataUrl: await generateQrDataUrl(ticket.ticket_code),
    }))
  );

  const wallet = getWalletCapabilities();

  return (
    <TicketPassView
      passes={passes}
      isDemo={isDemo}
      capabilities={{
        appleWallet: wallet.apple,
        googleWallet: wallet.google,
        emailEnabled: isEmailConfigured(),
      }}
    />
  );
}
