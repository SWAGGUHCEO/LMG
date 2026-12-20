import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminSupabase, createServerSupabase } from '@/lib/supabase/server';

const createFreeCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, 'Code must be at least 3 characters.')
    .max(32, 'Code must be 32 characters or fewer.')
    .regex(/^[A-Za-z0-9_-]+$/, 'Use letters, numbers, hyphens, or underscores only.'),
  maxRedemptions: z.number().int().min(1, 'Set at least 1 free ticket.').max(10000),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: eventId } = await params;
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const { data: ev } = await supabase
    .from('events')
    .select('id, organizer_id')
    .eq('id', eventId)
    .single();

  if (!ev || ev.organizer_id !== user.id) {
    return NextResponse.json({ error: 'Not authorized for this event.' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = createFreeCodeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid free ticket code.' },
        { status: 400 }
      );
    }

    const normalizedCode = parsed.data.code.toUpperCase();
    const admin = createAdminSupabase();
    const client = admin || supabase;

    const { data: created, error } = await client
      .from('promo_codes')
      .insert({
        event_id: eventId,
        created_by: user.id,
        code: normalizedCode,
        percent_off: 100,
        max_redemptions: parsed.data.maxRedemptions,
        times_redeemed: 0,
        is_active: true,
      })
      .select('id, event_id, code, percent_off, max_redemptions, times_redeemed, is_active, created_at')
      .single();

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json(
          { error: `Code "${normalizedCode}" is already taken. Try another code.` },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ freeCode: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: eventId } = await params;
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const { data: ev } = await supabase
    .from('events')
    .select('id, organizer_id')
    .eq('id', eventId)
    .single();

  if (!ev || ev.organizer_id !== user.id) {
    return NextResponse.json({ error: 'Not authorized for this event.' }, { status: 403 });
  }

  const url = new URL(request.url);
  const codeId = url.searchParams.get('codeId');
  if (!codeId) {
    return NextResponse.json({ error: 'Missing codeId.' }, { status: 400 });
  }

  const admin = createAdminSupabase();
  const client = admin || supabase;
  const { error } = await client
    .from('promo_codes')
    .delete()
    .eq('id', codeId)
    .eq('event_id', eventId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
