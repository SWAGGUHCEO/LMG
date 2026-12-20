import { NextResponse } from 'next/server';
import { z } from 'zod';
import { isOwnerAdminEmail } from '@/lib/format';
import { createAdminSupabase, createServerSupabase } from '@/lib/supabase/server';

const statusSchema = z.object({
  status: z.enum(['new', 'reviewing', 'shortlisted', 'declined']),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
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

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin' && !isOwnerAdminEmail(user.email)) {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid status.' }, { status: 400 });
    }

    const admin = createAdminSupabase();
    const client = admin || supabase;
    const { error } = await client
      .from('distribution_applications')
      .update({ status: parsed.data.status })
      .eq('id', id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
}
