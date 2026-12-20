import { notFound } from 'next/navigation';
import { DEMO_TICKETS } from '@/lib/demo-data';
import { createAdminSupabase } from '@/lib/supabase/server';
import { ParentConfirmClient } from '@/components/tickets/ParentConfirmClient';

export const dynamic = 'force-dynamic';

export default async function ParentConfirmPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  if (token === 'demo-confirm-token-01') {
    const demoTicket = DEMO_TICKETS[0];
    const demoPass = demoTicket.guardian_pass!;
    return (
      <ParentConfirmClient
        token={token}
        eventTitle={demoTicket.event_title || 'Lemon Music Group Event'}
        eventDate={demoTicket.event_date || new Date().toISOString()}
        venueLine={`${demoTicket.venue_name}, ${demoTicket.city}`}
        countryCode={demoPass.country_code}
        ticketCode={demoTicket.ticket_code}
        minorName={demoPass.minor_full_name}
        minorDob={demoPass.minor_dob}
        parentName={demoPass.parent_full_name}
        parentPhone={demoPass.parent_phone}
        companionName={demoPass.companion_full_name}
        companionTicketCode={demoPass.companion_ticket_code || ''}
        initialConfirmedAt={demoPass.parent_confirmed_at}
      />
    );
  }

  const admin = createAdminSupabase();
  if (!admin) {
    notFound();
  }

  const { data } = await admin
    .from('guardian_passes')
    .select(
      '*, tickets!guardian_passes_ticket_id_fkey(ticket_code), events(title, event_date, venue_name, city)'
    )
    .eq('parent_confirmation_token', token)
    .single();

  if (!data) {
    notFound();
  }

  const ev = data.events as {
    title?: string;
    event_date?: string;
    venue_name?: string;
    city?: string;
  } | null;
  const minorTicket = data.tickets as { ticket_code?: string } | null;

  return (
    <ParentConfirmClient
      token={token}
      eventTitle={ev?.title || 'Lemon Music Group Event'}
      eventDate={ev?.event_date || new Date().toISOString()}
      venueLine={[ev?.venue_name, ev?.city].filter(Boolean).join(', ')}
      countryCode={String(data.country_code || 'DE')}
      ticketCode={minorTicket?.ticket_code || ''}
      minorName={String(data.minor_full_name)}
      minorDob={String(data.minor_dob)}
      parentName={String(data.parent_full_name)}
      parentPhone={String(data.parent_phone)}
      companionName={String(data.companion_full_name)}
      companionTicketCode={String(data.companion_ticket_code || '')}
      initialConfirmedAt={(data.parent_confirmed_at as string | null) || null}
    />
  );
}
