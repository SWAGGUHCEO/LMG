import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminSupabase, isServerSupabaseConfigured } from '@/lib/supabase/server';

const validateSchema = z.object({
  code: z.string().trim().min(2).max(40),
  eventId: z.string().trim().optional(),
  quantity: z.number().int().min(1).max(20).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = validateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Enter a valid access or discount code.' }, { status: 400 });
    }

    const normalized = parsed.data.code.toUpperCase();
    const qty = parsed.data.quantity || 1;
    const admin = createAdminSupabase();

    if (!admin || !isServerSupabaseConfigured() || parsed.data.eventId?.startsWith('demo-')) {
      if (normalized === 'FREEVIP' || normalized.startsWith('FREE-')) {
        return NextResponse.json({
          valid: true,
          code: normalized,
          percentOff: 100,
          remainingUses: 10,
          isFreeTicketCode: true,
        });
      }
      return NextResponse.json({ error: 'Invalid or already redeemed code.' }, { status: 404 });
    }

    const { data: promo } = await admin
      .from('promo_codes')
      .select('code, event_id, percent_off, max_redemptions, times_redeemed, is_active')
      .eq('code', normalized)
      .single();

    if (!promo || !promo.is_active) {
      return NextResponse.json(
        { error: 'Invalid or inactive code.' },
        { status: 404 }
      );
    }

    // Event-scoped free-ticket codes only work on their own event
    if (promo.event_id && parsed.data.eventId && promo.event_id !== parsed.data.eventId) {
      return NextResponse.json(
        { error: 'This free-ticket code is only valid for a different event.' },
        { status: 400 }
      );
    }

    const remainingUses = Math.max(0, promo.max_redemptions - promo.times_redeemed);
    if (remainingUses <= 0) {
      return NextResponse.json(
        { error: 'All redemptions for this code have been claimed.' },
        { status: 409 }
      );
    }

    if (qty > remainingUses) {
      return NextResponse.json(
        {
          error: `Only ${remainingUses} free ticket${remainingUses === 1 ? '' : 's'} remaining on code ${promo.code}. Lower your quantity to ${remainingUses}.`,
        },
        { status: 409 }
      );
    }

    return NextResponse.json({
      valid: true,
      code: promo.code,
      percentOff: promo.percent_off,
      remainingUses,
      isFreeTicketCode: promo.percent_off === 100,
    });
  } catch {
    return NextResponse.json({ error: 'Could not validate code.' }, { status: 400 });
  }
}
