import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminSupabase, isServerSupabaseConfigured } from '@/lib/supabase/server';

const validateSchema = z.object({
  code: z.string().trim().min(2).max(40),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = validateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Enter a valid discount code.' }, { status: 400 });
    }

    const normalized = parsed.data.code.toUpperCase();
    const admin = createAdminSupabase();
    if (!admin || !isServerSupabaseConfigured()) {
      return NextResponse.json({ error: 'Discount codes unavailable.' }, { status: 503 });
    }

    const { data: promo } = await admin
      .from('promo_codes')
      .select('code, percent_off, max_redemptions, times_redeemed, is_active')
      .eq('code', normalized)
      .single();

    if (!promo || !promo.is_active || promo.times_redeemed >= promo.max_redemptions) {
      return NextResponse.json(
        { error: 'Invalid or already redeemed discount code.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      valid: true,
      code: promo.code,
      percentOff: promo.percent_off,
      remainingUses: Math.max(0, promo.max_redemptions - promo.times_redeemed),
    });
  } catch {
    return NextResponse.json({ error: 'Could not validate discount code.' }, { status: 400 });
  }
}
