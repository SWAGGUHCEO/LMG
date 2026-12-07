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
          role: isOwnerAdminEmail(user.email) ? 'admin' : 'organizer',
        },
        { onConflict: 'id', ignoreDuplicates: true }
      );
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('stripe_account_id, stripe_onboarding_complete, email')
      .eq('id', user.id)
      .single();

    let accountId = (profile?.stripe_account_id as string | null) || null;

    // Verify any stored connected account still exists in the active Stripe mode (live vs test)
    if (accountId) {
      try {
        const existing = await stripe.accounts.retrieve(accountId);
        if (existing.details_submitted && existing.charges_enabled) {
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
        await supabase
          .from('profiles')
          .update({ stripe_account_id: null, stripe_onboarding_complete: false })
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

      await supabase
        .from('profiles')
        .update({ stripe_account_id: accountId, stripe_onboarding_complete: false })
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
