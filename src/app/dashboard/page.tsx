import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { DEMO_EVENTS, DEMO_TICKETS } from '@/lib/demo-data';
import { isOwnerAdminEmail } from '@/lib/format';
import { getStripeKeyMode } from '@/lib/stripe';
import {
  createAdminSupabase,
  createServerSupabase,
  isServerSupabaseConfigured,
} from '@/lib/supabase/server';
import type { EventDrop, Profile, StudioInquiryRecord, TicketRecord } from '@/lib/types';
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
      zero_fee_tickets_remaining: 25,
    };

    return (
      <Suspense fallback={<div className="p-10 font-mono text-xs text-white">Loading dashboard...</div>}>
        <OrganizerDashboardClient
          profile={demoProfile}
          initialEvents={DEMO_EVENTS}
          initialTickets={DEMO_TICKETS}
          initialInquiries={[]}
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

  const profile: Profile = (profileRow as Profile) || {
    id: user.id,
    email: user.email || '',
    full_name: (user.user_metadata?.full_name as string) || null,
    role: isOwnerAdminEmail(user.email) ? 'admin' : 'organizer',
    stripe_account_id: null,
    stripe_onboarding_complete: false,
    zero_fee_tickets_remaining: 0,
  };

  const isAdmin = profile.role === 'admin' || isOwnerAdminEmail(user.email);

  const { data: eventRows } = await supabase
    .from('events')
    .select('*, ticket_tiers(*)')
    .eq('organizer_id', user.id)
    .order('event_date', { ascending: true });

  const events: EventDrop[] = ((eventRows as EventDrop[]) || []).map((ev) => ({
    ...ev,
    min_age: typeof ev.min_age === 'number' ? ev.min_age : 0,
    ticket_tiers: [...(ev.ticket_tiers || [])].sort((a, b) => a.sort_order - b.sort_order),
  }));

  const eventIds = events.map((e) => e.id);
  let tickets: TicketRecord[] = [];
  if (eventIds.length > 0) {
    const { data: ticketRows } = await supabase
      .from('tickets')
      .select('*, events(title, event_date, min_age), ticket_tiers(name)')
      .in('event_id', eventIds)
      .order('created_at', { ascending: false })
      .limit(150);

    tickets = ((ticketRows as Record<string, unknown>[]) || []).map((row) => {
      const evInfo = row.events as { title?: string; event_date?: string; min_age?: number } | null;
      return {
        id: String(row.id),
        order_id: String(row.order_id),
        event_id: String(row.event_id),
        tier_id: String(row.tier_id),
        ticket_code: String(row.ticket_code),
        attendee_name: String(row.attendee_name),
        attendee_email: String(row.attendee_email),
        attendee_dob: (row.attendee_dob as string) || null,
        status: row.status as TicketRecord['status'],
        checked_in_at: (row.checked_in_at as string) || null,
        created_at: String(row.created_at),
        event_title: evInfo?.title || '',
        event_date: evInfo?.event_date || undefined,
        event_min_age: typeof evInfo?.min_age === 'number' ? evInfo.min_age : 0,
        tier_name: (row.ticket_tiers as { name?: string } | null)?.name || 'Pass',
      };
    });
  }

  let inquiries: StudioInquiryRecord[] = [];
  if (isAdmin) {
    const admin = createAdminSupabase();
    if (admin) {
      const { data: inqRows } = await admin
        .from('studio_inquiries')
        .select('id, name, email, identity_type, bottleneck, message, status, created_at')
        .order('created_at', { ascending: false })
        .limit(100);
      inquiries = (inqRows as StudioInquiryRecord[]) || [];
    }
  }

  return (
    <Suspense fallback={<div className="p-10 font-mono text-xs text-white">Loading dashboard...</div>}>
      <OrganizerDashboardClient
        profile={profile}
        initialEvents={events}
        initialTickets={tickets}
        initialInquiries={inquiries}
        isAdmin={isAdmin}
        isDemo={false}
        stripeMode={stripeMode}
      />
    </Suspense>
  );
}
