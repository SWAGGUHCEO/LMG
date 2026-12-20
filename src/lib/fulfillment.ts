import type Stripe from 'stripe';
import { sendTicketEmail } from './email';
import { getTicketsByOrderId } from './events-data';
import { generateTicketCode } from './qrcode';
import { createAdminSupabase } from './supabase/server';

/**
 * Idempotently fulfills a paid Stripe Checkout Session:
 * - Marks the order as paid (or creates it if missing)
 * - Atomically increments ticket_tiers.quantity_sold
 * - Deducts organizer zero-fee credits if applied
 * - Mints unique scannable LMG-XXXX-XXXX tickets
 * Safe to invoke from both the Stripe webhook AND the post-checkout confirmation page.
 */
export async function fulfillCheckoutSession(
  session: Stripe.Checkout.Session
): Promise<{ orderId: string | null; ticketCodes: string[] }> {
  const admin = createAdminSupabase();
  if (!admin) return { orderId: null, ticketCodes: [] };

  const meta = session.metadata || {};
  const eventId = meta.eventId;
  const tierId = meta.tierId;
  const quantity = Math.max(1, Number.parseInt(meta.quantity || '1', 10));
  const buyerName = meta.buyerName || session.customer_details?.name || 'Guest';
  const buyerEmail = meta.buyerEmail || session.customer_details?.email || '';
  const buyerDob = meta.buyerDob || null;
  const isMinorTicket = meta.isMinorTicket === '1';
  const requiresGuardianPass = meta.requiresGuardianPass === '1';
  const organizerId = meta.organizerId || '';
  const coveredZeroFee = Math.max(0, Number.parseInt(meta.coveredZeroFeeTickets || '0', 10));

  if (!eventId || !tierId) {
    return { orderId: null, ticketCodes: [] };
  }

  // Check if order already exists and is fulfilled
  const { data: existingOrder } = await admin
    .from('orders')
    .select('id, status')
    .eq('stripe_checkout_session_id', session.id)
    .single();

  if (existingOrder?.status === 'paid') {
    const { data: existingTickets } = await admin
      .from('tickets')
      .select('ticket_code')
      .eq('order_id', existingOrder.id)
      .order('created_at', { ascending: true });

    if (existingTickets && existingTickets.length > 0) {
      return {
        orderId: existingOrder.id,
        ticketCodes: existingTickets.map((t) => String(t.ticket_code)),
      };
    }
  }

  let orderId = existingOrder?.id as string | undefined;

  if (orderId) {
    // Atomic claim: only transition pending -> paid once across concurrent webhook + redirect
    const { data: claimed } = await admin
      .from('orders')
      .update({
        status: 'paid',
        stripe_payment_intent_id:
          typeof session.payment_intent === 'string' ? session.payment_intent : null,
      })
      .eq('id', orderId)
      .neq('status', 'paid')
      .select('id')
      .single();

    if (!claimed) {
      const { data: existingTickets } = await admin
        .from('tickets')
        .select('ticket_code')
        .eq('order_id', orderId);
      return {
        orderId,
        ticketCodes: (existingTickets || []).map((t) => String(t.ticket_code)),
      };
    }
  } else {
    const { data: createdOrder } = await admin
      .from('orders')
      .insert({
        event_id: eventId,
        buyer_name: buyerName,
        buyer_email: buyerEmail,
        buyer_dob: buyerDob,
        is_minor_ticket: isMinorTicket,
        stripe_checkout_session_id: session.id,
        stripe_payment_intent_id:
          typeof session.payment_intent === 'string' ? session.payment_intent : null,
        subtotal_cents: Number.parseInt(meta.subtotalCents || String(session.amount_subtotal || 0), 10),
        platform_fee_cents: Number.parseInt(meta.platformFeeCents || '0', 10),
        processing_fee_cents: Number.parseInt(meta.processingFeeCents || '0', 10),
        fees_passed_to_buyer: meta.passFeesToBuyer !== '0',
        total_cents: session.amount_total || 0,
        currency: (session.currency || 'eur').toUpperCase(),
        status: 'paid',
      })
      .select('id')
      .single();
    orderId = createdOrder?.id;
  }

  if (!orderId) {
    return { orderId: null, ticketCodes: [] };
  }

  // Increment sold count atomically
  await admin.rpc('increment_tier_sold', {
    p_tier_id: tierId,
    p_quantity: quantity,
  });

  // Mark single-use / limited discount code redeemed once payment succeeds
  if (meta.promoCode) {
    await admin.rpc('redeem_promo_code', {
      p_code: meta.promoCode,
    });
  }

  // Deduct 0%-fee unlock credits if used
  if (organizerId && coveredZeroFee > 0) {
    const { data: orgProfile } = await admin
      .from('profiles')
      .select('zero_fee_tickets_remaining')
      .eq('id', organizerId)
      .single();

    if (orgProfile) {
      const nextCredits = Math.max(0, orgProfile.zero_fee_tickets_remaining - coveredZeroFee);
      await admin
        .from('profiles')
        .update({ zero_fee_tickets_remaining: nextCredits })
        .eq('id', organizerId);
    }
  }

  // Mint unique QR passes
  const ticketCodes = Array.from({ length: quantity }, () => generateTicketCode());
  await admin.from('tickets').insert(
    ticketCodes.map((ticketCode) => ({
      order_id: orderId,
      event_id: eventId,
      tier_id: tierId,
      ticket_code: ticketCode,
      attendee_name: buyerName,
      attendee_email: buyerEmail,
      attendee_dob: buyerDob,
      is_minor_ticket: isMinorTicket,
      requires_guardian_pass: requiresGuardianPass,
      status: 'valid',
    }))
  );

  // Send QR ticket email automatically (idempotent once per order)
  if (buyerEmail) {
    const hydratedTickets = await getTicketsByOrderId(orderId);
    if (hydratedTickets.length > 0) {
      const sent = await sendTicketEmail({ to: buyerEmail, tickets: hydratedTickets });
      if (sent.sent) {
        await admin
          .from('orders')
          .update({ ticket_email_sent_at: new Date().toISOString() })
          .eq('id', orderId)
          .is('ticket_email_sent_at', null);
      }
    }
  }

  return { orderId, ticketCodes };
}
