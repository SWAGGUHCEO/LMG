import { NextResponse } from 'next/server';
import { getTicketByCode } from '@/lib/events-data';
import { buildAppleWalletPassBuffer, isAppleWalletConfigured } from '@/lib/wallet';

export const runtime = 'nodejs';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;

  if (!isAppleWalletConfigured()) {
    return NextResponse.json(
      { error: 'Apple Wallet certificate not configured yet.' },
      { status: 503 }
    );
  }

  const { ticket } = await getTicketByCode(code);
  if (!ticket) {
    return NextResponse.json({ error: 'Ticket not found.' }, { status: 404 });
  }

  try {
    const buffer = await buildAppleWalletPassBuffer(ticket);
    if (!buffer) {
      return NextResponse.json({ error: 'Unable to build Apple Wallet pass.' }, { status: 500 });
    }

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.apple.pkpass',
        'Content-Disposition': `attachment; filename="lemon-ticket-${ticket.ticket_code}.pkpass"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Apple Wallet pass generation failed.' },
      { status: 500 }
    );
  }
}
