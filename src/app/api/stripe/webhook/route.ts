import { NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { getStripe } from '@/lib/stripe';
import { generateTicketCode } from '@/lib/qrcode';
import { createAdminSupabase } from '@/lib/supabase/server';

export async function POST(request: Request) {
  const stripe = getStripe();
  const admin = createAdminSupabase();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!stripe || !admin || !webhookSecret) {
    return NextResponse.json({ error: 'Webhook not configured.' }, { status: 503 });
  }

  const signature = request.headers.get('stripe-signature');
  if (!signature) {
    return NextResponse.json({ error: 'Missing Stripe signature.' }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    const rawBody = await request.text();
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Webhook signature invalid.' },
      { status: 400 }
    );
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const meta = session.metadata || {};

    const eventId = meta.eventId;
    const tierId = meta.tierId;
    const quantity = Math.max(1, Number.parseInt(meta.quantity || '1', 10));
    const buyerName = meta.buyerName || session.customer_details?.name || 'Guest';
    const buyerEmail = meta.buyerEmail || session.customer_details?.email || '';
    const organizerId = meta.organizerId || '';
    const coveredZeroFee = Math.max(0, Number.parseInt(meta.coveredZeroFeeTickets || '0', 10));

    if (!eventId || !tierId) {
      return NextResponse.json({ received: true });
    }

    // Idempotency check
    const { data: existingOrder } = await admin
      .from('orders')
      .select('id, status')
      .eq('stripe_checkout_session_id', session.id)
      .single();

    if (existingOrder?.status === 'paid') {
      return NextResponse.json({ received: true, duplicate: true });
    }

    let orderId = existingOrder?.id;
    if (orderId) {
      await admin
        .from('orders')
        .update({
          status: 'paid',
          stripe_payment_intent_id:
            typeof session.payment_intent === 'string' ? session.payment_intent : null,
        })
        .eq('id', orderId);
    } else {
      const { data: createdOrder } = await admin
        .from('orders')
        .insert({
          event_id: eventId,
          buyer_name: buyerName,
          buyer_email: buyerEmail,
          stripe_checkout_session_id: session.id,
          stripe_payment_intent_id:
            typeof session.payment_intent === 'string' ? session.payment_intent : null,
          subtotal_cents: session.amount_subtotal || 0,
          platform_fee_cents: Number.parseInt(meta.platformFeeCents || '0', 10),
          total_cents: session.amount_total || 0,
          currency: (session.currency || 'usd').toUpperCase(),
          status: 'paid',
        })
        .select('id')
        .single();
      orderId = createdOrder?.id;
    }

    // Increment tier inventory atomically
    await admin.rpc('increment_tier_sold', {
      p_tier_id: tierId,
      p_quantity: quantity,
    });

    // Deduct 0%-fee organizer unlock credits if applied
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

    // Mint unique scannable Neo-Arcade QR passes
    if (orderId) {
      const ticketsToInsert = Array.from({ length: quantity }, () => ({
        order_id: orderId,
        event_id: eventId,
        tier_id: tierId,
        ticket_code: generateTicketCode(),
        attendee_name: buyerName,
        attendee_email: buyerEmail,
        status: 'valid',
      }));

      await admin.from('tickets').insert(ticketsToInsert);
    }
  }

  return NextResponse.json({ received: true });
}
