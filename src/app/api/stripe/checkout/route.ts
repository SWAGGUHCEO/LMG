import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAgePolicy } from '@/lib/compliance';
import { sendTicketEmail } from '@/lib/email';
import { getTicketsByOrderId } from '@/lib/events-data';
import { calculateAgeOnDate, formatMoney, isOwnerAdminEmail } from '@/lib/format';
import { calculateTotalPaidCapacity } from '@/lib/pricing';
import { generateTicketCode } from '@/lib/qrcode';
import { calculatePlatformFeeCents, getStripe } from '@/lib/stripe';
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
  isMinorTicket: z.boolean().optional(),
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
      isMinorTicket: requestedMinorFlag,
      promoCode,
    } = parsed.data;

    const buyerName = `${buyerFirstName} ${buyerLastName}`.replace(/\s+/g, ' ').trim();
    const stripe = getStripe();
    const admin = createAdminSupabase();

    if (!stripe || !admin || !isServerSupabaseConfigured() || eventId.startsWith('demo-')) {
      const ticketCode = generateTicketCode();
      return NextResponse.json({
        demo: true,
        ticketCode,
        isMinorTicket: Boolean(requestedMinorFlag),
      });
    }

    const { data: event } = await admin
      .from('events')
      .select(
        '*, profiles!events_organizer_id_fkey(id, email, role, stripe_account_id, stripe_onboarding_complete, stripe_charges_enabled, stripe_payouts_enabled, zero_fee_tickets_remaining)'
      )
      .eq('id', eventId)
      .single();

    if (!event) {
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    }

    // Hard server-side localized age policy verification against event date
    const policy = getAgePolicy(
      event.country_code,
      event.age_policy_code,
      typeof event.min_age === 'number' ? event.min_age : 18
    );
    const ageOnEventDate = calculateAgeOnDate(buyerDob, event.event_date);
    if (ageOnEventDate === null || ageOnEventDate < 0 || ageOnEventDate > 120) {
      return NextResponse.json({ error: 'Please enter a valid date of birth.' }, { status: 400 });
    }
    if (policy.minAge > 0 && ageOnEventDate < policy.minAge) {
      return NextResponse.json(
        {
          error: `Age restriction (${policy.label}): Attendees must be at least ${policy.minAge} years old on the event date.`,
        },
        { status: 403 }
      );
    }

    const isUnder18 = ageOnEventDate < 18;
    const isMinorTicket = Boolean(
      (event.guardian_pass_enabled || policy.allowMinorWithGuardian) &&
        (isUnder18 || requestedMinorFlag)
    );
    // Strict rule: ANY under-18 guest (ages 14–17) ALWAYS requires Parental Permission / Digital Guardian Pass
    const requiresGuardianPass = Boolean(
      isMinorTicket && (isUnder18 || requestedMinorFlag)
    );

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

    // Optional event-scoped free ticket code or site discount code verification
    let appliedPromo: { code: string; percent_off: number; event_id: string | null } | null = null;
    if (promoCode && promoCode.trim().length > 0) {
      const normalizedCode = promoCode.trim().toUpperCase();
      const { data: promo } = await admin
        .from('promo_codes')
        .select('code, event_id, percent_off, max_redemptions, times_redeemed, is_active')
        .eq('code', normalizedCode)
        .single();

      if (!promo || !promo.is_active) {
        return NextResponse.json(
          { error: 'Invalid or inactive access code.' },
          { status: 400 }
        );
      }

      if (promo.event_id && promo.event_id !== event.id) {
        return NextResponse.json(
          { error: 'This free-ticket code does not apply to this event.' },
          { status: 400 }
        );
      }

      const remaining = Math.max(0, promo.max_redemptions - promo.times_redeemed);
      if (remaining < quantity) {
        return NextResponse.json(
          {
            error:
              remaining === 0
                ? 'All free tickets for this code have already been claimed.'
                : `Only ${remaining} ticket${remaining === 1 ? '' : 's'} remaining on code ${promo.code}.`,
          },
          { status: 409 }
        );
      }

      appliedPromo = {
        code: promo.code,
        percent_off: promo.percent_off,
        event_id: (promo.event_id as string | null) || null,
      };
    }

    const organizer = event.profiles as {
      id: string;
      email: string | null;
      role: string | null;
      stripe_account_id: string | null;
      stripe_onboarding_complete: boolean;
      stripe_charges_enabled: boolean;
      stripe_payouts_enabled: boolean;
      zero_fee_tickets_remaining: number;
    } | null;

    const currency = (event.currency || 'USD').toUpperCase();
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
        effectiveTotalCents = Math.max(50, discountedTotal);
        effectiveUnitAmount = Math.max(
          Math.ceil(50 / quantity),
          Math.round((tier.price_cents * (100 - appliedPromo.percent_off)) / 100)
        );
        effectiveTotalCents = effectiveUnitAmount * quantity;
      }
    }

    // Free ticket instant issuance ($0 checkout without Stripe redirect)
    if (effectiveTotalCents === 0) {
      if (appliedPromo) {
        const { data: redeemed } = await admin.rpc('redeem_promo_code_quantity', {
          p_code: appliedPromo.code,
          p_quantity: quantity,
        });
        if (!redeemed) {
          return NextResponse.json(
            { error: 'Not enough free ticket redemptions left on this code.' },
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
          is_minor_ticket: isMinorTicket,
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
            is_minor_ticket: isMinorTicket,
            requires_guardian_pass: requiresGuardianPass,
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

      return NextResponse.json({
        ticketCode: codes[0],
        orderId: order?.id,
        isMinorTicket,
        requiresGuardianPass,
      });
    }

    // Strict Stripe Connect Express payout enforcement for third-party organizers
    const isOrganizerAdmin =
      organizer?.role === 'admin' || isOwnerAdminEmail(organizer?.email);

    let hasActiveExpress = Boolean(
      organizer?.stripe_account_id &&
        organizer?.stripe_charges_enabled &&
        organizer?.stripe_payouts_enabled
    );

    if (!isOrganizerAdmin && organizer?.stripe_account_id && !hasActiveExpress) {
      try {
        const acct = await stripe.accounts.retrieve(organizer.stripe_account_id);
        const chargesEnabled = Boolean(acct.charges_enabled);
        const payoutsEnabled = Boolean(acct.payouts_enabled);
        hasActiveExpress = chargesEnabled && payoutsEnabled;
        await admin
          .from('profiles')
          .update({
            stripe_onboarding_complete: Boolean(acct.details_submitted && hasActiveExpress),
            stripe_charges_enabled: chargesEnabled,
            stripe_payouts_enabled: payoutsEnabled,
          })
          .eq('id', organizer.id);
      } catch {
        hasActiveExpress = false;
      }
    }

    if (!isOrganizerAdmin && !hasActiveExpress) {
      return NextResponse.json(
        {
          error:
            'Paid checkout is paused for this event until the organizer completes Stripe Express payout verification.',
        },
        { status: 503 }
      );
    }

    const { data: allEventTiers } = await admin
      .from('ticket_tiers')
      .select('id, price_cents, quantity_total, is_active')
      .eq('event_id', eventId);

    const totalPaidCapacity = calculateTotalPaidCapacity(
      ((allEventTiers as Array<{
        price_cents: number;
        quantity_total: number;
        is_active: boolean;
      }>) || [])
    );
    const passFeesToBuyer = event.pass_fees_to_buyer !== false;

    const fees = calculatePlatformFeeCents({
      unitPriceCents: effectiveUnitAmount,
      quantity,
      totalPaidCapacity,
      passFeesToBuyer,
      zeroFeeTicketsRemaining: organizer?.zero_fee_tickets_remaining || 0,
    });

    const coveredZeroFeeTickets = quantity - fees.billableTickets;
    const routeViaConnect = Boolean(hasActiveExpress && organizer?.stripe_account_id);

    const lineItems: Array<{
      quantity: number;
      price_data: {
        currency: string;
        unit_amount: number;
        product_data: {
          name: string;
          description?: string;
        };
      };
    }> = [
      {
        quantity,
        price_data: {
          currency: currency.toLowerCase(),
          unit_amount: effectiveUnitAmount,
          product_data: {
            name: `${event.title} — ${tier.name}${appliedPromo ? ` (${appliedPromo.code} · ${appliedPromo.percent_off}% Off)` : ''}`,
            description: `${event.venue_name}, ${event.city} (${policy.shortBadge} · Photo ID Required)`,
          },
        },
      },
    ];

    if (passFeesToBuyer && fees.buyerServiceFeeCents > 0) {
      lineItems.push({
        quantity: 1,
        price_data: {
          currency: currency.toLowerCase(),
          unit_amount: fees.buyerServiceFeeCents,
          product_data: {
            name: 'Service Fee (Platform & Payment Processing)',
            description: `${fees.platformFeeLabel}: ${formatMoney(fees.platformFeeCents, currency)} + Stripe Processing: ${formatMoney(fees.processingFeeCents, currency)}`,
          },
        },
      });
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      allow_promotion_codes: !appliedPromo,
      customer_email: buyerEmail,
      line_items: lineItems,
      ...(routeViaConnect && organizer?.stripe_account_id
        ? {
            payment_intent_data: {
              ...(fees.stripeApplicationFeeCents > 0
                ? { application_fee_amount: fees.stripeApplicationFeeCents }
                : {}),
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
        isMinorTicket: isMinorTicket ? '1' : '0',
        requiresGuardianPass: requiresGuardianPass ? '1' : '0',
        promoCode: appliedPromo?.code || '',
        subtotalCents: String(fees.subtotalCents),
        platformFeeCents: String(fees.platformFeeCents),
        processingFeeCents: String(fees.processingFeeCents),
        passFeesToBuyer: passFeesToBuyer ? '1' : '0',
        totalPaidCapacity: String(totalPaidCapacity),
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
      is_minor_ticket: isMinorTicket,
      stripe_checkout_session_id: session.id,
      subtotal_cents: fees.subtotalCents,
      platform_fee_cents: fees.platformFeeCents,
      processing_fee_cents: fees.processingFeeCents,
      fees_passed_to_buyer: passFeesToBuyer,
      total_cents: fees.totalBuyerCents,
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
