import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { DEMO_EVENTS, DEMO_TICKETS } from '@/lib/demo-data';
import {
  createAdminSupabase,
  createServerSupabase,
  isServerSupabaseConfigured,
} from '@/lib/supabase/server';
import type { EventDrop, Profile, StudioInquiryRecord, TicketRecord } from '@/lib/types';
import { OrganizerDashboardClient } from '@/components/dashboard/OrganizerDashboardClient';

export const dynamic = 'force-dynamic';

const OWNER_EMAIL = 'contact@lemonmusicgroup.com';

export default async function DashboardPage() {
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
    role: 'organizer',
    stripe_account_id: null,
    stripe_onboarding_complete: false,
    zero_fee_tickets_remaining: 0,
  };

  const isAdmin =
    profile.role === 'admin' || user.email?.toLowerCase() === OWNER_EMAIL;

  const { data: eventRows } = await supabase
    .from('events')
    .select('*, ticket_tiers(*)')
    .eq('organizer_id', user.id)
    .order('event_date', { ascending: true });

  const events: EventDrop[] = ((eventRows as EventDrop[]) || []).map((ev) => ({
    ...ev,
    ticket_tiers: [...(ev.ticket_tiers || [])].sort((a, b) => a.sort_order - b.sort_order),
  }));

  const eventIds = events.map((e) => e.id);
  let tickets: TicketRecord[] = [];
  if (eventIds.length > 0) {
    const { data: ticketRows } = await supabase
      .from('tickets')
      .select('*, events(title), ticket_tiers(name)')
      .in('event_id', eventIds)
      .order('created_at', { ascending: false })
      .limit(150);

    tickets = ((ticketRows as Record<string, unknown>[]) || []).map((row) => ({
      id: String(row.id),
      order_id: String(row.order_id),
      event_id: String(row.event_id),
      tier_id: String(row.tier_id),
      ticket_code: String(row.ticket_code),
      attendee_name: String(row.attendee_name),
      attendee_email: String(row.attendee_email),
      status: row.status as TicketRecord['status'],
      checked_in_at: (row.checked_in_at as string) || null,
      created_at: String(row.created_at),
      event_title: (row.events as { title?: string } | null)?.title || '',
      tier_name: (row.ticket_tiers as { name?: string } | null)?.name || 'Pass',
    }));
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
      />
    </Suspense>
  );
}
