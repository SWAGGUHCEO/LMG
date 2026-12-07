import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabase, isServerSupabaseConfigured } from '@/lib/supabase/server';

const inquirySchema = z.object({
  name: z.string().min(1).max(120),
  email: z.string().email().max(180),
  identity_type: z.string().min(1).max(120),
  bottleneck: z.string().min(1).max(200),
  target_scale: z.string().max(120).nullable().optional(),
  diagnosis_summary: z.string().max(1000).nullable().optional(),
  message: z.string().min(5).max(3000),
  priority_unlocked: z.boolean().optional().default(false),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = inquirySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please provide valid inquiry details.' },
        { status: 400 }
      );
    }

    if (!isServerSupabaseConfigured()) {
      return NextResponse.json({
        ok: true,
        demo: true,
        id: `demo-inq-${Date.now()}`,
      });
    }

    const supabase = await createServerSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from('studio_inquiries')
      .insert({
        user_id: user?.id ?? null,
        name: parsed.data.name,
        email: parsed.data.email,
        identity_type: parsed.data.identity_type,
        bottleneck: parsed.data.bottleneck,
        target_scale: parsed.data.target_scale ?? null,
        diagnosis_summary: parsed.data.diagnosis_summary ?? null,
        message: parsed.data.message,
        priority_unlocked: parsed.data.priority_unlocked,
      })
      .select('id')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }
}
