import { NextResponse } from 'next/server';
import { z } from 'zod';
import { calculateAgeOnDate } from '@/lib/format';
import { sendTicketEmail } from '@/lib/email';
import { getTicketsByOrderId } from '@/lib/events-data';
import { calculatePlatformFeeCents, getStripe } from '@/lib/stripe';
import { generateTicketCode } from '@/lib/qrcode';
import { createAdminSupabase, isServerSupabaseConfigured } from '@/lib/supabase/server';

const checkoutSchema = z.object({
  eventId: z.string().min(1),
  eventSlug: z.string().min(1),
  tierId: z.string().min(1),
  quantity: z.number().int().min(1).max(10),
  buyerFirstName: z.string().trim().min(2, 'Enter your legal first name.').max(70),
  buyerLastName: z.string().trim().min(2, 'Enter your legal last name.').max(70),
  buyerDob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid date of birth.'),
  buyerEmail: z.string().trim().email('Enter a valid email address.').max(180),
  idConfirmed: z.literal(true),
  promoCode: z.string().trim().max(40).optional(),
});

export async function POST(request: Request) {
  const origin =
    request.headers.get('origin') ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    new URL(request.url).origin;

  try {
    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message;
      return NextResponse.json(
        {
          error:
            firstIssue ||
            'Please enter your legal name, date of birth, email, and confirm ID check.',
        },
        { status: 400 }
      );
    }

    const {
      eventId,
      eventSlug,
      tierId,
      quantity,
      buyerFirstName,
      buyerLastName,
      buyerDob,
      buyerEmail,
      promoCode,
    } = parsed.data;

    const buyerName = `${buyerFirstName} ${buyerLastName}`.replace(/\s+/g, ' ').trim();
    const stripe = getStripe();
    const admin = createAdminSupabase();

    if (!stripe || !admin || !isServerSupabaseConfigured() || eventId.startsWith('demo-')) {
      const ticketCode = generateTicketCode();
      return NextResponse.json({ demo: true, ticketCode });
    }

    const { data: event } = await admin
      .from('events')
      .select(
        '*, profiles!events_organizer_id_fkey(id, stripe_account_id, stripe_onboarding_complete, zero_fee_tickets_remaining)'
      )
      .eq('id', eventId)
      .single();

    if (!event) {
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    }

    // Hard server-side minimum age verification against the event date
    const minAge = typeof event.min_age === 'number' ? event.min_age : 0;
    const ageOnEventDate = calculateAgeOnDate(buyerDob, event.event_date);
    if (ageOnEventDate === null || ageOnEventDate < 0 || ageOnEventDate > 120) {
      return NextResponse.json({ error: 'Please enter a valid date of birth.' }, { status: 400 });
    }
    if (minAge > 0 && ageOnEventDate < minAge) {
      return NextResponse.json(
        {
          error: `Age restriction: This event is ${minAge}+ only. Attendees must be at least ${minAge} years old on the event date.`,
        },
        { status: 403 }
      );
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

    // Optional single-use / site discount code verification
    let appliedPromo: { code: string; percent_off: number } | null = null;
    if (promoCode && promoCode.trim().length > 0) {
      const normalizedCode = promoCode.trim().toUpperCase();
      const { data: promo } = await admin
        .from('promo_codes')
        .select('code, percent_off, max_redemptions, times_redeemed, is_active')
        .eq('code', normalizedCode)
        .single();

      if (!promo || !promo.is_active || promo.times_redeemed >= promo.max_redemptions) {
        return NextResponse.json(
          { error: 'Invalid or already redeemed discount code.' },
          { status: 400 }
        );
      }
      appliedPromo = { code: promo.code, percent_off: promo.percent_off };
    }

    const organizer = event.profiles as {
      id: string;
      stripe_account_id: string | null;
      stripe_onboarding_complete: boolean;
      zero_fee_tickets_remaining: number;
    } | null;

    const currency = (event.currency || 'EUR').toUpperCase();
    const rawSubtotalCents = tier.price_cents * quantity;

    let effectiveTotalCents = rawSubtotalCents;
    let effectiveUnitAmount = tier.price_cents;

    if (appliedPromo && rawSubtotalCents > 0) {
      if (appliedPromo.percent_off >= 100) {
        effectiveTotalCents = 0;
        effectiveUnitAmount = 0;
      } else {
        const discountedTotal = Math.round(
          (rawSubtotalCents * (100 - appliedPromo.percent_off)) / 100
        );
        // Stripe live minimum charge is 50 cents (€0.50 / $0.50 / £0.50)
        effectiveTotalCents = Math.max(50, discountedTotal);
        effectiveUnitAmount = Math.max(
          Math.ceil(50 / quantity),
          Math.round((tier.price_cents * (100 - appliedPromo.percent_off)) / 100)
        );
        effectiveTotalCents = effectiveUnitAmount * quantity;
      }
    }

    // Free ticket instant issuance (0€ checkout without Stripe redirect)
    if (effectiveTotalCents === 0) {
      if (appliedPromo) {
        const { data: redeemed } = await admin.rpc('redeem_promo_code', {
          p_code: appliedPromo.code,
        });
        if (!redeemed) {
          return NextResponse.json(
            { error: 'Discount code has already been redeemed.' },
            { status: 409 }
          );
        }
      }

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
          buyer_dob: buyerDob,
          subtotal_cents: rawSubtotalCents,
          platform_fee_cents: 0,
          total_cents: 0,
          currency,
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
            attendee_dob: buyerDob,
            status: 'valid',
          }))
        );

        const hydrated = await getTicketsByOrderId(order.id);
        if (hydrated.length > 0 && buyerEmail) {
          const emailRes = await sendTicketEmail({ to: buyerEmail, tickets: hydrated });
          if (emailRes.sent) {
            await admin
              .from('orders')
              .update({ ticket_email_sent_at: new Date().toISOString() })
              .eq('id', order.id);
          }
        }
      }

      return NextResponse.json({ ticketCode: codes[0], orderId: order?.id });
    }

    const { feeCents, billableTickets } = calculatePlatformFeeCents({
      unitPriceCents: effectiveUnitAmount,
      quantity,
      zeroFeeTicketsRemaining: organizer?.zero_fee_tickets_remaining || 0,
    });

    const coveredZeroFeeTickets = quantity - billableTickets;
    const hasConnectedExpress = Boolean(
      organizer?.stripe_account_id && organizer?.stripe_onboarding_complete
    );

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      allow_promotion_codes: !appliedPromo,
      customer_email: buyerEmail,
      line_items: [
        {
          quantity,
          price_data: {
            currency: currency.toLowerCase(),
            unit_amount: effectiveUnitAmount,
            product_data: {
              name: `${event.title} — ${tier.name}${appliedPromo ? ` (${appliedPromo.code} · ${appliedPromo.percent_off}% Off)` : ''}`,
              description: `${event.venue_name}, ${event.city}${minAge > 0 ? ` (${minAge}+ · Photo ID Required)` : ' (Photo ID Required)'}`,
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
        buyerDob,
        promoCode: appliedPromo?.code || '',
        platformFeeCents: String(feeCents),
        organizerId: organizer?.id || '',
        coveredZeroFeeTickets: String(coveredZeroFeeTickets),
      },
      success_url: `${origin}/tickets/confirmed?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/events/${eventSlug}`,
    });

    await admin.from('orders').insert({
      event_id: event.id,
      buyer_name: buyerName,
      buyer_email: buyerEmail,
      buyer_dob: buyerDob,
      stripe_checkout_session_id: session.id,
      subtotal_cents: rawSubtotalCents,
      platform_fee_cents: hasConnectedExpress ? feeCents : 0,
      total_cents: effectiveTotalCents,
      currency,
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
