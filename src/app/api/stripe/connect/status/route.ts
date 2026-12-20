import { NextResponse } from 'next/server';
import { getStripe } from '@/lib/stripe';
import { createAdminSupabase, createServerSupabase } from '@/lib/supabase/server';

export async function GET() {
  const stripe = getStripe();
  const supabase = await createServerSupabase();

  if (!stripe || !supabase) {
    return NextResponse.json({
      onboardingComplete: false,
      chargesEnabled: false,
      payoutsEnabled: false,
      demo: true,
    });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('stripe_account_id')
    .eq('id', user.id)
    .single();

  if (!profile?.stripe_account_id) {
    return NextResponse.json({
      onboardingComplete: false,
      chargesEnabled: false,
      payoutsEnabled: false,
    });
  }

  try {
    const account = await stripe.accounts.retrieve(profile.stripe_account_id);
    const chargesEnabled = Boolean(account.charges_enabled);
    const payoutsEnabled = Boolean(account.payouts_enabled);
    const onboardingComplete = Boolean(
      account.details_submitted && chargesEnabled && payoutsEnabled
    );

    const admin = createAdminSupabase();
    if (admin) {
      await admin
        .from('profiles')
        .update({
          stripe_onboarding_complete: onboardingComplete,
          stripe_charges_enabled: chargesEnabled,
          stripe_payouts_enabled: payoutsEnabled,
        })
        .eq('id', user.id);
    }

    return NextResponse.json({
      accountId: account.id,
      onboardingComplete,
      chargesEnabled,
      payoutsEnabled,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Could not verify Stripe account.' },
      { status: 500 }
    );
  }
}
