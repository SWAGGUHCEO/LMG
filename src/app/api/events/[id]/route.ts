import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAgePolicy, getCountryConfig } from '@/lib/compliance';
import { isOwnerAdminEmail } from '@/lib/format';
import { getStripe } from '@/lib/stripe';
import { createAdminSupabase, createServerSupabase } from '@/lib/supabase/server';

const tierUpdateSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1).max(120),
  description: z.string().max(400).nullable().optional(),
  price_cents: z.number().int().min(0).max(5000000),
  quantity_total: z.number().int().min(1).max(100000),
  sort_order: z.number().int().min(0).default(0),
});

const patchEventSchema = z.object({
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
  tiers: z.array(tierUpdateSchema).min(1).max(10).optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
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
    const parsed = patchEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid event fields.' }, { status: 400 });
    }

    const admin = createAdminSupabase();
    const { data: profile } = await (admin || supabase)
      .from('profiles')
      .select(
        'role, stripe_account_id, stripe_charges_enabled, stripe_payouts_enabled'
      )
      .eq('id', user.id)
      .single();

    const isAdmin = profile?.role === 'admin' || isOwnerAdminEmail(user.email);
    const hasPaidTier = Boolean(parsed.data.tiers?.some((t) => t.price_cents > 0));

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
            if (admin) {
              await admin
                .from('profiles')
                .update({
                  stripe_onboarding_complete: Boolean(
                    acct.details_submitted && chargesEnabled && payoutsEnabled
                  ),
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
              'Complete Stripe Express verification (charges & payouts active) before setting paid ticket tiers.',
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

    const { data: updatedEvent, error: updateErr } = await supabase
      .from('events')
      .update({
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
      })
      .eq('id', id)
      .eq('organizer_id', user.id)
      .select('*')
      .single();

    if (updateErr || !updatedEvent) {
      return NextResponse.json(
        { error: updateErr?.message || 'Event not found or unauthorized.' },
        { status: 404 }
      );
    }

    if (parsed.data.tiers) {
      const keptIds = new Set(
        parsed.data.tiers.map((t) => t.id).filter((tid): tid is string => Boolean(tid))
      );

      const { data: existingTiers } = await supabase
        .from('ticket_tiers')
        .select('id')
        .eq('event_id', id);

      for (const existing of existingTiers || []) {
        if (!keptIds.has(existing.id)) {
          await supabase
            .from('ticket_tiers')
            .update({ is_active: false })
            .eq('id', existing.id)
            .eq('event_id', id);
        }
      }

      for (const [idx, tier] of parsed.data.tiers.entries()) {
        if (tier.id) {
          await supabase
            .from('ticket_tiers')
            .update({
              name: tier.name,
              description: tier.description ?? null,
              price_cents: tier.price_cents,
              quantity_total: tier.quantity_total,
              sort_order: idx,
              is_active: true,
            })
            .eq('id', tier.id)
            .eq('event_id', id);
        } else {
          await supabase.from('ticket_tiers').insert({
            event_id: id,
            name: tier.name,
            description: tier.description ?? null,
            price_cents: tier.price_cents,
            quantity_total: tier.quantity_total,
            sort_order: idx,
            is_active: true,
          });
        }
      }
    }

    const { data: freshTiers } = await supabase
      .from('ticket_tiers')
      .select('*')
      .eq('event_id', id)
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    return NextResponse.json({
      event: {
        ...updatedEvent,
        ticket_tiers: freshTiers || [],
      },
    });
  } catch {
    return NextResponse.json({ error: 'Invalid update payload.' }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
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

  const { error } = await supabase
    .from('events')
    .delete()
    .eq('id', id)
    .eq('organizer_id', user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
