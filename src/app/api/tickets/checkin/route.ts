import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabase } from '@/lib/supabase/server';

const checkinSchema = z.object({
  eventId: z.string().uuid(),
  ticketCode: z.string().min(4).max(40),
});

export async function POST(request: Request) {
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
    const parsed = checkinSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid ticket code format.' }, { status: 400 });
    }

    // Confirm caller owns the event
    const { data: ev } = await supabase
      .from('events')
      .select('id, organizer_id, event_date, min_age')
      .eq('id', parsed.data.eventId)
      .single();

    if (!ev || ev.organizer_id !== user.id) {
      return NextResponse.json({ error: 'Not authorized for this event.' }, { status: 403 });
    }

    const code = parsed.data.ticketCode.trim().toUpperCase();
    const { data: ticket } = await supabase
      .from('tickets')
      .select('*, ticket_tiers(name)')
      .eq('event_id', parsed.data.eventId)
      .eq('ticket_code', code)
      .single();

    if (!ticket) {
      return NextResponse.json(
        { status: 'not_found', error: 'No matching pass found for this event.' },
        { status: 404 }
      );
    }

    const tierInfo = ticket.ticket_tiers as { name?: string } | null;

    if (ticket.status === 'checked_in') {
      return NextResponse.json(
        {
          status: 'already_checked_in',
          error: `${ticket.attendee_name} was already checked in.`,
          attendeeName: ticket.attendee_name,
          attendeeDob: ticket.attendee_dob || null,
          tierName: tierInfo?.name || 'Pass',
        },
        { status: 409 }
      );
    }

    if (ticket.status === 'cancelled') {
      return NextResponse.json(
        { status: 'cancelled', error: 'This ticket has been cancelled.' },
        { status: 409 }
      );
    }

    const checkedInAt = new Date().toISOString();
    const { error: updateErr } = await supabase
      .from('tickets')
      .update({
        status: 'checked_in',
        checked_in_at: checkedInAt,
        checked_in_by: user.id,
      })
      .eq('id', ticket.id);

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      attendeeName: ticket.attendee_name,
      attendeeDob: ticket.attendee_dob || null,
      tierName: tierInfo?.name || 'Pass',
      eventDate: ev.event_date,
      eventMinAge: ev.min_age || 0,
      checkedInAt,
    });
  } catch {
    return NextResponse.json({ error: 'Check-in request failed.' }, { status: 400 });
  }
}
