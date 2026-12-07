import { NextResponse } from 'next/server';
import { z } from 'zod';
import { calculatePlatformFeeCents, getStripe } from '@/lib/stripe';
import { generateTicketCode } from '@/lib/qrcode';
import { createAdminSupabase, isServerSupabaseConfigured } from '@/lib/supabase/server';

const checkoutSchema = z.object({
  eventId: z.string().min(1),
  eventSlug: z.string().min(1),
  tierId: z.string().min(1),
  quantity: z.number().int().min(1).max(10),
  buyerName: z.string().min(1).max(140),
  buyerEmail: z.string().email().max(180),
});

export async function POST(request: Request) {
  const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;

  try {
    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid checkout details.' }, { status: 400 });
    }

    const { eventId, eventSlug, tierId, quantity, buyerName, buyerEmail } = parsed.data;
    const stripe = getStripe();
    const admin = createAdminSupabase();

    // Seamless preview checkout if Stripe or Supabase keys are not yet configured, or for demo events
    if (!stripe || !admin || !isServerSupabaseConfigured() || eventId.startsWith('demo-')) {
      const ticketCode = generateTicketCode();
      return NextResponse.json({
        demo: true,
        ticketCode,
      });
    }

    // Fetch live event + tier + organizer Stripe Connect details
    const { data: event } = await admin
      .from('events')
      .select('*, profiles!events_organizer_id_fkey(id, stripe_account_id, stripe_onboarding_complete, zero_fee_tickets_remaining)')
      .eq('id', eventId)
      .single();

    if (!event) {
      return NextResponse.json({ error: 'Event drop not found.' }, { status: 404 });
    }

    const { data: tier } = await admin
      .from('ticket_tiers')
      .select('*')
      .eq('id', tierId)
      .eq('event_id', eventId)
      .single();

    if (!tier || !tier.is_active) {
      return NextResponse.json({ error: 'Ticket tier unavailable.' }, { status: 404 });
    }

    if (tier.quantity_sold + quantity > tier.quantity_total) {
      return NextResponse.json(
        { error: 'Not enough tickets remaining in this tier.' },
        { status: 409 }
      );
    }

    const organizer = event.profiles as {
      id: string;
      stripe_account_id: string | null;
      stripe_onboarding_complete: boolean;
      zero_fee_tickets_remaining: number;
    } | null;

    const subtotalCents = tier.price_cents * quantity;

    // Free Ticket Instant Issuance (0€ checkout without Stripe redirect)
    if (subtotalCents === 0) {
      const { data: reserved } = await admin.rpc('increment_tier_sold', {
        p_tier_id: tier.id,
        p_quantity: quantity,
      });
      if (!reserved) {
        return NextResponse.json({ error: 'Tickets sold out.' }, { status: 409 });
      }

      const { data: order } = await admin
        .from('orders')
        .insert({
          event_id: event.id,
          buyer_name: buyerName,
          buyer_email: buyerEmail,
          subtotal_cents: 0,
          platform_fee_cents: 0,
          total_cents: 0,
          currency: event.currency || 'USD',
          status: 'paid',
        })
        .select('id')
        .single();

      const codes = Array.from({ length: quantity }, () => generateTicketCode());
      if (order) {
        await admin.from('tickets').insert(
          codes.map((ticketCode) => ({
            order_id: order.id,
            event_id: event.id,
            tier_id: tier.id,
            ticket_code: ticketCode,
            attendee_name: buyerName,
            attendee_email: buyerEmail,
            status: 'valid',
          }))
        );
      }

      return NextResponse.json({ ticketCode: codes[0] });
    }

    // Paid Ticket via Stripe Connect Express (Direct to Organizer + Lemon Platform Fee)
    const { feeCents, billableTickets } = calculatePlatformFeeCents({
      unitPriceCents: tier.price_cents,
      quantity,
      zeroFeeTicketsRemaining: organizer?.zero_fee_tickets_remaining || 0,
    });

    const coveredZeroFeeTickets = quantity - billableTickets;
    const hasConnectedExpress = Boolean(
      organizer?.stripe_account_id && organizer?.stripe_onboarding_complete
    );

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: buyerEmail,
      line_items: [
        {
          quantity,
          price_data: {
            currency: (event.currency || 'usd').toLowerCase(),
            unit_amount: tier.price_cents,
            product_data: {
              name: `${event.title} — ${tier.name}`,
              description: `${event.venue_name}, ${event.city}`,
            },
          },
        },
      ],
      ...(hasConnectedExpress && organizer?.stripe_account_id
        ? {
            payment_intent_data: {
              ...(feeCents > 0 ? { application_fee_amount: feeCents } : {}),
              transfer_data: {
                destination: organizer.stripe_account_id,
              },
            },
          }
        : {}),
      metadata: {
        eventId: event.id,
        eventSlug,
        tierId: tier.id,
        quantity: String(quantity),
        buyerName,
        buyerEmail,
        platformFeeCents: String(feeCents),
        organizerId: organizer?.id || '',
        coveredZeroFeeTickets: String(coveredZeroFeeTickets),
      },
      success_url: `${origin}/tickets/confirmed?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/events/${eventSlug}`,
    });

    // Record pending order for idempotent webhook fulfillment
    await admin.from('orders').insert({
      event_id: event.id,
      buyer_name: buyerName,
      buyer_email: buyerEmail,
      stripe_checkout_session_id: session.id,
      subtotal_cents: subtotalCents,
      platform_fee_cents: feeCents,
      total_cents: subtotalCents,
      currency: event.currency || 'USD',
      status: 'pending',
    });

    return NextResponse.json({ url: session.url, sessionId: session.id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Checkout initialization failed.' },
      { status: 500 }
    );
  }
}
