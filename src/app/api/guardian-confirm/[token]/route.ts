import { NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/server';

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  if (!token || token.length < 8) {
    return NextResponse.json({ error: 'Invalid confirmation link.' }, { status: 400 });
  }

  if (token === 'demo-confirm-token-01') {
    return NextResponse.json({
      ok: true,
      confirmedAt: new Date().toISOString(),
      demo: true,
    });
  }

  const admin = createAdminSupabase();
  if (!admin) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  const { data: existing } = await admin
    .from('guardian_passes')
    .select('id, status, parent_confirmed_at')
    .eq('parent_confirmation_token', token)
    .single();

  if (!existing) {
    return NextResponse.json({ error: 'Confirmation link not found.' }, { status: 404 });
  }

  const confirmedAt = (existing.parent_confirmed_at as string | null) || new Date().toISOString();

  const { error } = await admin
    .from('guardian_passes')
    .update({
      parent_confirmed_at: confirmedAt,
      status: existing.status === 'verified_at_door' ? 'verified_at_door' : 'parent_confirmed',
    })
    .eq('id', existing.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, confirmedAt });
}
