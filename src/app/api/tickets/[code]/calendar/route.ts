import { NextResponse } from 'next/server';
import { getTicketByCode } from '@/lib/events-data';
import { buildCalendarIcs } from '@/lib/wallet';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;
  const { ticket } = await getTicketByCode(code);

  if (!ticket) {
    return NextResponse.json({ error: 'Ticket not found.' }, { status: 404 });
  }

  const ics = buildCalendarIcs(ticket);
  return new NextResponse(ics, {
    status: 200,
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="lemon-ticket-${ticket.ticket_code}.ics"`,
      'Cache-Control': 'no-store',
    },
  });
}
