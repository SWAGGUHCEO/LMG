import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminSupabase, isServerSupabaseConfigured } from '@/lib/supabase/server';

const waitlistSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.').max(180),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = waitlistSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Enter a valid email address.' },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const admin = createAdminSupabase();

    if (!admin || !isServerSupabaseConfigured()) {
      return NextResponse.json({
        ok: true,
        demo: true,
        message: 'You are on the list for private drop alerts.',
      });
    }

    const { error } = await admin
      .from('drop_waitlist_subscribers')
      .upsert({ email }, { onConflict: 'email', ignoreDuplicates: true });

    if (error) {
      return NextResponse.json({ error: 'Could not save drop alert subscription.' }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      message: 'You are on the list for private drop alerts.',
    });
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
}
