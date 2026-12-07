import { NextResponse } from 'next/server';
import { getTicketByCode } from '@/lib/events-data';
import { buildGoogleWalletSaveUrl, isGoogleWalletConfigured } from '@/lib/wallet';

export const runtime = 'nodejs';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;

  if (!isGoogleWalletConfigured()) {
    return NextResponse.json(
      { error: 'Google Wallet issuer credentials not configured yet.' },
      { status: 503 }
    );
  }

  const { ticket } = await getTicketByCode(code);
  if (!ticket) {
    return NextResponse.json({ error: 'Ticket not found.' }, { status: 404 });
  }

  try {
    const saveUrl = buildGoogleWalletSaveUrl(ticket);
    if (!saveUrl) {
      return NextResponse.json({ error: 'Unable to build Google Wallet pass.' }, { status: 500 });
    }

    return NextResponse.redirect(saveUrl);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Google Wallet pass generation failed.' },
      { status: 500 }
    );
  }
}
