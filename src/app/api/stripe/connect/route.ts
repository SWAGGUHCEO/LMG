import { NextResponse } from 'next/server';
import { getStripe } from '@/lib/stripe';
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
      message: 'Simulated Stripe Express connection.',
    });
  }

  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  try {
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
          role:
            user.email?.toLowerCase() === 'contact@lemonmusicgroup.com'
              ? 'admin'
              : 'organizer',
        },
        { onConflict: 'id', ignoreDuplicates: true }
      );
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('stripe_account_id, stripe_onboarding_complete, email')
      .eq('id', user.id)
      .single();

    let accountId = profile?.stripe_account_id as string | null;

    if (accountId && profile?.stripe_onboarding_complete) {
      const loginLink = await stripe.accounts.createLoginLink(accountId);
      return NextResponse.json({ url: loginLink.url, accountId });
    }

    if (!accountId) {
      const account = await stripe.accounts.create({
        type: 'express',
        email: profile?.email || user.email || undefined,
        capabilities: {
          card_payments: { requested: true },
          transfers: { requested: true },
        },
        business_type: 'individual',
        metadata: {
          supabase_user_id: user.id,
          platform: 'lemon_music_group',
        },
      });
      accountId = account.id;

      await supabase
        .from('profiles')
        .update({ stripe_account_id: accountId })
        .eq('id', user.id);
    }

    const accountLink = await stripe.accountLinks.create({
      account: accountId,
      refresh_url: `${origin}/dashboard?stripe=refresh`,
      return_url: `${origin}/dashboard?stripe=connected`,
      type: 'account_onboarding',
    });

    return NextResponse.json({ url: accountLink.url, accountId });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Stripe Connect onboarding failed.' },
      { status: 500 }
    );
  }
}
