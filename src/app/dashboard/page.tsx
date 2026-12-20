import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getAgePolicy, normalizeCountryCode } from '@/lib/compliance';
import { DEMO_EVENTS, DEMO_TICKETS } from '@/lib/demo-data';
import { hydrateGuardianPassesForTickets } from '@/lib/events-data';
import { isOwnerAdminEmail } from '@/lib/format';
import { getStripeKeyMode } from '@/lib/stripe';
import {
  createAdminSupabase,
  createServerSupabase,
  isServerSupabaseConfigured,
} from '@/lib/supabase/server';
import type {
  DistributionApplicationRecord,
  EventDrop,
  FreeTicketCodeRecord,
  Profile,
  StudioInquiryRecord,
  TicketRecord,
} from '@/lib/types';
import { OrganizerDashboardClient } from '@/components/dashboard/OrganizerDashboardClient';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const stripeMode = getStripeKeyMode();

  if (!isServerSupabaseConfigured()) {
    const demoProfile: Profile = {
      id: 'demo-org',
      email: 'organizer@lemonmusicgroup.com',
      full_name: 'Lemon Live Organizer (Demo)',
      role: 'admin',
      stripe_account_id: null,
      stripe_onboarding_complete: false,
      stripe_charges_enabled: false,
      stripe_payouts_enabled: false,
      zero_fee_tickets_remaining: 25,
    };

    const demoFreeCodes: FreeTicketCodeRecord[] = [
      {
        id: 'demo-code-1',
        event_id: DEMO_EVENTS[0].id,
        code: 'FREEVIP',
        percent_off: 100,
        max_redemptions: 15,
        times_redeemed: 3,
        is_active: true,
        created_at: '2026-12-06T10:00:00.000Z',
      },
    ];

    return (
      <Suspense fallback={<div className="p-10 font-mono text-xs text-white">Loading dashboard...</div>}>
        <OrganizerDashboardClient
          profile={demoProfile}
          initialEvents={DEMO_EVENTS}
          initialTickets={DEMO_TICKETS}
          initialInquiries={[]}
          initialApplications={[]}
          initialFreeCodes={demoFreeCodes}
          isAdmin
          isDemo
          stripeMode={stripeMode}
        />
      </Suspense>
    );
  }

  const supabase = await createServerSupabase();
  if (!supabase) redirect('/auth');

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/auth?next=/dashboard');
  }

  const { data: profileRow } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  const rawProfile = profileRow as Partial<Profile> | null;
  const profile: Profile = {
    id: rawProfile?.id || user.id,
    email: rawProfile?.email || user.email || '',
    full_name: rawProfile?.full_name ?? ((user.user_metadata?.full_name as string) || null),
    role: rawProfile?.role || (isOwnerAdminEmail(user.email) ? 'admin' : 'organizer'),
    stripe_account_id: rawProfile?.stripe_account_id ?? null,
    stripe_onboarding_complete: Boolean(rawProfile?.stripe_onboarding_complete),
    stripe_charges_enabled: Boolean(rawProfile?.stripe_charges_enabled),
    stripe_payouts_enabled: Boolean(rawProfile?.stripe_payouts_enabled),
    zero_fee_tickets_remaining: rawProfile?.zero_fee_tickets_remaining ?? 0,
  };

  const isAdmin = profile.role === 'admin' || isOwnerAdminEmail(user.email);

  const { data: eventRows } = await supabase
    .from('events')
    .select('*, ticket_tiers(*)')
    .eq('organizer_id', user.id)
    .order('event_date', { ascending: true });

  const events: EventDrop[] = ((eventRows as Record<string, unknown>[]) || []).map((ev) => {
    const countryCode = normalizeCountryCode(
      (ev.country_code as string) || (ev.country as string) || 'DE'
    );
    const policy = getAgePolicy(
      countryCode,
      (ev.age_policy_code as string) || null,
      typeof ev.min_age === 'number' ? ev.min_age : 18
    );
    return {
      ...(ev as unknown as EventDrop),
      country_code: countryCode,
      age_policy_code: (ev.age_policy_code as string) || policy.code,
      guardian_pass_enabled:
        typeof ev.guardian_pass_enabled === 'boolean'
          ? ev.guardian_pass_enabled
          : policy.allowMinorWithGuardian,
      max_minors_per_adult:
        typeof ev.max_minors_per_adult === 'number' ? ev.max_minors_per_adult : 1,
      curfew_time: (ev.curfew_time as string | null) ?? policy.curfewTime,
      refund_policy_summary: (ev.refund_policy_summary as string | null) ?? null,
      pass_fees_to_buyer:
        typeof ev.pass_fees_to_buyer === 'boolean' ? ev.pass_fees_to_buyer : true,
      min_age: typeof ev.min_age === 'number' ? ev.min_age : policy.minAge,
      ticket_tiers: [...((ev.ticket_tiers as EventDrop['ticket_tiers']) || [])].sort(
        (a, b) => a.sort_order - b.sort_order
      ),
    };
  });

  const eventIds = events.map((e) => e.id);
  let tickets: TicketRecord[] = [];
  let freeCodes: FreeTicketCodeRecord[] = [];
  if (eventIds.length > 0) {
    const [{ data: ticketRows }, { data: codeRows }] = await Promise.all([
      supabase
        .from('tickets')
        .select(
          '*, events(title, event_date, min_age, country_code, age_policy_code, curfew_time, guardian_pass_enabled), ticket_tiers(name)'
        )
        .in('event_id', eventIds)
        .order('created_at', { ascending: false })
        .limit(150),
      supabase
        .from('promo_codes')
        .select('id, event_id, code, percent_off, max_redemptions, times_redeemed, is_active, created_at')
        .in('event_id', eventIds)
        .eq('percent_off', 100)
        .order('created_at', { ascending: false }),
    ]);

    freeCodes = (codeRows as FreeTicketCodeRecord[]) || [];
    const rawTickets = (ticketRows as Record<string, unknown>[]) || [];
    const gpMap = await hydrateGuardianPassesForTickets(rawTickets);

    tickets = rawTickets.map((row) => {
      const evInfo = row.events as {
        title?: string;
        event_date?: string;
        min_age?: number;
        country_code?: string;
        age_policy_code?: string;
        curfew_time?: string | null;
        guardian_pass_enabled?: boolean;
      } | null;
      return {
        id: String(row.id),
        order_id: String(row.order_id),
        event_id: String(row.event_id),
        tier_id: String(row.tier_id),
        ticket_code: String(row.ticket_code),
        attendee_name: String(row.attendee_name),
        attendee_email: String(row.attendee_email),
        attendee_dob: (row.attendee_dob as string) || null,
        is_minor_ticket: Boolean(row.is_minor_ticket),
        requires_guardian_pass: Boolean(row.requires_guardian_pass),
        status: row.status as TicketRecord['status'],
        checked_in_at: (row.checked_in_at as string) || null,
        created_at: String(row.created_at),
        event_title: evInfo?.title || '',
        event_date: evInfo?.event_date || undefined,
        event_min_age: typeof evInfo?.min_age === 'number' ? evInfo.min_age : 18,
        event_country_code: normalizeCountryCode(evInfo?.country_code || 'DE'),
        event_age_policy_code: evInfo?.age_policy_code || undefined,
        event_curfew_time: evInfo?.curfew_time ?? null,
        event_guardian_pass_enabled: Boolean(evInfo?.guardian_pass_enabled),
        tier_name: (row.ticket_tiers as { name?: string } | null)?.name || 'Pass',
        guardian_pass: gpMap.get(String(row.id)) || null,
      };
    });
  }

  let inquiries: StudioInquiryRecord[] = [];
  let applications: DistributionApplicationRecord[] = [];
  if (isAdmin) {
    const admin = createAdminSupabase();
    if (admin) {
      const [{ data: inqRows }, { data: appRows }] = await Promise.all([
        admin
          .from('studio_inquiries')
          .select('id, name, email, identity_type, bottleneck, message, status, created_at')
          .order('created_at', { ascending: false })
          .limit(100),
        admin
          .from('distribution_applications')
          .select('id, artist_name, email, track_url, profile_url, deal_type, pitch, status, created_at')
          .order('created_at', { ascending: false })
          .limit(100),
      ]);
      inquiries = (inqRows as StudioInquiryRecord[]) || [];
      applications = (appRows as DistributionApplicationRecord[]) || [];
    }
  }

  return (
    <Suspense fallback={<div className="p-10 font-mono text-xs text-white">Loading dashboard...</div>}>
      <OrganizerDashboardClient
        profile={profile}
        initialEvents={events}
        initialTickets={tickets}
        initialInquiries={inquiries}
        initialApplications={applications}
        initialFreeCodes={freeCodes}
        isAdmin={isAdmin}
        isDemo={false}
        stripeMode={stripeMode}
      />
    </Suspense>
  );
}
