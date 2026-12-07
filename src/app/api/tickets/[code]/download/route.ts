import { NextResponse } from 'next/server';
import { getTicketByCode } from '@/lib/events-data';
import { generateTicketPdfBuffer } from '@/lib/ticket-pdf';

export const runtime = 'nodejs';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;
  const { ticket } = await getTicketByCode(code);

  if (!ticket) {
    return NextResponse.json({ error: 'Ticket not found.' }, { status: 404 });
  }

  try {
    const pdfBuffer = await generateTicketPdfBuffer(ticket);
    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="lemon-ticket-${ticket.ticket_code}.pdf"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to generate PDF ticket.' },
      { status: 500 }
    );
  }
}
