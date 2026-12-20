import { NextResponse } from 'next/server';
import { z } from 'zod';
import { sendStudioInquiryAlert } from '@/lib/email';
import {
  createAdminSupabase,
  createServerSupabase,
  isServerSupabaseConfigured,
} from '@/lib/supabase/server';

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
    const admin = createAdminSupabase();
    if (!supabase && !admin) {
      return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
    }

    let userId: string | null = null;
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      userId = user?.id ?? null;
    }

    const payload = {
      user_id: userId,
      name: parsed.data.name,
      email: parsed.data.email,
      identity_type: parsed.data.identity_type,
      bottleneck: parsed.data.bottleneck,
      target_scale: parsed.data.target_scale ?? null,
      diagnosis_summary: parsed.data.diagnosis_summary ?? null,
      message: parsed.data.message,
      priority_unlocked: parsed.data.priority_unlocked,
    };

    if (admin) {
      const { data, error } = await admin
        .from('studio_inquiries')
        .insert(payload)
        .select('id')
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      await sendStudioInquiryAlert({
        name: parsed.data.name,
        email: parsed.data.email,
        identityType: parsed.data.identity_type,
        engagement: parsed.data.target_scale || parsed.data.bottleneck,
        message: parsed.data.message,
      });
      return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
    }

    // Fallback when service role key is absent: insert without .select() so anon RLS succeeds
    const { error } = await supabase!.from('studio_inquiries').insert(payload);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }
}
