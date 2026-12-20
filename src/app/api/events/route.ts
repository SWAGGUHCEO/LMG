import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAgePolicy, getCountryConfig } from '@/lib/compliance';
import { isOwnerAdminEmail, slugifyEventTitle } from '@/lib/format';
import { getStripe } from '@/lib/stripe';
import { createAdminSupabase, createServerSupabase } from '@/lib/supabase/server';

const tierSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1).max(120),
  description: z.string().max(400).nullable().optional(),
  price_cents: z.number().int().min(0).max(5000000),
  quantity_total: z.number().int().min(1).max(100000),
  sort_order: z.number().int().min(0).default(0),
});

const createEventSchema = z.object({
  title: z.string().min(2).max(160),
  subtitle: z.string().max(220).nullable().optional(),
  description: z.string().max(4000).default(''),
  event_date: z.string().datetime(),
  doors_time: z.string().max(40).nullable().optional(),
  venue_name: z.string().min(1).max(160),
  city: z.string().min(1).max(100),
  country: z.string().min(1).max(100).optional(),
  country_code: z.enum(['DE', 'AT_CH', 'UK', 'US', 'INTL']).default('DE'),
  age_policy_code: z.string().min(2).max(80).optional(),
  guardian_pass_enabled: z.boolean().optional(),
  max_minors_per_adult: z.number().int().min(1).max(4).default(1),
  curfew_time: z.string().max(20).nullable().optional(),
  refund_policy_summary: z.string().max(400).nullable().optional(),
  pass_fees_to_buyer: z.boolean().default(true),
  currency: z.enum(['USD', 'GBP', 'EUR']).default('USD'),
  min_age: z.number().int().min(0).max(99).optional(),
  cover_image_url: z.string().url().nullable().optional(),
  tiers: z.array(tierSchema).min(1).max(10),
  free_tickets: z
    .object({
      enabled: z.boolean(),
      quantity: z.number().int().min(1).max(10000),
      code: z
        .string()
        .trim()
        .regex(/^[A-Za-z0-9_-]{3,32}$/, 'Free ticket code must be 3–32 letters/numbers.')
        .optional()
        .or(z.literal('')),
    })
    .optional(),
});

export async function GET() {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ events: [] });
  }

  const { data, error } = await supabase
    .from('events')
    .select('*, ticket_tiers(*)')
    .in('status', ['published', 'sold_out'])
    .order('event_date', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ events: data || [] });
}

export async function POST(request: Request) {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase not configured.' }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = createEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please check event details, compliance policy, and ticket tiers.' },
        { status: 400 }
      );
    }

    const admin = createAdminSupabase();
    if (admin) {
      await admin.from('profiles').upsert(
        {
          id: user.id,
          email: user.email || '',
          full_name:
            (user.user_metadata?.full_name as string) ||
            (user.user_metadata?.name as string) ||
            '',
          role: isOwnerAdminEmail(user.email) ? 'admin' : 'organizer',
        },
        { onConflict: 'id', ignoreDuplicates: true }
      );
    }

    const { data: profile } = await (admin || supabase)
      .from('profiles')
      .select(
        'role, email, stripe_account_id, stripe_onboarding_complete, stripe_charges_enabled, stripe_payouts_enabled'
      )
      .eq('id', user.id)
      .single();

    const isAdmin = profile?.role === 'admin' || isOwnerAdminEmail(user.email);
    const hasPaidTier = parsed.data.tiers.some((t) => t.price_cents > 0);

    // Strict Stripe Connect Express gate for third-party paid events (never pool external funds)
    if (!isAdmin && hasPaidTier) {
      let chargesEnabled = Boolean(profile?.stripe_charges_enabled);
      let payoutsEnabled = Boolean(profile?.stripe_payouts_enabled);

      if (profile?.stripe_account_id && (!chargesEnabled || !payoutsEnabled)) {
        const stripe = getStripe();
        if (stripe) {
          try {
            const acct = await stripe.accounts.retrieve(profile.stripe_account_id);
            chargesEnabled = Boolean(acct.charges_enabled);
            payoutsEnabled = Boolean(acct.payouts_enabled);
            const ready = Boolean(acct.details_submitted && chargesEnabled && payoutsEnabled);
            if (admin) {
              await admin
                .from('profiles')
                .update({
                  stripe_onboarding_complete: ready,
                  stripe_charges_enabled: chargesEnabled,
                  stripe_payouts_enabled: payoutsEnabled,
                })
                .eq('id', user.id);
            }
          } catch {
            chargesEnabled = false;
            payoutsEnabled = false;
          }
        }
      }

      if (!profile?.stripe_account_id || !chargesEnabled || !payoutsEnabled) {
        return NextResponse.json(
          {
            error:
              'Complete Stripe Express verification (charges & payouts active) before publishing paid events. You can still publish free ($0) events immediately.',
          },
          { status: 403 }
        );
      }
    }

    const countryConfig = getCountryConfig(parsed.data.country_code);
    const policy = getAgePolicy(
      countryConfig.code,
      parsed.data.age_policy_code,
      parsed.data.min_age ?? 18
    );

    const slug = slugifyEventTitle(parsed.data.title);

    const { data: eventRow, error: eventErr } = await supabase
      .from('events')
      .insert({
        organizer_id: user.id,
        slug,
        title: parsed.data.title,
        subtitle: parsed.data.subtitle ?? null,
        description: parsed.data.description,
        event_date: parsed.data.event_date,
        doors_time: parsed.data.doors_time ?? null,
        venue_name: parsed.data.venue_name,
        city: parsed.data.city,
        country: parsed.data.country?.trim() || countryConfig.defaultCountryName,
        country_code: countryConfig.code,
        age_policy_code: policy.code,
        guardian_pass_enabled:
          typeof parsed.data.guardian_pass_enabled === 'boolean'
            ? parsed.data.guardian_pass_enabled
            : policy.allowMinorWithGuardian,
        max_minors_per_adult: parsed.data.max_minors_per_adult,
        curfew_time: parsed.data.curfew_time ?? policy.curfewTime,
        refund_policy_summary: parsed.data.refund_policy_summary?.trim() || null,
        pass_fees_to_buyer: parsed.data.pass_fees_to_buyer,
        currency: parsed.data.currency,
        min_age: policy.minAge,
        cover_image_url: parsed.data.cover_image_url ?? null,
        status: 'published',
      })
      .select('*')
      .single();

    if (eventErr || !eventRow) {
      return NextResponse.json(
        { error: eventErr?.message || 'Failed to create event.' },
        { status: 500 }
      );
    }

    const tierInserts = parsed.data.tiers.map((tier, idx) => ({
      event_id: eventRow.id,
      name: tier.name,
      description: tier.description ?? null,
      price_cents: tier.price_cents,
      quantity_total: tier.quantity_total,
      sort_order: idx,
      is_active: true,
    }));

    // If organizer enabled open free tickets without a code, append a $0 Free Guestlist tier
    const freeCfg = parsed.data.free_tickets;
    const normalizedFreeCode = freeCfg?.enabled && freeCfg.code?.trim()
      ? freeCfg.code.trim().toUpperCase()
      : null;

    if (freeCfg?.enabled && freeCfg.quantity > 0 && !normalizedFreeCode) {
      tierInserts.push({
        event_id: eventRow.id,
        name: 'Free Guestlist',
        description: 'Complimentary free admission.',
        price_cents: 0,
        quantity_total: freeCfg.quantity,
        sort_order: tierInserts.length,
        is_active: true,
      });
    }

    const { data: tierRows, error: tierErr } = await supabase
      .from('ticket_tiers')
      .insert(tierInserts)
      .select('*');

    if (tierErr) {
      return NextResponse.json({ error: tierErr.message }, { status: 500 });
    }

    let createdFreeCode = null;
    if (freeCfg?.enabled && freeCfg.quantity > 0 && normalizedFreeCode) {
      const codeClient = admin || supabase;
      const { data: codeRow } = await codeClient
        .from('promo_codes')
        .insert({
          event_id: eventRow.id,
          created_by: user.id,
          code: normalizedFreeCode,
          percent_off: 100,
          max_redemptions: freeCfg.quantity,
          times_redeemed: 0,
          is_active: true,
        })
        .select('id, event_id, code, percent_off, max_redemptions, times_redeemed, is_active, created_at')
        .single();
      createdFreeCode = codeRow || null;
    }

    return NextResponse.json(
      {
        event: {
          ...eventRow,
          ticket_tiers: tierRows || [],
        },
        freeCode: createdFreeCode,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: 'Invalid event payload.' }, { status: 400 });
  }
}
