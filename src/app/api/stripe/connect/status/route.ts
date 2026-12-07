import { NextResponse } from 'next/server';
import { getStripe } from '@/lib/stripe';
import { createServerSupabase } from '@/lib/supabase/server';

export async function GET() {
  const stripe = getStripe();
  const supabase = await createServerSupabase();

  if (!stripe || !supabase) {
    return NextResponse.json({ onboardingComplete: false, demo: true });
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
    return NextResponse.json({ onboardingComplete: false });
  }

  try {
    const account = await stripe.accounts.retrieve(profile.stripe_account_id);
    const onboardingComplete = Boolean(account.details_submitted && account.charges_enabled);

    await supabase
      .from('profiles')
      .update({ stripe_onboarding_complete: onboardingComplete })
      .eq('id', user.id);

    return NextResponse.json({
      accountId: account.id,
      onboardingComplete,
      chargesEnabled: account.charges_enabled,
      payoutsEnabled: account.payouts_enabled,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Could not verify Stripe account.' },
      { status: 500 }
    );
  }
}
