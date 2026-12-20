import { NextResponse } from 'next/server';
import { normalizeCountryCode } from '@/lib/compliance';
import { getTicketByCode } from '@/lib/events-data';
import { generateGuardianPassPdfBuffer } from '@/lib/guardian-pdf';
import type { GuardianPassRecord } from '@/lib/types';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;
  const { ticket } = await getTicketByCode(code);

  if (!ticket || !ticket.guardian_pass) {
    return NextResponse.json(
      { error: 'Digital Guardian Pass not completed yet for this ticket.' },
      { status: 404 }
    );
  }

  const pdfBuffer = await generateGuardianPassPdfBuffer({
    ticket,
    guardianPass: ticket.guardian_pass,
  });

  const isGerman =
    normalizeCountryCode(ticket.guardian_pass.country_code || ticket.event_country_code) === 'DE';
  const filename = isGerman
    ? `lemon-muttizettel-${ticket.ticket_code}.pdf`
    : `lemon-guardian-pass-${ticket.ticket_code}.pdf`;

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;
  const { ticket } = await getTicketByCode(code);

  if (!ticket) {
    return NextResponse.json({ error: 'Ticket not found.' }, { status: 404 });
  }

  try {
    const body = (await request.json()) as { guardianPass?: GuardianPassRecord };
    const gp = body.guardianPass || ticket.guardian_pass;
    if (!gp) {
      return NextResponse.json(
        { error: 'Complete the Digital Guardian Pass form first.' },
        { status: 400 }
      );
    }

    const pdfBuffer = await generateGuardianPassPdfBuffer({
      ticket,
      guardianPass: gp,
    });

    const isGerman =
      normalizeCountryCode(gp.country_code || ticket.event_country_code) === 'DE';
    const filename = isGerman
      ? `lemon-muttizettel-${ticket.ticket_code}.pdf`
      : `lemon-guardian-pass-${ticket.ticket_code}.pdf`;

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Could not generate Guardian Pass PDF.' }, { status: 400 });
  }
}
