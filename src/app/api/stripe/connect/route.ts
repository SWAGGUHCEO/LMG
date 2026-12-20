import { NextResponse } from 'next/server';
import { isOwnerAdminEmail } from '@/lib/format';
import { getStripe, getStripeKeyMode } from '@/lib/stripe';
import {
  createAdminSupabase,
  createServerSupabase,
  isServerSupabaseConfigured,
} from '@/lib/supabase/server';

export async function POST(request: Request) {
  const origin =
    request.headers.get('origin') ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    new URL(request.url).origin;
  const stripe = getStripe();

  if (!stripe || !isServerSupabaseConfigured()) {
    return NextResponse.json({
      demoConnected: true,
      chargesEnabled: true,
      payoutsEnabled: true,
      message: 'Simulated Stripe Express connection.',
    });
  }

  const supabase = await createServerSupabase();
  const admin = createAdminSupabase();
  if (!supabase || !admin) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  try {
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

    const { data: profile } = await admin
      .from('profiles')
      .select('stripe_account_id, stripe_onboarding_complete, email')
      .eq('id', user.id)
      .single();

    let accountId = (profile?.stripe_account_id as string | null) || null;

    if (accountId) {
      try {
        const existing = await stripe.accounts.retrieve(accountId);
        const chargesEnabled = Boolean(existing.charges_enabled);
        const payoutsEnabled = Boolean(existing.payouts_enabled);
        const ready = Boolean(existing.details_submitted && chargesEnabled && payoutsEnabled);

        await admin
          .from('profiles')
          .update({
            stripe_onboarding_complete: ready,
            stripe_charges_enabled: chargesEnabled,
            stripe_payouts_enabled: payoutsEnabled,
          })
          .eq('id', user.id);

        if (ready) {
          const loginLink = await stripe.accounts.createLoginLink(accountId);
          return NextResponse.json({
            url: loginLink.url,
            accountId,
            stripeMode: getStripeKeyMode(),
          });
        }
      } catch {
        // Stale sandbox/test account ID after switching to live Stripe keys — recreate cleanly
        accountId = null;
        await admin
          .from('profiles')
          .update({
            stripe_account_id: null,
            stripe_onboarding_complete: false,
            stripe_charges_enabled: false,
            stripe_payouts_enabled: false,
          })
          .eq('id', user.id);
      }
    }

    if (!accountId) {
      const account = await stripe.accounts.create({
        type: 'express',
        email: profile?.email || user.email || undefined,
        capabilities: {
          card_payments: { requested: true },
          transfers: { requested: true },
        },
        metadata: {
          supabase_user_id: user.id,
          platform: 'lemon_music_group',
        },
      });
      accountId = account.id;

      await admin
        .from('profiles')
        .update({
          stripe_account_id: accountId,
          stripe_onboarding_complete: false,
          stripe_charges_enabled: false,
          stripe_payouts_enabled: false,
        })
        .eq('id', user.id);
    }

    const accountLink = await stripe.accountLinks.create({
      account: accountId,
      refresh_url: `${origin}/dashboard?stripe=refresh`,
      return_url: `${origin}/dashboard?stripe=connected`,
      type: 'account_onboarding',
    });

    return NextResponse.json({
      url: accountLink.url,
      accountId,
      stripeMode: getStripeKeyMode(),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Stripe Connect onboarding failed.' },
      { status: 500 }
    );
  }
}
