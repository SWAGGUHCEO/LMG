import { NextResponse } from 'next/server';
import { z } from 'zod';
import { isEmailConfigured, sendTicketEmail } from '@/lib/email';
import { getTicketByCode, getTicketsByOrderId } from '@/lib/events-data';
import { createAdminSupabase } from '@/lib/supabase/server';

export const runtime = 'nodejs';

const resendSchema = z.object({
  ticketCode: z.string().trim().min(4).max(40),
});

export async function POST(request: Request) {
  if (!isEmailConfigured()) {
    return NextResponse.json(
      { error: 'Ticket email delivery is not configured yet (add RESEND_API_KEY in Vercel).' },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = resendSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid ticket code.' }, { status: 400 });
    }

    const { ticket, isDemo } = await getTicketByCode(parsed.data.ticketCode);
    if (!ticket || isDemo || !ticket.attendee_email) {
      return NextResponse.json({ error: 'Ticket not found.' }, { status: 404 });
    }

    const orderTickets = ticket.order_id ? await getTicketsByOrderId(ticket.order_id) : [];
    const ticketsToSend = orderTickets.length > 0 ? orderTickets : [ticket];

    const result = await sendTicketEmail({
      to: ticket.attendee_email,
      tickets: ticketsToSend,
    });

    if (!result.sent) {
      return NextResponse.json(
        { error: result.error || 'Email delivery failed.' },
        { status: 502 }
      );
    }

    const admin = createAdminSupabase();
    if (admin && ticket.order_id) {
      await admin
        .from('orders')
        .update({ ticket_email_sent_at: new Date().toISOString() })
        .eq('id', ticket.order_id);
    }

    return NextResponse.json({ ok: true, sentTo: ticket.attendee_email });
  } catch {
    return NextResponse.json({ error: 'Could not send ticket email.' }, { status: 400 });
  }
}
